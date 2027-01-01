import { NextResponse } from "next/server";
import { isSessionFamilyActive, listActiveSessions } from "@/lib/auth-refresh";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth-session";

/**
 * GET /api/auth/sessions
 * Returns all active devices/sessions for the signed-in user.
 */
export async function GET() {
  try {
    const session = await getSessionFromCookies();
    if (!session || !session.sid) {
      if (session) await clearSessionCookie();
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isActive = await isSessionFamilyActive(session.userId, session.sid);
    if (!isActive) {
      await clearSessionCookie();
      return NextResponse.json({ error: "Session revoked" }, { status: 401 });
    }

    const sessions = await listActiveSessions(session.userId, session.sid);
    return NextResponse.json({
      success: true,
      sessions,
      count: sessions.length,
    });
  } catch (error) {
    console.error("GET /api/auth/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to load active sessions" },
      { status: 500 }
    );
  }
}
