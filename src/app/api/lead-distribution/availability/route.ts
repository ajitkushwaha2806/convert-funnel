import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import {
  EmployeeAvailabilityState,
  EmployeeDistributionConfigModel,
} from "@/models/EmployeeDistributionConfig.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";

/**
 * POST /api/lead-distribution/availability
 * Sets employee availability (ONLINE | BUSY | OFFLINE).
 * - ONLINE: updates heartbeat & auto-claims up to maxActiveLeads from Godown.
 * - OFFLINE: recovers unfinished fresh leads back to Godown (preserving In Discussion / Converted).
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const status = String(body?.status || "").toUpperCase() as EmployeeAvailabilityState;

    if (!["ONLINE", "BUSY", "OFFLINE"].includes(status)) {
      return NextResponse.json(
        { error: "status must be ONLINE, BUSY, or OFFLINE" },
        { status: 400 }
      );
    }

    const ctx = await getActiveMemberForSession(organisationId);
    if (ctx.error || !ctx.member || !ctx.session) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const memberId = ctx.member._id.toString();

    const config = await EmployeeDistributionConfigModel.findOneAndUpdate(
      { organisationId, memberId },
      {
        $set: {
          availabilityStatus: status,
          lastHeartbeatAt: new Date(),
        },
        $setOnInsert: {
          organisationId,
          memberId,
          maxActiveLeads: 1,
          autoDistributionEnabled: true,
        },
      },
      { upsert: true, new: true }
    ).lean();

    let claimedCount = 0;
    let recoveredCount = 0;

    if (status === "ONLINE" && config.autoDistributionEnabled !== false) {
      const maxActive = config.maxActiveLeads || 1;
      for (let i = 0; i < maxActive; i++) {
        const res = await LeadDistributionEngine.claimNextLeadForEmployee(
          organisationId,
          memberId
        );
        if (!res.lead) break;
        claimedCount += 1;
      }
    } else if (status === "OFFLINE") {
      recoveredCount = await LeadDistributionEngine.recoverOfflineEmployeeLeads(
        organisationId,
        memberId,
        ctx.member.name,
        ctx.member.email
      );
    }

    const availEvent =
      status === "ONLINE"
        ? "EMPLOYEE_ONLINE"
        : status === "BUSY"
        ? "EMPLOYEE_BUSY"
        : "EMPLOYEE_OFFLINE";
    emitOrgRealtimeEvent(organisationId, availEvent, {
      memberId,
      name: ctx.member.name,
      claimedCount,
      recoveredCount,
    });

    return NextResponse.json({
      availabilityStatus: status,
      claimedCount,
      recoveredCount,
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/availability error:", err);
    return NextResponse.json(
      { error: "Failed to update availability" },
      { status: 500 }
    );
  }
}
