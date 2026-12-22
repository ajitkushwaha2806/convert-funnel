import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { CallCommandModel } from "@/models/CallCommand.model";
import { getSessionFromRequest } from "@/lib/auth-session";

export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const body = await request.json();
    const leadId = String(body.leadId || "").trim();
    const phone = String(body.phone || "").trim();
    const restaurantName = String(body.restaurantName || "").trim();
    const organisationId = body.organisationId ? String(body.organisationId) : undefined;

    if (!leadId || !phone) {
      return NextResponse.json(
        { error: "leadId and phone are required" },
        { status: 400 }
      );
    }

    const userEmail = session.email.toLowerCase();

    // Cancel any stale pending commands for this user
    await CallCommandModel.updateMany(
      { userEmail, status: "pending" },
      { $set: { status: "cancelled" } }
    );

    const cmd = await CallCommandModel.create({
      userEmail,
      organisationId,
      leadId,
      phone,
      restaurantName,
      status: "pending",
    });

    return NextResponse.json({
      id: cmd._id.toString(),
      status: cmd.status,
      phone: cmd.phone,
      leadId: cmd.leadId,
    });
  } catch (error: unknown) {
    console.error("POST /api/calls/commands error:", error);
    const message = error instanceof Error ? error.message : "Failed to queue call";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const { searchParams } = new URL(request.url);
    const mode = searchParams.get("mode");
    const id = searchParams.get("id");
    const userEmail = session.email.toLowerCase();

    if (mode === "listen") {
      const cutoff = new Date(Date.now() - 90 * 1000);
      const pending = await CallCommandModel.findOneAndUpdate(
        {
          userEmail,
          status: "pending",
          createdAt: { $gte: cutoff },
        },
        { $set: { status: "dialing" } },
        { sort: { createdAt: -1 }, new: true }
      ).lean();

      if (!pending) {
        return NextResponse.json({ command: null });
      }

      return NextResponse.json({
        command: {
          id: pending._id.toString(),
          leadId: pending.leadId,
          phone: pending.phone,
          restaurantName: pending.restaurantName,
          organisationId: pending.organisationId,
          status: pending.status,
        },
      });
    }

    if (id && mongoose.Types.ObjectId.isValid(id)) {
      const cmd = await CallCommandModel.findOne({
        _id: id,
        userEmail,
      }).lean();

      if (!cmd) {
        return NextResponse.json({ error: "Command not found" }, { status: 404 });
      }

      return NextResponse.json({
        command: {
          id: cmd._id.toString(),
          leadId: cmd.leadId,
          phone: cmd.phone,
          status: cmd.status,
          outcome: cmd.outcome,
          durationSec: cmd.durationSec,
          recordingUrl: cmd.recordingUrl,
        },
      });
    }

    return NextResponse.json({ command: null });
  } catch (error: unknown) {
    console.error("GET /api/calls/commands error:", error);
    return NextResponse.json({ error: "Failed to check call command" }, { status: 500 });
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
    const id = String(body.id || "").trim();
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Valid command id required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};
    if (body.status) updates.status = body.status;
    if (body.outcome) updates.outcome = body.outcome;
    if (body.durationSec !== undefined) updates.durationSec = Number(body.durationSec);
    if (body.recordingUrl) updates.recordingUrl = String(body.recordingUrl);

    const updated = await CallCommandModel.findOneAndUpdate(
      { _id: id, userEmail: session.email.toLowerCase() },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Command not found" }, { status: 404 });
    }

    return NextResponse.json({
      ok: true,
      command: {
        id: updated._id.toString(),
        status: updated.status,
        outcome: updated.outcome,
        durationSec: updated.durationSec,
        recordingUrl: updated.recordingUrl,
      },
    });
  } catch (error: unknown) {
    console.error("PATCH /api/calls/commands error:", error);
    return NextResponse.json({ error: "Failed to update call command" }, { status: 500 });
  }
}
