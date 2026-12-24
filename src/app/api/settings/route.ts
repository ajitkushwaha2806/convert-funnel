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
      .select("autoAcceptCall preferredSimSlot")
      .lean();

    const dialerToken = await getSessionTokenFromCookies();

    return NextResponse.json({
      autoAcceptCall: Boolean(user?.autoAcceptCall),
      preferredSimSlot:
        typeof user?.preferredSimSlot === "number" ? user.preferredSimSlot : -1,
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
    const updateFields: Record<string, unknown> = {};
    if (body.autoAcceptCall !== undefined) {
      updateFields.autoAcceptCall = Boolean(body.autoAcceptCall);
    }
    if (body.preferredSimSlot !== undefined) {
      updateFields.preferredSimSlot = Number(body.preferredSimSlot);
    }

    const updated = await UserModel.findOneAndUpdate(
      { email: session.email.toLowerCase() },
      { $set: updateFields },
      { new: true }
    )
      .select("autoAcceptCall preferredSimSlot")
      .lean();

    return NextResponse.json({
      ok: true,
      autoAcceptCall: Boolean(updated?.autoAcceptCall),
      preferredSimSlot:
        typeof updated?.preferredSimSlot === "number" ? updated.preferredSimSlot : -1,
    });
  } catch (error: unknown) {
    console.error("PATCH /api/settings error:", error);
    return NextResponse.json({ error: "Failed to save settings" }, { status: 500 });
  }
}
