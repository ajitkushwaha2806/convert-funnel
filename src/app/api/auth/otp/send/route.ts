import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import { OtpModel } from "@/models/Otp.model";
import { generateOtpCode, hashOtpCode } from "@/lib/auth-password";
import { sendOtpEmail } from "@/lib/mailer";
import { OrganisationService } from "@/services/organisation.service";

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();

    const email = String(body?.email || "").toLowerCase().trim();
    const purpose = (
      ["LOGIN", "REGISTER", "RESET_PASSWORD"].includes(body?.purpose)
        ? body.purpose
        : "LOGIN"
    ) as "LOGIN" | "REGISTER" | "RESET_PASSWORD";

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    const existingUser = await UserModel.findOne({ email }).select("_id passwordHash name").lean();

    if (purpose === "RESET_PASSWORD" && !existingUser) {
      return NextResponse.json(
        { success: false, message: "No account found with this email address" },
        { status: 404 }
      );
    }

    if (purpose === "LOGIN" || purpose === "RESET_PASSWORD") {
      const canLogin = await OrganisationService.canUserLogin(
        email,
        existingUser?._id?.toString()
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
    }

    if (purpose === "REGISTER" && existingUser?.passwordHash) {
      return NextResponse.json(
        { success: false, message: "An account with this email already exists. Please sign in." },
        { status: 400 }
      );
    }

    // Throttle resends to 30 seconds
    const recent = await OtpModel.findOne({
      email,
      purpose,
      used: false,
      createdAt: { $gte: new Date(Date.now() - 30 * 1000) },
    }).lean();

    if (recent) {
      return NextResponse.json(
        { success: false, message: "Please wait 30 seconds before requesting another code" },
        { status: 400 }
      );
    }

    await OtpModel.updateMany({ email, purpose, used: false }, { $set: { used: true } });

    const code = generateOtpCode();
    await OtpModel.create({
      email,
      codeHash: hashOtpCode(email, code),
      purpose,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000),
    });

    const mailRes = await sendOtpEmail(
      email,
      code,
      purpose === "REGISTER" ? "signup" : "login"
    );

    return NextResponse.json({
      success: true,
      message: "Verification code sent to your email",
      data: {
        email,
        purpose,
        ...(mailRes.devOtp ? { devOtp: mailRes.devOtp } : {}),
      },
    });
  } catch (error) {
    console.error("POST /api/auth/otp/send error:", error);
    return NextResponse.json(
      { success: false, message: "Failed to send verification code" },
      { status: 500 }
    );
  }
}
