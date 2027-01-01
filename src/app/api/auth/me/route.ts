import { connectDB } from "@/lib/db";
import { NextResponse } from "next/server";
import { UserModel } from "@/models/User.model";
import { isSessionFamilyActive } from "@/lib/auth-refresh";
import { clearAccessCookieOnly, clearSessionCookie, getSessionFromCookies } from "@/lib/auth-session";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session || !session.sid) {
    if (session) await clearAccessCookieOnly();
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const isActive = await isSessionFamilyActive(session.userId, session.sid);
  if (!isActive) {
    await clearSessionCookie();
    return NextResponse.json({ error: "Session revoked" }, { status: 401 });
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
