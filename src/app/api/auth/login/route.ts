import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import { verifyPassword } from "@/lib/auth-password";
import { extractAuthRequestMeta, issueAuthSession } from "@/lib/auth-refresh";
import { OrganisationService } from "@/services/organisation.service";

/**
 * POST /api/auth/login
 * Direct email + password login (after check-email confirms user has a password)
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const email = String(body?.email || "").toLowerCase().trim();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: "Email and password are required" },
        { status: 400 }
      );
    }

    const user = await UserModel.findOne({ email });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { success: false, message: "Invalid email or password" },
        { status: 401 }
      );
    }

    const canLogin = await OrganisationService.canUserLogin(
      email,
      user._id.toString()
    );
    if (!canLogin) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Your account is inactive. Please contact your organisation Admin.",
        },
        { status: 403 }
      );
    }

    await OrganisationService.acceptInvitationsForUser({
      email: user.email,
      userId: user._id.toString(),
      name: user.name,
      inviteToken: body?.inviteToken ? String(body.inviteToken) : undefined,
    });

    await issueAuthSession(
      {
        userId: user._id.toString(),
        email: user.email,
        name: user.name,
      },
      extractAuthRequestMeta(request)
    );

    return NextResponse.json({
      success: true,
      message: "Signed in successfully",
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      },
    });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to sign in" },
      { status: 500 }
    );
  }
}
