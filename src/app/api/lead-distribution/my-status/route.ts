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
    const now = new Date();
    const istTodayKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);
    const startOfDay = new Date(`${istTodayKey}T00:00:00.000+05:30`);
    const endOfDay = new Date(`${istTodayKey}T23:59:59.999+05:30`);
    const todayRange = { $gte: startOfDay, $lte: endOfDay };

    const config = await EmployeeDistributionConfigModel.findOne({
      organisationId,
      memberId,
    }).lean();

    const [activeLeads, heldDiscussionCount, processedAgg, teams, nextFollowUp] =
      await Promise.all([
        LeadModel.find({
          organisationId,
          "assignedTo.id": memberId,
          distributionState: { $ne: "held" },
          status: { $in: ["new", "not_connected"] },
        })
          .sort({ assignedAt: -1, createdAt: 1 })
          .lean(),
        LeadModel.countDocuments({
          organisationId,
          "assignedTo.id": memberId,
          status: "in_discussion",
          $or: [
            { createdAt: todayRange },
            { assignedAt: todayRange },
            { paymentDueDate: todayRange },
          ],
        }),
        LeadModel.aggregate([
          {
            $match: {
              organisationId,
              "history.timestamp": { $gte: startOfDay },
            },
          },
          { $unwind: "$history" },
          {
            $match: {
              "history.timestamp": { $gte: startOfDay },
              $or: [
                { "history.changedById": memberId },
                ...(ctx.member.email
                  ? [{ "history.changedByEmail": ctx.member.email.toLowerCase() }]
                  : []),
              ],
              "history.changedBy": { $nin: ["Distribution Engine", "System"] },
              $and: [
                {
                  $or: [
                    {
                      "history.action": {
                        $in: ["not_connected", "not_interested", "converted", "re_converted"],
                      },
                    },
                    {
                      "history.action": "status_change",
                      "history.toStatus": {
                        $in: [
                          "not_connected",
                          "call_again",
                          "in_discussion",
                          "not_interested",
                          "converted",
                          "invalid_number",
                        ],
                      },
                    },
                    { "history.callOutcome": { $exists: true, $ne: null } },
                    { "history.callDurationSec": { $exists: true, $ne: null } },
                    { "history.ringingDurationSec": { $exists: true, $ne: null } },
                  ],
                },
              ],
            },
          },
          {
            $group: {
              _id: {
                $switch: {
                  branches: [
                    {
                      case: {
                        $or: [
                          { $in: ["$history.action", ["converted", "re_converted"]] },
                          { $eq: ["$history.toStatus", "converted"] },
                        ],
                      },
                      then: "converted",
                    },
                    {
                      case: {
                        $or: [
                          { $eq: ["$history.action", "not_interested"] },
                          { $eq: ["$history.toStatus", "not_interested"] },
                        ],
                      },
                      then: "not_interested",
                    },
                    {
                      case: { $eq: ["$history.toStatus", "in_discussion"] },
                      then: "in_discussion",
                    },
                    {
                      case: { $eq: ["$history.toStatus", "call_again"] },
                      then: "call_again",
                    },
                    {
                      case: { $eq: ["$history.toStatus", "invalid_number"] },
                      then: "invalid_number",
                    },
                    {
                      case: {
                        $or: [
                          { $eq: ["$history.action", "not_connected"] },
                          { $eq: ["$history.toStatus", "not_connected"] },
                          {
                            $and: [
                              { $ne: ["$history.callOutcome", null] },
                              { $ne: ["$history.callOutcome", "picked_up"] },
                            ],
                          },
                        ],
                      },
                      then: "not_connected",
                    },
                  ],
                  default: "other_connected",
                },
              },
              count: { $sum: 1 },
            },
          },
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ] as any),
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

    const dispMap = new Map<string, number>();
    for (const row of processedAgg || []) {
      dispMap.set(String(row._id || ""), Number(row.count || 0));
    }
    const notConnectedToday = dispMap.get("not_connected") || 0;
    const callAgainToday = dispMap.get("call_again") || 0;
    const inDiscussionToday = dispMap.get("in_discussion") || 0;
    const notInterestedToday = dispMap.get("not_interested") || 0;
    const convertedToday = dispMap.get("converted") || 0;
    const invalidToday = dispMap.get("invalid_number") || 0;
    const otherConnectedToday = dispMap.get("other_connected") || 0;
    const connectedToday =
      callAgainToday +
      inDiscussionToday +
      notInterestedToday +
      convertedToday +
      otherConnectedToday;
    const processedTodayCount =
      connectedToday + notConnectedToday + invalidToday;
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
      todayDispositions: {
        totalCalls: processedTodayCount,
        connected: connectedToday,
        notConnected: notConnectedToday,
        callAgain: callAgainToday,
        inDiscussion: inDiscussionToday,
        notInterested: notInterestedToday,
        converted: convertedToday,
        invalidNumber: invalidToday,
      },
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
        isFollowUp: false,
        source: l.sourceCode || l.source || "other",
        services: l.services || [],
        notes: l.notes || "",
        zomatoUrl: l.zomatoUrl || "",
        paymentDueDate: l.paymentDueDate
          ? new Date(l.paymentDueDate).toISOString()
          : undefined,
        dealAmount: l.dealAmount || 0,
        receivedAmount: l.receivedAmount || 0,
        pendingAmount: l.pendingAmount || 0,
        collectNowAmount: l.collectNowAmount || 0,
        returnedCount: l.returnedCount || 0,
        assignedAt: l.assignedAt ? new Date(l.assignedAt).toISOString() : undefined,
        teamName: l.assignedTeamId ? teamById.get(l.assignedTeamId) || "" : "",
        history: Array.isArray(l.history)
          ? [...l.history]
              .reverse()
              .slice(0, 25)
              .map((h) => ({
                action: h.action,
                fromStatus: h.fromStatus,
                toStatus: h.toStatus,
                notes: h.notes || "",
                reason: h.reason || "",
                paymentDueDate: h.paymentDueDate
                  ? new Date(h.paymentDueDate).toISOString()
                  : undefined,
                changedBy: h.changedBy || "",
                timestamp: h.timestamp
                  ? new Date(h.timestamp).toISOString()
                  : undefined,
                callOutcome: h.callOutcome || "",
                callDurationSec: h.callDurationSec,
              }))
          : [],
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
