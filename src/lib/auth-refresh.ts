import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import { RefreshTokenModel } from "@/models/RefreshToken.model";
import { OrganisationService } from "@/services/organisation.service";
import {
  REFRESH_TOKEN_MAX_AGE_SECONDS,
  type SessionPayload,
  clearSessionCookie,
  generateOpaqueToken,
  getRefreshTokenFromCookies,
  getSessionFromCookies,
  hashOpaqueToken,
  setRefreshCookie,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth-session";

/**
 * Grace window for benign concurrent/retried token rotations (e.g. multiple open tabs,
 * flaky mobile networks where the browser missed the rotated Set-Cookie response, or
 * parallel requests arriving right after rotation).
 * Explicit logouts set `revokedAt` with `replacedByHash: null` and are NEVER graced.
 */
const REFRESH_GRACE_WINDOW_MS = 5 * 60 * 1000;

export type RotateRefreshResult =
  | {
      ok: true;
      user: Omit<SessionPayload, "exp">;
      accessToken: string;
      refreshToken?: string;
    }
  | {
      ok: false;
      reason:
        | "missing_token"
        | "not_found"
        | "expired"
        | "explicitly_revoked"
        | "family_inactive"
        | "user_not_found"
        | "user_blocked"
        | "reuse_outside_grace";
    };

export interface AuthRequestMeta {
  userAgent?: string;
  ipAddress?: string;
}

export interface ActiveSessionDTO {
  id: string;
  deviceName: string;
  browser: string;
  os: string;
  deviceType: "mobile" | "tablet" | "desktop";
  ipAddress: string;
  userAgent: string;
  lastActiveAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

export function extractAuthRequestMeta(request?: Request): AuthRequestMeta {
  if (!request) return {};
  const forwardedFor = request.headers.get("x-forwarded-for") || "";
  return {
    userAgent: request.headers.get("user-agent") || "",
    ipAddress: forwardedFor.split(",")[0]?.trim() || "",
  };
}

export function parseDeviceDetails(userAgent = ""): {
  deviceName: string;
  browser: string;
  os: string;
  deviceType: "mobile" | "tablet" | "desktop";
} {
  const ua = userAgent.toLowerCase();
  if (!ua) {
    return {
      deviceName: "Unknown Device",
      browser: "Unknown",
      os: "Unknown",
      deviceType: "desktop",
    };
  }
  if (ua.includes("capacitor") || ua.includes("leadio")) {
    return {
      deviceName: "Leadio Mobile App",
      browser: "Leadio App",
      os: ua.includes("iphone") || ua.includes("ipad") ? "iOS" : "Android",
      deviceType: ua.includes("ipad") ? "tablet" : "mobile",
    };
  }

  let browser = "Browser";
  if (ua.includes("edg/")) browser = "Edge";
  else if (ua.includes("opr/") || ua.includes("opera")) browser = "Opera";
  else if (ua.includes("chrome/") && !ua.includes("chromium")) browser = "Chrome";
  else if (ua.includes("firefox/")) browser = "Firefox";
  else if (ua.includes("safari/") && !ua.includes("chrome/")) browser = "Safari";

  let os = "Device";
  let deviceType: "mobile" | "tablet" | "desktop" = "desktop";
  if (ua.includes("iphone")) {
    os = "iPhone";
    deviceType = "mobile";
  } else if (ua.includes("ipad")) {
    os = "iPad";
    deviceType = "tablet";
  } else if (ua.includes("android")) {
    os = "Android";
    deviceType = ua.includes("mobile") ? "mobile" : "tablet";
  } else if (ua.includes("mac os") || ua.includes("macintosh")) {
    os = "macOS";
  } else if (ua.includes("windows")) {
    os = "Windows";
  } else if (ua.includes("linux")) {
    os = "Linux";
  }

  return { deviceName: `${browser} on ${os}`, browser, os, deviceType };
}

export function parseDeviceName(userAgent = ""): string {
  return parseDeviceDetails(userAgent).deviceName;
}

/**
 * Issues a short-lived HMAC access token cookie (15m) + a rotating opaque
 * refresh token cookie (30d) whose SHA-256 hash is stored in MongoDB.
 */
export async function issueAuthSession(
  user: Omit<SessionPayload, "exp">,
  meta: AuthRequestMeta = {},
  familyId?: string
): Promise<{ accessToken: string; refreshToken: string; familyId: string }> {
  await connectDB();

  const resolvedFamilyId = familyId || generateOpaqueToken(16);
  const accessToken = await signSessionToken({ ...user, sid: resolvedFamilyId });
  const refreshToken = generateOpaqueToken(32);
  const tokenHash = await hashOpaqueToken(refreshToken);
  const deviceName = parseDeviceName(meta.userAgent);

  await RefreshTokenModel.create({
    userId: user.userId,
    tokenHash,
    familyId: resolvedFamilyId,
    deviceName,
    lastActiveAt: new Date(),
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_MAX_AGE_SECONDS * 1000),
    userAgent: meta.userAgent || "",
    ipAddress: meta.ipAddress || "",
  });

  await setSessionCookie(accessToken);
  await setRefreshCookie(refreshToken);

  return { accessToken, refreshToken, familyId: resolvedFamilyId };
}

/**
 * Rotates a refresh token atomically with grace-windowed reuse detection and
 * structured diagnostic logging. Returns the newly signed cookies so route handlers
 * can attach them directly onto `NextResponse` (even on `307` redirects).
 */
export async function rotateRefreshSessionWithResult(
  rawRefreshToken: string | undefined,
  meta: AuthRequestMeta = {}
): Promise<RotateRefreshResult> {
  if (!rawRefreshToken) {
    return { ok: false, reason: "missing_token" };
  }
  await connectDB();

  const tokenHash = await hashOpaqueToken(rawRefreshToken);
  const nextRefreshToken = generateOpaqueToken(32);
  const nextTokenHash = await hashOpaqueToken(nextRefreshToken);
  const now = new Date();

  // Atomically claim the token so only one concurrent request can rotate it.
  const claimed = await RefreshTokenModel.findOneAndUpdate(
    {
      tokenHash,
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    {
      $set: {
        revokedAt: now,
        replacedByHash: nextTokenHash,
      },
    },
    { new: false }
  );

  if (!claimed) {
    const existing = await RefreshTokenModel.findOne({ tokenHash }).lean();
    if (!existing) {
      console.warn("[auth:refresh] rejected: token not_found", { ip: meta.ipAddress });
      return { ok: false, reason: "not_found" };
    }

    if (existing.expiresAt.getTime() <= now.getTime()) {
      console.warn("[auth:refresh] rejected: token expired", {
        userId: existing.userId,
        familyId: existing.familyId.slice(0, 8),
      });
      await clearSessionCookie();
      return { ok: false, reason: "expired" };
    }

    // Explicit logout or admin revocation (replacedByHash is null)
    if (!existing.replacedByHash || !existing.revokedAt) {
      console.warn("[auth:refresh] rejected: explicitly_revoked", {
        userId: existing.userId,
        familyId: existing.familyId.slice(0, 8),
      });
      await clearSessionCookie();
      return { ok: false, reason: "explicitly_revoked" };
    }

    // Check if this is a benign concurrent/retried refresh within the grace window
    const elapsedMs = now.getTime() - new Date(existing.revokedAt).getTime();
    if (elapsedMs >= 0 && elapsedMs <= REFRESH_GRACE_WINDOW_MS) {
      const familyStillActive = await isSessionFamilyActive(
        existing.userId,
        existing.familyId
      );
      if (!familyStillActive) {
        console.warn("[auth:refresh] rejected: family_inactive in grace", {
          userId: existing.userId,
          familyId: existing.familyId.slice(0, 8),
          elapsedMs,
        });
        await clearSessionCookie();
        return { ok: false, reason: "family_inactive" };
      }

      const user = await UserModel.findById(existing.userId)
        .select("_id name email")
        .lean();
      if (!user) {
        await clearSessionCookie();
        return { ok: false, reason: "user_not_found" };
      }

      const canLogin = await OrganisationService.canUserLogin(
        user.email,
        user._id.toString()
      );
      if (!canLogin) {
        await RefreshTokenModel.updateMany(
          { userId: user._id.toString(), revokedAt: null },
          { $set: { revokedAt: new Date() } }
        );
        await clearSessionCookie();
        return { ok: false, reason: "user_blocked" };
      }

      const userPayload = {
        userId: user._id.toString(),
        email: user.email,
        name: user.name,
        sid: existing.familyId,
      };
      // Only refresh the access cookie; do not clobber the newer refresh cookie
      const accessToken = await signSessionToken(userPayload);
      await setSessionCookie(accessToken);
      return { ok: true, user: userPayload, accessToken };
    }

    // Rotated token presented outside the grace window => genuine reuse attack
    console.warn("[auth:refresh] rejected: reuse_outside_grace", {
      userId: existing.userId,
      familyId: existing.familyId.slice(0, 8),
      elapsedMs,
      ip: meta.ipAddress,
    });
    await RefreshTokenModel.updateMany(
      { familyId: existing.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await clearSessionCookie();
    return { ok: false, reason: "reuse_outside_grace" };
  }

  const user = await UserModel.findById(claimed.userId)
    .select("_id name email")
    .lean();
  if (!user) {
    await RefreshTokenModel.updateMany(
      { familyId: claimed.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await clearSessionCookie();
    return { ok: false, reason: "user_not_found" };
  }

  const canLogin = await OrganisationService.canUserLogin(
    user.email,
    user._id.toString()
  );
  if (!canLogin) {
    console.warn("[auth:refresh] rejected: user_blocked", {
      userId: user._id.toString(),
      familyId: claimed.familyId.slice(0, 8),
    });
    await RefreshTokenModel.updateMany(
      { userId: user._id.toString(), revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await clearSessionCookie();
    return { ok: false, reason: "user_blocked" };
  }

  const userPayload = {
    userId: user._id.toString(),
    email: user.email,
    name: user.name,
    sid: claimed.familyId,
  };

  const nextUserAgent = meta.userAgent || claimed.userAgent || "";
  const nextIpAddress = meta.ipAddress || claimed.ipAddress || "";
  const accessToken = await signSessionToken(userPayload);

  await RefreshTokenModel.create({
    userId: userPayload.userId,
    tokenHash: nextTokenHash,
    familyId: claimed.familyId,
    deviceName: parseDeviceName(nextUserAgent),
    lastActiveAt: now,
    expiresAt: new Date(now.getTime() + REFRESH_TOKEN_MAX_AGE_SECONDS * 1000),
    userAgent: nextUserAgent,
    ipAddress: nextIpAddress,
  });

  await setSessionCookie(accessToken);
  await setRefreshCookie(nextRefreshToken);

  return { ok: true, user: userPayload, accessToken, refreshToken: nextRefreshToken };
}

export async function rotateRefreshSession(
  rawRefreshToken: string | undefined,
  meta: AuthRequestMeta = {}
): Promise<Omit<SessionPayload, "exp"> | null> {
  const result = await rotateRefreshSessionWithResult(rawRefreshToken, meta);
  return result.ok ? result.user : null;
}

/**
 * Lists all active (non-revoked, non-expired) device sessions for a user,
 * deduplicated by familyId and sorted with the current device first.
 */
export async function listActiveSessions(
  userId: string,
  currentSid?: string
): Promise<ActiveSessionDTO[]> {
  await connectDB();

  const docs = await RefreshTokenModel.find({
    userId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  })
    .select("familyId deviceName ipAddress lastActiveAt createdAt expiresAt userAgent")
    .sort({ lastActiveAt: -1, createdAt: -1 })
    .lean();

  const byFamily = new Map<string, ActiveSessionDTO>();
  for (const doc of docs) {
    if (byFamily.has(doc.familyId)) continue;
    const details = parseDeviceDetails(doc.userAgent || "");
    byFamily.set(doc.familyId, {
      id: doc.familyId,
      deviceName: doc.deviceName || details.deviceName,
      browser: details.browser,
      os: details.os,
      deviceType: details.deviceType,
      ipAddress: doc.ipAddress || "",
      userAgent: doc.userAgent || "",
      lastActiveAt: (doc.lastActiveAt || doc.createdAt).toISOString(),
      createdAt: doc.createdAt.toISOString(),
      expiresAt: doc.expiresAt.toISOString(),
      isCurrent: Boolean(currentSid && doc.familyId === currentSid),
    });
  }

  return Array.from(byFamily.values()).sort((a, b) => {
    if (a.isCurrent !== b.isCurrent) return a.isCurrent ? -1 : 1;
    return new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime();
  });
}

/**
 * Verifies whether a session familyId (`sid`) still has an active refresh token.
 * Rejects legacy tokens without `sid` so all sessions are strictly tracked and revocable.
 */
export async function isSessionFamilyActive(
  userId: string,
  sid?: string
): Promise<boolean> {
  if (!sid) return false;
  await connectDB();
  const exists = await RefreshTokenModel.exists({
    userId,
    familyId: sid,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  return Boolean(exists);
}

/**
 * Revokes a single device session (by familyId) belonging to the given user.
 */
export async function revokeSessionByFamily(
  userId: string,
  familyId: string
): Promise<number> {
  await connectDB();
  const result = await RefreshTokenModel.updateMany(
    { userId, familyId, revokedAt: null },
    { $set: { revokedAt: new Date() } }
  );
  return result.modifiedCount ?? 0;
}

/**
 * Revokes all active sessions for a user (optionally keeping the current device).
 */
export async function revokeAllSessions(
  userId: string,
  exceptSid?: string
): Promise<number> {
  await connectDB();
  const filter: Record<string, unknown> = { userId, revokedAt: null };
  if (exceptSid) {
    filter.familyId = { $ne: exceptSid };
  }
  const result = await RefreshTokenModel.updateMany(filter, {
    $set: { revokedAt: new Date() },
  });
  return result.modifiedCount ?? 0;
}

/**
 * Revokes the entire current device session family in MongoDB and clears both auth cookies.
 */
export async function revokeCurrentAuthSession(): Promise<void> {
  const [rawRefreshToken, currentSession] = await Promise.all([
    getRefreshTokenFromCookies(),
    getSessionFromCookies(),
  ]);

  try {
    await connectDB();
    let targetFamilyId = currentSession?.sid;

    if (!targetFamilyId && rawRefreshToken) {
      const tokenHash = await hashOpaqueToken(rawRefreshToken);
      const doc = await RefreshTokenModel.findOne({ tokenHash })
        .select("familyId")
        .lean();
      targetFamilyId = doc?.familyId;
    }

    if (targetFamilyId) {
      await RefreshTokenModel.updateMany(
        { familyId: targetFamilyId, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    } else if (rawRefreshToken) {
      const tokenHash = await hashOpaqueToken(rawRefreshToken);
      await RefreshTokenModel.updateOne(
        { tokenHash, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    }
  } catch {
    // Ignore DB errors during logout cookie cleanup
  }

  await clearSessionCookie();
}
