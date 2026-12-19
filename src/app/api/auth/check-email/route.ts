import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const email = String(body?.email || "").toLowerCase().trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address" },
        { status: 400 }
      );
    }

    const user = await UserModel.findOne({ email }).select("passwordHash name").lean();

    return NextResponse.json({
      success: true,
      data: {
        email,
        exists: Boolean(user),
        hasPassword: Boolean(user?.passwordHash),
      },
    });
  } catch (error) {
    console.error("POST /api/auth/check-email error:", error);
    return NextResponse.json(
      { success: false, message: "Could not verify email address" },
      { status: 500 }
    );
  }
}
