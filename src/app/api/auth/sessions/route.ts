import { NextRequest, NextResponse } from "next/server";
import { OrganisationService } from "@/services/organisation.service";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth-session";
import { extractAuthRequestMeta, isSessionFamilyActive, listActiveSessions, upgradeLegacySession } from "@/lib/auth-refresh";

/**
 * GET /api/auth/sessions
 * Returns all active devices/sessions for the signed-in user.
 * Silently upgrades legacy cookies (without `sid`) into tracked sessions.
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let currentSid = session.sid;
    if (!currentSid) {
      const canLogin = await OrganisationService.canUserLogin(
        session.email,
        session.userId
      );
      if (!canLogin) {
        await clearSessionCookie();
        return NextResponse.json({ error: "Account inactive" }, { status: 401 });
      }
      const issued = await upgradeLegacySession(
        {
          userId: session.userId,
          email: session.email,
          name: session.name,
        },
        extractAuthRequestMeta(request)
      );
      currentSid = issued.familyId;
    } else {
      const isActive = await isSessionFamilyActive(session.userId, currentSid);
      if (!isActive) {
        await clearSessionCookie();
        return NextResponse.json({ error: "Session revoked" }, { status: 401 });
      }
    }

    const sessions = await listActiveSessions(session.userId, currentSid);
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
