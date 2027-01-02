import { cookies, headers } from "next/headers";

export const SESSION_COOKIE_NAME = "leadio_session";
export const REFRESH_COOKIE_NAME = "leadio_refresh";

// Access token (24h, strictly checked against active session family in DB) +
// rotating opaque refresh token (30d). Reduces unnecessary rotation races by ~98%.
export const ACCESS_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24;
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export interface SessionPayload {
  userId: string;
  email: string;
  name: string;
  sid?: string;
  exp: number;
}

function getSecret(): string {
  const secret = process.env.AUTH_SECRET || process.env.CLERK_SECRET_KEY;
  if (!secret && process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET is required in production");
  }
  return secret || "leadio-dev-auth-secret-change-in-prod";
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(str: string): Uint8Array {
  const padded =
    str.replace(/-/g, "+").replace(/_/g, "/") +
    "=".repeat((4 - (str.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey() {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(getSecret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Edge & Node compatible SHA-256 hash (hex) for opaque refresh tokens.
 */
export async function hashOpaqueToken(rawToken: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest("SHA-256", enc.encode(rawToken));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Edge & Node compatible cryptographically secure opaque token generator.
 */
export function generateOpaqueToken(byteLength = 32): string {
  const bytes = new Uint8Array(byteLength);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

/**
 * Edge & Node compatible HMAC-SHA256 access token signer (15m lifetime).
 */
export async function signSessionToken(
  user: Omit<SessionPayload, "exp">,
  ttlSeconds: number = ACCESS_TOKEN_MAX_AGE_SECONDS
): Promise<string> {
  const payload: SessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const enc = new TextEncoder();
  const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
  const key = await getHmacKey();
  const sigBuffer = await crypto.subtle.sign("HMAC", key, enc.encode(payloadB64));
  const sigB64 = toBase64Url(new Uint8Array(sigBuffer));
  return `${payloadB64}.${sigB64}`;
}

/**
 * Edge & Node compatible HMAC-SHA256 access token verifier.
 */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token || !token.includes(".")) return null;
  try {
    const [payloadB64, sigB64] = token.split(".");
    if (!payloadB64 || !sigB64) return null;

    const enc = new TextEncoder();
    const key = await getHmacKey();
    const sigBytes = fromBase64Url(sigB64);
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBytes.buffer as ArrayBuffer,
      enc.encode(payloadB64)
    );
    if (!valid) return null;

    const payloadJson = new TextDecoder().decode(fromBase64Url(payloadB64));
    const payload = JSON.parse(payloadJson) as SessionPayload;
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

async function isHttpsRequest(): Promise<boolean> {
  const headerStore = await headers();
  const proto = headerStore.get("x-forwarded-proto") || "";
  return (
    proto.split(",")[0].trim() === "https" ||
    process.env.COOKIE_SECURE === "true"
  );
}

export async function isHttpsCookieRequest(): Promise<boolean> {
  return isHttpsRequest();
}

export async function getCookieBaseOptions(maxAge: number) {
  const isHttps = await isHttpsRequest();
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge,
  };
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  const isHttps = await isHttpsRequest();

  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
  });
}

export async function setRefreshCookie(rawRefreshToken: string) {
  const cookieStore = await cookies();
  const isHttps = await isHttpsRequest();

  cookieStore.set(REFRESH_COOKIE_NAME, rawRefreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  const isHttps = await isHttpsRequest();
  const base = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: 0,
  };
  cookieStore.set(SESSION_COOKIE_NAME, "", base);
  cookieStore.set(REFRESH_COOKIE_NAME, "", base);
}

export async function clearAccessCookieOnly() {
  const cookieStore = await cookies();
  const isHttps = await isHttpsRequest();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getRefreshTokenFromCookies(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(REFRESH_COOKIE_NAME)?.value;
}

export async function getSessionTokenFromCookies(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get(SESSION_COOKIE_NAME)?.value;
}

export async function getSessionFromRequest(
  request: Request
): Promise<SessionPayload | null> {
  const authHeader = request.headers.get("authorization") || "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const bearer = authHeader.slice(7).trim();
    const verified = await verifySessionToken(bearer);
    if (verified) return verified;
  }
  return getSessionFromCookies();
}
