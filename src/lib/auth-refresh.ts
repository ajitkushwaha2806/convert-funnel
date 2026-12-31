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
  hashOpaqueToken,
  setRefreshCookie,
  setSessionCookie,
  signSessionToken,
} from "@/lib/auth-session";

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
 * Rotates a refresh token with reuse detection:
 * - If a previously revoked/rotated token is presented again, revoke the whole token family.
 * - Verifies the user still exists and is active before issuing a new pair.
 */
export async function rotateRefreshSession(
  rawRefreshToken: string | undefined,
  meta: AuthRequestMeta = {}
): Promise<Omit<SessionPayload, "exp"> | null> {
  if (!rawRefreshToken) return null;
  await connectDB();

  const tokenHash = await hashOpaqueToken(rawRefreshToken);
  const existing = await RefreshTokenModel.findOne({ tokenHash });
  if (!existing) return null;

  if (existing.revokedAt) {
    await RefreshTokenModel.updateMany(
      { familyId: existing.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
    await clearSessionCookie();
    return null;
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    existing.revokedAt = new Date();
    await existing.save();
    await clearSessionCookie();
    return null;
  }

  const user = await UserModel.findById(existing.userId)
    .select("_id name email")
    .lean();
  if (!user) {
    existing.revokedAt = new Date();
    await existing.save();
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
  };

  const nextMeta = {
    userAgent: meta.userAgent || existing.userAgent || "",
    ipAddress: meta.ipAddress || existing.ipAddress || "",
  };

  const { refreshToken: nextRefreshToken } = await issueAuthSession(
    userPayload,
    nextMeta,
    existing.familyId
  );

  existing.revokedAt = new Date();
  existing.replacedByHash = await hashOpaqueToken(nextRefreshToken);
  await existing.save();

  return { ...userPayload, sid: existing.familyId };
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
 * Legacy tokens without `sid` return true until they expire or re-authenticate.
 */
export async function isSessionFamilyActive(
  userId: string,
  sid?: string
): Promise<boolean> {
  if (!sid) return true;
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

const legacyUpgradeLocks = new Map<
  string,
  Promise<{ accessToken: string; refreshToken: string; familyId: string }>
>();

/**
 * Race-safe silent upgrade for legacy cookies (without `sid`).
 * Prevents parallel requests (e.g. multiple /api/auth/me calls on page load)
 * from creating duplicate RefreshToken rows for the same browser.
 */
export async function upgradeLegacySession(
  user: Omit<SessionPayload, "exp">,
  meta: AuthRequestMeta = {}
): Promise<{ accessToken: string; refreshToken: string; familyId: string }> {
  await connectDB();

  const existingRefresh = await getRefreshTokenFromCookies();
  if (existingRefresh) {
    const existingHash = await hashOpaqueToken(existingRefresh);
    const existingDoc = await RefreshTokenModel.findOne({
      tokenHash: existingHash,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    })
      .select("familyId")
      .lean();
    if (existingDoc?.familyId) {
      const accessToken = await signSessionToken({
        ...user,
        sid: existingDoc.familyId,
      });
      await setSessionCookie(accessToken);
      return {
        accessToken,
        refreshToken: existingRefresh,
        familyId: existingDoc.familyId,
      };
    }
  }

  const lockKey = `${user.userId}:${meta.userAgent || ""}:${meta.ipAddress || ""}`;
  const inFlight = legacyUpgradeLocks.get(lockKey);
  if (inFlight) {
    const result = await inFlight;
    await setSessionCookie(result.accessToken);
    await setRefreshCookie(result.refreshToken);
    return result;
  }

  const promise = (async () => {
    const twoMinutesAgo = new Date(Date.now() - 2 * 60 * 1000);
    const recent = await RefreshTokenModel.findOne({
      userId: user.userId,
      userAgent: meta.userAgent || "",
      ipAddress: meta.ipAddress || "",
      revokedAt: null,
      createdAt: { $gt: twoMinutesAgo },
      expiresAt: { $gt: new Date() },
    })
      .sort({ createdAt: -1 })
      .select("familyId")
      .lean();

    if (recent?.familyId) {
      return issueAuthSession(user, meta, recent.familyId);
    }

    return issueAuthSession(user, meta);
  })().finally(() => {
    legacyUpgradeLocks.delete(lockKey);
  });

  legacyUpgradeLocks.set(lockKey, promise);
  return promise;
}

/**
 * Revokes the current refresh token in MongoDB and clears both auth cookies.
 */
export async function revokeCurrentAuthSession(): Promise<void> {
  const rawRefreshToken = await getRefreshTokenFromCookies();
  if (rawRefreshToken) {
    try {
      await connectDB();
      const tokenHash = await hashOpaqueToken(rawRefreshToken);
      await RefreshTokenModel.updateOne(
        { tokenHash, revokedAt: null },
        { $set: { revokedAt: new Date() } }
      );
    } catch {
      // Ignore DB errors during logout cookie cleanup
    }
  }
  await clearSessionCookie();
}
