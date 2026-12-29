import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadModel } from "@/models/Lead.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";

/**
 * POST /api/lead-distribution/skip-followup
 * Skips a due follow-up lead on My Lead Desk, reschedules it to a new
 * follow-up date & time (`distributionState: "held"`), and pulls the next lead.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const leadId = String(body?.leadId || "").trim();
    const notes = String(body?.notes || "").trim();
    const nextFollowUpDate = body?.paymentDueDate
      ? new Date(body.paymentDueDate)
      : null;

    if (!leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }
    if (!nextFollowUpDate || Number.isNaN(nextFollowUpDate.getTime())) {
      return NextResponse.json(
        { error: "Next follow-up date and time is required" },
        { status: 400 }
      );
    }
    if (nextFollowUpDate.getTime() <= Date.now()) {
      return NextResponse.json(
        { error: "Next follow-up time must be in the future" },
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
    lead.status = "in_discussion";
    lead.distributionState = "held";
    lead.paymentDueDate = nextFollowUpDate;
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

    const formattedTime = nextFollowUpDate.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });

    lead.history.push({
      action: "status_change",
      fromStatus: previousStatus,
      toStatus: "in_discussion",
      paymentDueDate: nextFollowUpDate.toISOString(),
      notes: notes
        ? `Follow-up skipped & rescheduled to ${formattedTime} — ${notes}`
        : `Follow-up skipped & rescheduled to ${formattedTime}`,
      changedBy: ctx.member.name,
      changedById: memberId,
      changedByEmail: ctx.member.email,
      timestamp: new Date().toISOString(),
    } as never);

    await lead.save();

    emitOrgRealtimeEvent(organisationId, "LEAD_CONNECTED", {
      leadId: lead._id.toString(),
      memberId,
      skippedFollowUp: true,
    });

    const nextPull = await LeadDistributionEngine.claimNextLeadForEmployee(
      organisationId,
      memberId
    );

    return NextResponse.json({
      success: true,
      nextLead: nextPull.lead
        ? {
            id: nextPull.lead._id.toString(),
            name: nextPull.lead.name,
            restaurantName: nextPull.lead.restaurantName,
            phone: nextPull.lead.phone,
            source: nextPull.lead.sourceCode || nextPull.lead.source,
          }
        : null,
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/skip-followup error:", err);
    return NextResponse.json(
      { error: "Failed to skip & reschedule follow-up" },
      { status: 500 }
    );
  }
}
