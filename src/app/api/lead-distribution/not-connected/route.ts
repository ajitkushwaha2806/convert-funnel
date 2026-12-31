import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { LeadModel } from "@/models/Lead.model";
import { LeadSourceModel } from "@/models/LeadSource.model";
import { LeadGodownModel } from "@/models/LeadGodown.model";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";

/**
 * POST /api/lead-distribution/not-connected
 * Marks a lead Not Connected, returns it to the Lead Godown,
 * releases fresh-lead capacity, and claims the next lead if ONLINE.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const leadId = String(body?.leadId || "").trim();
    const reason = String(body?.reason || "Not Connected").trim();

    if (!leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }

    const ctx = await getActiveMemberForSession(organisationId);
    if (ctx.error || !ctx.member) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const memberId = ctx.member._id.toString();

    const existingLead = await LeadModel.findOne({ _id: leadId, organisationId })
      .select("sourceId sourceCode source")
      .lean();
    if (!existingLead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const isInvalidNumber =
      reason.toLowerCase().includes("invalid") ||
      reason.toLowerCase().includes("wrong");

    if (isInvalidNumber) {
      const leadDoc = await LeadModel.findOne({ _id: leadId, organisationId });
      if (!leadDoc) {
        return NextResponse.json({ error: "Lead not found" }, { status: 404 });
      }
      const prevStatus = leadDoc.status;
      leadDoc.status = "invalid_number";
      leadDoc.distributionState = "closed";
      leadDoc.cooldownUntil = undefined;
      leadDoc.assignedTo = {
        id: "",
        name: "Unassigned",
        email: "",
        initials: "",
      };
      leadDoc.assignedAt = undefined;
      leadDoc.assignedTeamId = "";
      leadDoc.notes = `${reason} — closed from distribution`;
      leadDoc.history.push({
        action: "status_change",
        fromStatus: prevStatus,
        toStatus: "invalid_number",
        notes: `${reason} — permanently excluded from distribution`,
        changedBy: ctx.member.name,
        changedById: memberId,
        changedByEmail: ctx.member.email,
        timestamp: new Date(),
      } as never);
      await leadDoc.save();
      emitOrgRealtimeEvent(organisationId, "LEAD_RETURNED", {
        leadId,
        memberId,
        closedAsInvalid: true,
      });

      const nextClaim = await LeadDistributionEngine.claimNextLeadForEmployee(
        organisationId,
        memberId
      );

      return NextResponse.json({
        returned: false,
        closedAsInvalid: true,
        cooldownUntil: null,
        nextLeadAssigned: Boolean(nextClaim.lead),
        nextLeadId: nextClaim.lead?._id?.toString() || null,
        nextReason: nextClaim.reason,
      });
    }

    const srcCode = String(existingLead.sourceCode || existingLead.source || "")
      .trim()
      .toLowerCase();
    const srcQuery = existingLead.sourceId
      ? { organisationId, _id: existingLead.sourceId }
      : { organisationId, code: srcCode };
    const sourceDoc = (await LeadSourceModel.findOne(srcQuery)
      .select("godownId")
      .lean()) as { godownId?: string } | null;

    const godownDoc = sourceDoc?.godownId
      ? ((await LeadGodownModel.findOne({
          _id: sourceDoc.godownId,
          organisationId,
        })
          .select("notConnectedCooldownMinutes")
          .lean()) as { notConnectedCooldownMinutes?: number } | null)
      : null;

    const cooldownMinutes =
      typeof godownDoc?.notConnectedCooldownMinutes === "number"
        ? Math.max(0, godownDoc.notConnectedCooldownMinutes)
        : 180;

    const cooldownLabel =
      cooldownMinutes === 0
        ? "no cooldown"
        : cooldownMinutes >= 60 && cooldownMinutes % 60 === 0
        ? `${cooldownMinutes / 60}h cooldown`
        : `${cooldownMinutes}m cooldown`;

    const returned = await LeadDistributionEngine.returnLeadToGodown({
      leadId,
      organisationId,
      memberId,
      actorName: ctx.member.name,
      actorEmail: ctx.member.email,
      reason:
        cooldownMinutes > 0
          ? `Not Connected (${reason}) — held with executive (${cooldownLabel})`
          : `Not Connected (${reason}) — returned to Lead Godown (${cooldownLabel})`,
      nextStatus: "not_connected",
      cooldownMinutes,
    });

    if (!returned) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const nextClaim = await LeadDistributionEngine.claimNextLeadForEmployee(
      organisationId,
      memberId
    );

    return NextResponse.json({
      returned: true,
      cooldownUntil: returned.cooldownUntil || null,
      nextLeadAssigned: Boolean(nextClaim.lead),
      nextLeadId: nextClaim.lead?._id?.toString() || null,
      nextReason: nextClaim.reason,
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/not-connected error:", err);
    return NextResponse.json(
      { error: "Failed to return lead to Godown" },
      { status: 500 }
    );
  }
}
