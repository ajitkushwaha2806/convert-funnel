import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import { NextRequest, NextResponse } from "next/server";
import { OrganisationService } from "@/services/organisation.service";
import { clearSessionCookie, getSessionFromCookies } from "@/lib/auth-session";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { extractAuthRequestMeta, isSessionFamilyActive, upgradeLegacySession } from "@/lib/auth-refresh";

export async function GET(request: NextRequest) {
  const session = await getSessionFromCookies();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();

    if (!session.sid) {
      // Silently upgrade legacy 7-day cookies into tracked access + refresh sessions
      const canLogin = await OrganisationService.canUserLogin(
        session.email,
        session.userId
      );
      if (!canLogin) {
        await clearSessionCookie();
        return NextResponse.json({ error: "Account inactive" }, { status: 401 });
      }
      await upgradeLegacySession(
        {
          userId: session.userId,
          email: session.email,
          name: session.name,
        },
        extractAuthRequestMeta(request)
      );
    } else {
      const isActive = await isSessionFamilyActive(session.userId, session.sid);
      if (!isActive) {
        await clearSessionCookie();
        return NextResponse.json({ error: "Session revoked" }, { status: 401 });
      }
    }
  } catch (error) {
    console.error("GET /api/auth/me session check error:", error);
  }

  let avatar = "";
  try {
    await connectDB();
    const userDoc = (await UserModel.findById(session.userId)
      .select("avatar")
      .lean()) as { avatar?: string } | null;
    if (userDoc?.avatar) {
      avatar = userDoc.avatar;
    } else if (session.email) {
      const memberDoc = (await OrganizationMemberModel.findOne({
        email: session.email.toLowerCase(),
        avatar: { $exists: true, $ne: "" },
      })
        .select("avatar")
        .lean()) as { avatar?: string } | null;
      if (memberDoc?.avatar) {
        avatar = memberDoc.avatar;
      }
    }
  } catch {
    // Fallback gracefully without avatar
  }

  return NextResponse.json({
    user: {
      id: session.userId,
      name: session.name,
      email: session.email,
      avatar,
    },
  });
}
