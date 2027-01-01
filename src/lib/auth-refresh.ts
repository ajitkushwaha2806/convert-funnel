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
 * Grace window for benign concurrent token rotations (e.g. multiple open tabs
 * or parallel requests arriving immediately after another request rotated the token).
 * Explicit logouts set `revokedAt` with `replacedByHash: null` and are NEVER graced.
 */
const REFRESH_GRACE_WINDOW_MS = 30_000;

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
 * Rotates a refresh token atomically with grace-windowed reuse detection:
 * 1. Atomically claims the active token via `findOneAndUpdate` so parallel requests
 *    cannot both rotate it and create duplicate active token rows.
 * 2. If the token was already rotated (`replacedByHash` set) within `REFRESH_GRACE_WINDOW_MS`
 *    AND the family still has an active token, treats it as a benign concurrent refresh:
 *    issues a fresh access token cookie WITHOUT clobbering the newer refresh cookie.
 * 3. If the token was explicitly revoked (`replacedByHash` is null), rejects immediately.
 * 4. If a rotated token is reused AFTER the grace window, treats it as theft and revokes
 *    the entire `familyId`.
 */
export async function rotateRefreshSession(
  rawRefreshToken: string | undefined,
  meta: AuthRequestMeta = {}
): Promise<Omit<SessionPayload, "exp"> | null> {
  if (!rawRefreshToken) return null;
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
    if (!existing) return null;

    // Expired token
    if (existing.expiresAt.getTime() <= now.getTime()) {
      await clearSessionCookie();
      return null;
    }

    // Explicit logout or admin revocation (replacedByHash is null)
    if (!existing.replacedByHash || !existing.revokedAt) {
      await clearSessionCookie();
      return null;
    }

    // Check if this is a benign concurrent refresh within the grace window
    const elapsedMs = now.getTime() - new Date(existing.revokedAt).getTime();
    if (elapsedMs >= 0 && elapsedMs <= REFRESH_GRACE_WINDOW_MS) {
      const familyStillActive = await isSessionFamilyActive(
        existing.userId,
        existing.familyId
      );
      if (!familyStillActive) {
        await clearSessionCookie();
        return null;
      }

      const user = await UserModel.findById(existing.userId)
        .select("_id name email")
        .lean();
      if (!user) {
        await clearSessionCookie();
        return null;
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
        return null;
      }

      const userPayload = {
        userId: user._id.toString(),
        email: user.email,
        name: user.name,
        sid: existing.familyId,
      };
      // Only refresh the short-lived access cookie; do not overwrite the newer refresh cookie
      const accessToken = await signSessionToken(userPayload);
      await setSessionCookie(accessToken);
      return userPayload;
    }

    // Rotated token presented outside the grace window => genuine reuse attack
    await RefreshTokenModel.updateMany(
      { familyId: existing.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await clearSessionCookie();
    return null;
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
    return null;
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
    return null;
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

  return userPayload;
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
