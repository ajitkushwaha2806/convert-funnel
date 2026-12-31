import { NextRequest, NextResponse } from "next/server";
import { revokeAllSessions } from "@/lib/auth-refresh";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth-session";

/**
 * POST /api/auth/sessions/logout-all
 * Body: { includeCurrent?: boolean }
 * Revokes all active sessions for the signed-in user (or all other devices).
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const includeCurrent = Boolean(body?.includeCurrent);

    const revokedCount = await revokeAllSessions(
      session.userId,
      includeCurrent ? undefined : session.sid
    );

    if (includeCurrent) {
      await clearSessionCookie();
    }

    return NextResponse.json({
      success: true,
      revokedCount,
      loggedOutCurrent: includeCurrent,
    });
  } catch (error) {
    console.error("POST /api/auth/sessions/logout-all error:", error);
    return NextResponse.json(
      { error: "Failed to log out devices" },
      { status: 500 }
    );
  }
}
