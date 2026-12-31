import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import { OtpModel } from "@/models/Otp.model";
import { hashOtpCode, hashPassword } from "@/lib/auth-password";
import { extractAuthRequestMeta, issueAuthSession } from "@/lib/auth-refresh";
import { OrganisationService } from "@/services/organisation.service";

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();

    const email = String(body?.email || "").toLowerCase().trim();
    const otp = String(body?.otp || "").trim();
    const purpose = (
      ["LOGIN", "REGISTER", "RESET_PASSWORD"].includes(body?.purpose)
        ? body.purpose
        : "LOGIN"
    ) as "LOGIN" | "REGISTER" | "RESET_PASSWORD";

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { success: false, message: "Valid email address is required" },
        { status: 400 }
      );
    }
    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json(
        { success: false, message: "Please enter the 6-digit verification code" },
        { status: 400 }
      );
    }

    const otpRecord = await OtpModel.findOne({
      email,
      purpose,
      used: false,
      expiresAt: { $gt: new Date() },
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return NextResponse.json(
        {
          success: false,
          message: "Verification code expired or not found. Please request a new one.",
        },
        { status: 400 }
      );
    }

    if (otpRecord.attempts >= 5) {
      otpRecord.used = true;
      await otpRecord.save();
      return NextResponse.json(
        { success: false, message: "Too many failed attempts. Please request a new code." },
        { status: 400 }
      );
    }

    if (otpRecord.codeHash !== hashOtpCode(email, otp)) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      return NextResponse.json(
        { success: false, message: "Invalid verification code. Please check and try again." },
        { status: 400 }
      );
    }

    if (purpose === "REGISTER" && body?.verifyOnly === true) {
      return NextResponse.json({
        success: true,
        message: "Email verified",
        data: { verified: true, email },
      });
    }

    otpRecord.used = true;
    await otpRecord.save();

    let user = await UserModel.findOne({ email });
    const canLogin = await OrganisationService.canUserLogin(
      email,
      user?._id?.toString()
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

    if (purpose === "RESET_PASSWORD") {
      const newPassword = String(body?.newPassword || "");
      if (newPassword.length < 6) {
        return NextResponse.json(
          { success: false, message: "New password must be at least 6 characters long" },
          { status: 400 }
        );
      }
      if (!user) {
        return NextResponse.json(
          { success: false, message: "Account not found" },
          { status: 404 }
        );
      }
      user.passwordHash = hashPassword(newPassword);
      user.isVerified = true;
      await user.save();
    } else if (purpose === "REGISTER") {
      const name = String(body?.name || "").trim();
      const password = String(body?.password || "");
      if (name.length < 2) {
        return NextResponse.json(
          { success: false, message: "Please enter your full name" },
          { status: 400 }
        );
      }
      if (password.length < 6) {
        return NextResponse.json(
          { success: false, message: "Password must be at least 6 characters long" },
          { status: 400 }
        );
      }

      const passwordHash = hashPassword(password);
      if (!user) {
        user = await UserModel.create({
          name,
          email,
          passwordHash,
          isVerified: true,
        });
      } else {
        user.name = name;
        user.passwordHash = passwordHash;
        user.isVerified = true;
        await user.save();
      }
    } else {
      if (!user) {
        user = await UserModel.create({
          name: email.split("@")[0],
          email,
          passwordHash: hashPassword(otp + Date.now()),
          isVerified: true,
        });
      }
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
      message: "Authenticated successfully",
      data: {
        user: {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
        },
      },
    });
  } catch (error) {
    console.error("POST /api/auth/otp/verify error:", error);
    return NextResponse.json(
      { success: false, message: "Verification failed" },
      { status: 500 }
    );
  }
}
