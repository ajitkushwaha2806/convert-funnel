import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { EmployeeDistributionConfigModel } from "@/models/EmployeeDistributionConfig.model";
import { LeadModel } from "@/models/Lead.model";
import { LeadTeamModel } from "@/models/LeadTeam.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";

/**
 * GET /api/lead-distribution/my-status?organisationId=...
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const ctx = await getActiveMemberForSession(organisationId);
    if (ctx.error || !ctx.member) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const memberId = ctx.member._id.toString();
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const now = new Date();

    const config = await EmployeeDistributionConfigModel.findOne({
      organisationId,
      memberId,
    }).lean();

    if (
      config?.availabilityStatus === "ONLINE" &&
      config?.autoDistributionEnabled !== false
    ) {
      const currentFresh = await LeadDistributionEngine.getEmployeeFreshCount(
        organisationId,
        memberId
      );
      if (currentFresh < (config.maxActiveLeads || 1)) {
        await LeadDistributionEngine.claimDueFollowUpForEmployee(
          organisationId,
          memberId,
          ctx.member.email
        );
      }
    }

    const [activeLeads, heldDiscussionCount, processedTodayCount, teams, nextFollowUp] =
      await Promise.all([
        LeadModel.find({
          organisationId,
          "assignedTo.id": memberId,
          distributionState: { $ne: "held" },
          $or: [
            { status: { $in: ["new", "not_connected"] } },
            { status: "in_discussion", distributionState: "assigned" },
          ],
        })
          .sort({ assignedAt: -1, createdAt: 1 })
          .lean(),
        LeadModel.countDocuments({
          organisationId,
          "assignedTo.id": memberId,
          status: "in_discussion",
        }),
        LeadModel.countDocuments({
          organisationId,
          "history.changedById": memberId,
          "history.timestamp": { $gte: startOfDay.toISOString() },
        }),
        LeadTeamModel.find({
          organisationId,
          isActive: true,
          memberIds: memberId,
        })
          .select("_id name")
          .lean(),
        LeadModel.findOne({
          organisationId,
          "assignedTo.id": memberId,
          status: "in_discussion",
          distributionState: "held",
          paymentDueDate: { $gt: now },
        })
          .sort({ paymentDueDate: 1 })
          .select("paymentDueDate")
          .lean(),
      ]);

    const teamById = new Map(teams.map((t) => [t._id.toString(), t.name]));

    return NextResponse.json({
      memberId,
      availabilityStatus: config?.availabilityStatus || "OFFLINE",
      maxActiveLeads: config?.maxActiveLeads || 1,
      autoDistributionEnabled:
        config?.autoDistributionEnabled !== undefined
          ? Boolean(config.autoDistributionEnabled)
          : true,
      activeFreshCount: activeLeads.length,
      heldDiscussionCount,
      processedTodayCount,
      nextFollowUpAt: nextFollowUp?.paymentDueDate
        ? new Date(nextFollowUp.paymentDueDate).toISOString()
        : null,
      activeLeads: activeLeads.map((l) => ({
        id: l._id.toString(),
        organisationId: l.organisationId,
        name: l.name || "",
        restaurantName: l.restaurantName || "",
        phone: l.phone || "",
        email: l.email || "",
        city: l.city || "",
        status: l.status,
        isFollowUp: l.status === "in_discussion",
        source: l.sourceCode || l.source || "other",
        services: l.services || [],
        notes: l.notes || "",
        dealAmount: l.dealAmount || 0,
        collectNowAmount: l.collectNowAmount || 0,
        returnedCount: l.returnedCount || 0,
        assignedAt: l.assignedAt ? new Date(l.assignedAt).toISOString() : undefined,
        teamName: l.assignedTeamId ? teamById.get(l.assignedTeamId) || "" : "",
      })),
    });
  } catch (err) {
    console.error("GET /api/lead-distribution/my-status error:", err);
    return NextResponse.json(
      { error: "Failed to load status" },
      { status: 500 }
    );
  }
}
