import { NextRequest, NextResponse } from "next/server";
import { revokeSessionByFamily } from "@/lib/auth-refresh";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth-session";

/**
 * DELETE /api/auth/sessions/:familyId
 * Logs out a single device session belonging to the signed-in user.
 */
export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ familyId: string }> }
) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { familyId } = await context.params;
    const cleanId = decodeURIComponent(familyId || "").trim();
    if (!cleanId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    await revokeSessionByFamily(session.userId, cleanId);

    const loggedOutCurrent = Boolean(session.sid && session.sid === cleanId);
    if (loggedOutCurrent) {
      await clearSessionCookie();
    }

    return NextResponse.json({
      success: true,
      loggedOutCurrent,
    });
  } catch (error) {
    console.error("DELETE /api/auth/sessions/[familyId] error:", error);
    return NextResponse.json(
      { error: "Failed to revoke session" },
      { status: 500 }
    );
  }
}
