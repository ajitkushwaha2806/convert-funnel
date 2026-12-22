import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import {
  getSessionFromRequest,
  getSessionTokenFromCookies,
} from "@/lib/auth-session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const user = await UserModel.findOne({ email: session.email.toLowerCase() })
      .select("autoAcceptCall")
      .lean();

    const dialerToken = await getSessionTokenFromCookies();

    return NextResponse.json({
      autoAcceptCall: Boolean(user?.autoAcceptCall),
      dialerToken: dialerToken || "",
    });
  } catch (error: unknown) {
    console.error("GET /api/settings error:", error);
    return NextResponse.json({ error: "Failed to load settings" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const body = await request.json();
    const autoAcceptCall = Boolean(body.autoAcceptCall);

    await UserModel.findOneAndUpdate(
      { email: session.email.toLowerCase() },
      { $set: { autoAcceptCall } }
    );

    return NextResponse.json({
      ok: true,
      autoAcceptCall,
    });
  } catch (error: unknown) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
