import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getRefreshTokenFromCookies } from "@/lib/auth-session";
import { extractAuthRequestMeta, rotateRefreshSession } from "@/lib/auth-refresh";

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return "/";
  if (raw.startsWith("/sign-in") || raw.startsWith("/sign-up")) return "/";
  return raw;
}

/**
 * POST /api/auth/refresh
 * Silently rotates the HttpOnly refresh token and issues a fresh 15m access token.
 */
export async function POST(request: NextRequest) {
  try {
    const rawRefresh = await getRefreshTokenFromCookies();
    const user = await rotateRefreshSession(
      rawRefresh,
      extractAuthRequestMeta(request)
    );

    if (!user) {
      await clearSessionCookie();
      return NextResponse.json(
        { success: false, error: "Session expired" },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        user: {
          id: user.userId,
          email: user.email,
          name: user.name,
        },
      },
    });
  } catch (error) {
    console.error("POST /api/auth/refresh error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to refresh session" },
      { status: 500 }
    );
  }
}

/**
 * GET /api/auth/refresh?redirect=/path
 * Server-side silent refresh used by middleware on page navigation when the 15m access cookie expired.
 */
export async function GET(request: NextRequest) {
  const redirectPath = getSafeRedirectPath(
    request.nextUrl.searchParams.get("redirect")
  );
  try {
    const rawRefresh = await getRefreshTokenFromCookies();
    const user = await rotateRefreshSession(
      rawRefresh,
      extractAuthRequestMeta(request)
    );
    if (!user) {
      await clearSessionCookie();
      const signInUrl = new URL("/sign-in", request.url);
      if (redirectPath !== "/") {
        signInUrl.searchParams.set("redirect", redirectPath);
      }
      return NextResponse.redirect(signInUrl);
    }
    return NextResponse.redirect(new URL(redirectPath, request.url));
  } catch (error) {
    console.error("GET /api/auth/refresh error:", error);
    return NextResponse.redirect(new URL("/sign-in", request.url));
  }
}
