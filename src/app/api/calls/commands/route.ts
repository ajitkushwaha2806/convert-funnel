import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { CallCommandModel } from "@/models/CallCommand.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { LeadService } from "@/services/lead.service";
import { getSessionFromRequest } from "@/lib/auth-session";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";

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
          ringingDurationSec: cmd.ringingDurationSec,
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
    if (body.ringingDurationSec !== undefined) {
      updates.ringingDurationSec = Number(body.ringingDurationSec);
    }
    if (body.recordingUrl) updates.recordingUrl = String(body.recordingUrl);

    const updated = await CallCommandModel.findOneAndUpdate(
      { _id: id, userEmail: session.email.toLowerCase() },
      { $set: updates },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Command not found" }, { status: 404 });
    }

    // Persist call outcome, ringing duration, talk duration & recording into Lead transaction history
    if (updated.status === "completed" && updated.leadId) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const orConds: any[] = [];
        if (session.userId) orConds.push({ userId: session.userId });
        if (session.email) orConds.push({ email: session.email.toLowerCase() });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const memberQuery: any = orConds.length > 0 ? { $or: orConds } : {};
        if (updated.organisationId) memberQuery.organisationId = updated.organisationId;
        const member =
          orConds.length > 0
            ? await OrganizationMemberModel.findOne(memberQuery)
                .select("_id name email")
                .lean()
            : null;
        const actor = member
          ? {
              id: member._id.toString(),
              name: member.name || session.name || session.email,
              email: member.email || session.email,
            }
          : {
              id: session.userId,
              name: session.name || session.email,
              email: session.email,
            };

        const dur = Number(updated.durationSec || 0);
        const ring = Number(updated.ringingDurationSec || 0);

        if (updated.outcome === "ringing_no_answer" || updated.outcome === "busy") {
          await LeadService.updateLead(
            updated.leadId,
            {
              id: updated.leadId,
              status: "not_connected",
              notes:
                updated.outcome === "busy"
                  ? "Busy / Switched Off"
                  : "Ringing / No Answer",
              callOutcome: updated.outcome,
              ringingDurationSec: ring,
              callDurationSec: 0,
            },
            actor
          );
        } else if (updated.outcome === "answered") {
          const mins = Math.floor(dur / 60);
          const secs = dur % 60;
          const talkStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
          await LeadService.updateLead(
            updated.leadId,
            {
              id: updated.leadId,
              notes: `Call picked up (${talkStr} talk${ring > 0 ? `, ${ring}s ring` : ""})`,
              callOutcome: "answered",
              callDurationSec: dur,
              ringingDurationSec: ring,
              ...(updated.recordingUrl ? { recordingUrl: updated.recordingUrl } : {}),
            },
            actor
          );
        }

        if (updated.organisationId) {
          emitOrgRealtimeEvent(updated.organisationId, "LEAD_CALL_UPDATED", {
            leadId: updated.leadId,
            outcome: updated.outcome,
          });
        }
      } catch (leadErr) {
        console.error("Failed to log call into lead history:", leadErr);
      }
    }

    return NextResponse.json({
      ok: true,
      command: {
        id: updated._id.toString(),
        status: updated.status,
        outcome: updated.outcome,
        durationSec: updated.durationSec,
        ringingDurationSec: updated.ringingDurationSec,
        recordingUrl: updated.recordingUrl,
      },
    });
  } catch (error: unknown) {
    console.error("PATCH /api/calls/commands error:", error);
    return NextResponse.json({ error: "Failed to update call command" }, { status: 500 });
  }
}
