import { NextRequest, NextResponse } from "next/server";
import { REFRESH_COOKIE_NAME, SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth-session";

const AUTH_PAGES = ["/sign-in", "/sign-up"] as const;
const PUBLIC_API_PREFIXES = ["/api/auth", "/api/leads"] as const;

const SECURITY_HEADERS: Record<string, string> = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
};

function matchesPrefix(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function applySecurityHeaders(response: NextResponse): NextResponse {
  for (const [key, value] of Object.entries(SECURITY_HEADERS)) {
    response.headers.set(key, value);
  }
  return response;
}

function clearStaleSessionCookie(response: NextResponse): NextResponse {
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (pathname.startsWith("/api/") && matchesPrefix(pathname, PUBLIC_API_PREFIXES)) {
    return applySecurityHeaders(NextResponse.next());
  }

  const isAuthPage = matchesPrefix(pathname, AUTH_PAGES);
  const accessToken = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const rawSession = accessToken ? await verifySessionToken(accessToken) : null;
  const session = rawSession?.sid ? rawSession : null;

  if (isAuthPage) {
    if (session) {
      return applySecurityHeaders(
        NextResponse.redirect(new URL("/", request.url))
      );
    }
    const response = NextResponse.next();
    if (accessToken) clearStaleSessionCookie(response);
    return applySecurityHeaders(response);
  }

  if (!session) {
    if (pathname.startsWith("/api/")) {
      const response = NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
      if (accessToken) clearStaleSessionCookie(response);
      return applySecurityHeaders(response);
    }

    const returnTo = `${pathname}${search}`;
    const isPrefetch =
      request.headers.get("next-router-prefetch") !== null ||
      request.headers.get("purpose") === "prefetch";
    const isRscRequest = request.headers.get("rsc") !== null;
    const isHtmlNavigation =
      request.method === "GET" &&
      !isPrefetch &&
      !isRscRequest &&
      (request.headers.get("accept") || "").includes("text/html");

    // Only redirect real top-level document navigations to /api/auth/refresh so
    // parallel <Link prefetch> and RSC requests never race to rotate the token.
    if (refreshToken && isHtmlNavigation) {
      const refreshUrl = new URL("/api/auth/refresh", request.url);
      if (returnTo.startsWith("/") && !returnTo.startsWith("//")) {
        refreshUrl.searchParams.set("redirect", returnTo);
      }
      return applySecurityHeaders(NextResponse.redirect(refreshUrl));
    }

    // For background prefetches or RSC requests while a refresh cookie is present,
    // return 401 without clearing cookies so the client can cleanly refresh or navigate.
    if (refreshToken && (isPrefetch || isRscRequest)) {
      return applySecurityHeaders(
        NextResponse.json({ error: "Access token expired" }, { status: 401 })
      );
    }

    const signInUrl = new URL("/sign-in", request.url);
    if (returnTo !== "/" && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
      signInUrl.searchParams.set("redirect", returnTo);
    }
    const response = NextResponse.redirect(signInUrl);
    if (accessToken) clearStaleSessionCookie(response);
    return applySecurityHeaders(response);
  }

  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
