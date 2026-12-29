import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadModel } from "@/models/Lead.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";

/**
 * POST /api/lead-distribution/call-again
 * Marks lead as Call Again with a scheduled callback date/time,
 * holds lead under the employee (distributionState: "held"),
 * and claims the next fresh lead for the desk.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const leadId = String(body?.leadId || "").trim();
    const notes = String(body?.notes || "").trim();
    const rawDue = body?.paymentDueDate;

    if (!leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }
    if (!rawDue) {
      return NextResponse.json(
        { error: "Follow-up date and time are required" },
        { status: 400 }
      );
    }

    const paymentDueDate = new Date(rawDue);
    if (isNaN(paymentDueDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid follow-up date and time" },
        { status: 400 }
      );
    }

    const ctx = await getActiveMemberForSession(organisationId);
    if (ctx.error || !ctx.member) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const memberId = ctx.member._id.toString();
    const lead = await LeadModel.findOne({ _id: leadId, organisationId });
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const previousStatus = lead.status;
    lead.status = "call_again";
    lead.distributionState = "held";
    lead.cooldownUntil = undefined;
    lead.paymentDueDate = paymentDueDate;
    if (notes) {
      lead.notes = notes;
    }

    lead.assignedTo = {
      id: memberId,
      name: ctx.member.name,
      email: ctx.member.email,
      initials:
        ctx.member.name
          .split(" ")
          .filter(Boolean)
          .map((p) => p[0])
          .join("")
          .toUpperCase()
          .slice(0, 2) || "U",
    };

    lead.history.push({
      action: "status_change",
      fromStatus: previousStatus,
      toStatus: "call_again",
      paymentDueDate,
      notes: notes || "Customer asked to call again",
      changedBy: ctx.member.name,
      changedById: memberId,
      changedByEmail: ctx.member.email,
      timestamp: new Date(),
    } as never);

    await lead.save();

    emitOrgRealtimeEvent(organisationId, "LEAD_CONNECTED", {
      leadId,
      memberId,
    });

    const nextClaim = await LeadDistributionEngine.claimNextLeadForEmployee(
      organisationId,
      memberId
    );

    return NextResponse.json({
      held: true,
      leadId,
      nextLead: nextClaim.lead || null,
      nextReason: nextClaim.reason,
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/call-again error:", err);
    return NextResponse.json(
      { error: "Failed to schedule call again" },
      { status: 500 }
    );
  }
}
