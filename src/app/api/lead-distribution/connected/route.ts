import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadModel } from "@/models/Lead.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";
import {
  calculatePaymentStatus,
  calculatePendingAmount,
} from "@/helpers/lead.helper";

/**
 * POST /api/lead-distribution/connected
 * Saves Connected / In Discussion details, holds lead under the employee
 * (distributionState: "held"), releases fresh-lead capacity, and claims the next lead.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const leadId = String(body?.leadId || "").trim();
    const notes = String(body?.notes || "").trim();
    const paymentDueDate = body?.paymentDueDate
      ? new Date(body.paymentDueDate)
      : undefined;
    const dealAmount =
      body?.dealAmount !== undefined ? Math.max(0, Number(body.dealAmount) || 0) : undefined;
    const collectNowAmount =
      body?.collectNowAmount !== undefined
        ? Math.max(0, Number(body.collectNowAmount) || 0)
        : undefined;

    if (!leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }
    if (!notes) {
      return NextResponse.json(
        { error: "Discussion remark is required" },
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
    lead.notes = notes;
    if (paymentDueDate) lead.paymentDueDate = paymentDueDate;

    // Preserve employee ownership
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

    if (dealAmount !== undefined) {
      lead.dealAmount = dealAmount;
      lead.pendingAmount = calculatePendingAmount(
        dealAmount,
        lead.receivedAmount || 0
      );
      lead.paymentStatus = calculatePaymentStatus(
        dealAmount,
        lead.receivedAmount || 0
      );
    }
    if (collectNowAmount !== undefined) {
      lead.collectNowAmount = collectNowAmount;
    }

    lead.history.push({
      action: "status_change",
      fromStatus: previousStatus,
      toStatus: "in_discussion",
      dealAmount: lead.dealAmount,
      receivedAmount: lead.receivedAmount,
      pendingAmount: lead.pendingAmount,
      paymentDueDate: lead.paymentDueDate,
      paymentStatus: lead.paymentStatus,
      notes,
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
      nextLeadAssigned: Boolean(nextClaim.lead),
      nextLeadId: nextClaim.lead?._id?.toString() || null,
      nextReason: nextClaim.reason,
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/connected error:", err);
    return NextResponse.json(
      { error: "Failed to save discussion lead" },
      { status: 500 }
    );
  }
}
