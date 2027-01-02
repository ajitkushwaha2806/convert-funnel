import { NextRequest, NextResponse } from "next/server";
import { extractAuthRequestMeta, rotateRefreshSessionWithResult } from "@/lib/auth-refresh";
import {
  ACCESS_TOKEN_MAX_AGE_SECONDS,
  REFRESH_COOKIE_NAME,
  REFRESH_TOKEN_MAX_AGE_SECONDS,
  SESSION_COOKIE_NAME,
  getCookieBaseOptions,
  getRefreshTokenFromCookies,
} from "@/lib/auth-session";

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.startsWith("/sign-in") || raw.startsWith("/sign-up")) return "/";
  return raw;
}

async function applyAuthCookies(
  response: NextResponse,
  accessToken: string,
  refreshToken?: string
): Promise<NextResponse> {
  const accessOpts = await getCookieBaseOptions(ACCESS_TOKEN_MAX_AGE_SECONDS);
  response.cookies.set(SESSION_COOKIE_NAME, accessToken, accessOpts);
  if (refreshToken) {
    const refreshOpts = await getCookieBaseOptions(REFRESH_TOKEN_MAX_AGE_SECONDS);
    response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, refreshOpts);
  }
  return response;
}

async function clearCookiesOnResponse(response: NextResponse): Promise<NextResponse> {
  const clearOpts = await getCookieBaseOptions(0);
  response.cookies.set(SESSION_COOKIE_NAME, "", clearOpts);
  response.cookies.set(REFRESH_COOKIE_NAME, "", clearOpts);
  return response;
}

/**
 * POST /api/auth/refresh
 * Silently rotates the HttpOnly refresh token and issues a fresh access token.
 */
export async function POST(request: NextRequest) {
  try {
    const rawRefresh = await getRefreshTokenFromCookies();
    const result = await rotateRefreshSessionWithResult(
      rawRefresh,
      extractAuthRequestMeta(request)
    );

    if (!result.ok) {
      const response = NextResponse.json(
        { success: false, error: "Session expired", reason: result.reason },
        { status: 401 }
      );
      return await clearCookiesOnResponse(response);
    }

    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id: result.user.userId,
          email: result.user.email,
          name: result.user.name,
        },
      },
    });
    return await applyAuthCookies(response, result.accessToken, result.refreshToken);
  } catch (error) {
    console.error("POST /api/auth/refresh error:", error);
    // Do NOT clear cookies on transient DB/network errors
    return NextResponse.json(
      { success: false, error: "Failed to refresh session" },
      { status: 503 }
    );
  }
}

/**
 * GET /api/auth/refresh?redirect=/path
 * Server-side silent refresh used by middleware on top-level navigation.
 * Explicitly attaches Set-Cookie headers directly onto the 307 redirect response.
 */
export async function GET(request: NextRequest) {
  const redirectPath = getSafeRedirectPath(
    request.nextUrl.searchParams.get("redirect")
  );
  try {
    const rawRefresh = await getRefreshTokenFromCookies();
    const result = await rotateRefreshSessionWithResult(
      rawRefresh,
      extractAuthRequestMeta(request)
    );
    if (!result.ok) {
      const signInUrl = new URL("/sign-in", request.url);
      if (redirectPath !== "/") {
        signInUrl.searchParams.set("redirect", redirectPath);
      }
      return await clearCookiesOnResponse(NextResponse.redirect(signInUrl));
    }
    const response = NextResponse.redirect(new URL(redirectPath, request.url));
    return await applyAuthCookies(response, result.accessToken, result.refreshToken);
  } catch (error) {
    console.error("GET /api/auth/refresh error:", error);
    // Do NOT clear cookies or kick valid users to /sign-in on transient errors
    return NextResponse.json(
      { error: "Temporary authentication error. Please retry." },
      { status: 503 }
    );
  }
}
