import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { LeadModel } from "@/models/Lead.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { EmployeeDistributionConfigModel } from "@/models/EmployeeDistributionConfig.model";
import { LeadTeamModel } from "@/models/LeadTeam.model";
import { LeadGodownModel } from "@/models/LeadGodown.model";
import { LeadSourceModel } from "@/models/LeadSource.model";

/**
 * GET /api/lead-distribution/overview?organisationId=...
 * Manager live monitoring snapshot (automatically runs stale heartbeat recovery).
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const [recovery] = await Promise.all([
      LeadDistributionEngine.recoverStaleOnlineEmployees(organisationId, 5),
      LeadDistributionEngine.releaseExpiredCooldownLeads(organisationId),
      LeadDistributionEngine.releaseMissedFollowUps(organisationId),
    ]);

    const now = new Date();
    const [
      members,
      configs,
      teams,
      activeFreshLeads,
      heldDiscussionAgg,
      totalWaitingGodown,
      totalCooldownHold,
      returnedAgg,
      godowns,
      sources,
      statusBySourceAgg,
    ] = await Promise.all([
      OrganizationMemberModel.find({ organisationId, status: "Active" })
        .sort({ name: 1 })
        .lean(),
      EmployeeDistributionConfigModel.find({ organisationId }).lean(),
      LeadTeamModel.find({ organisationId }).lean(),
      LeadModel.find({
        organisationId,
        "assignedTo.name": { $nin: ["Unassigned", ""] },
        $or: [
          {
            status: { $in: ["new", "not_connected"] },
            distributionState: { $ne: "held" },
          },
          {
            status: "in_discussion",
            distributionState: "assigned",
          },
        ],
      })
        .select("name restaurantName phone sourceCode source assignedTo assignedTeamId assignedAt")
        .lean(),
      LeadModel.aggregate([
        { $match: { organisationId, status: "in_discussion" } },
        { $group: { _id: "$assignedTo.id", count: { $sum: 1 } } },
      ]),
      LeadModel.countDocuments({
        organisationId,
        status: { $in: ["new", "not_connected"] },
        distributionState: { $nin: ["held", "closed"] },
        $and: [
          {
            $or: [
              { "assignedTo.name": "Unassigned" },
              { "assignedTo.name": "" },
              { "assignedTo.name": { $exists: false } },
            ],
          },
          {
            $or: [
              { cooldownUntil: { $exists: false } },
              { cooldownUntil: null },
              { cooldownUntil: { $lte: now } },
            ],
          },
        ],
      }),
      LeadModel.countDocuments({
        organisationId,
        status: { $in: ["new", "not_connected"] },
        distributionState: { $nin: ["held", "closed"] },
        cooldownUntil: { $gt: now },
        $or: [
          { "assignedTo.name": "Unassigned" },
          { "assignedTo.name": "" },
          { "assignedTo.name": { $exists: false } },
        ],
      }),
      LeadModel.aggregate([
        { $match: { organisationId, returnedCount: { $gt: 0 } } },
        { $group: { _id: null, total: { $sum: "$returnedCount" } } },
      ]),
      LeadGodownModel.find({ organisationId })
        .sort({ priority: 1, createdAt: 1 })
        .select("_id name priority isActive")
        .lean(),
      LeadSourceModel.find({ organisationId })
        .select("_id code godownId")
        .lean(),
      LeadModel.aggregate([
        { $match: { organisationId } },
        {
          $group: {
            _id: {
              source: {
                $toLower: {
                  $cond: [
                    { $gt: ["$sourceCode", ""] },
                    "$sourceCode",
                    { $ifNull: ["$source", ""] },
                  ],
                },
              },
              status: "$status",
            },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const configByMember = new Map(configs.map((c) => [c.memberId, c]));
    const heldByMember = new Map(
      heldDiscussionAgg.map((r) => [String(r._id || ""), Number(r.count || 0)])
    );

    let onlineCount = 0;
    let busyCount = 0;
    let offlineCount = 0;

    const employeeStats = members.map((m) => {
      const mId = m._id.toString();
      const cfg = configByMember.get(mId);
      const status = cfg?.availabilityStatus || "OFFLINE";
      if (status === "ONLINE") onlineCount += 1;
      else if (status === "BUSY") busyCount += 1;
      else offlineCount += 1;

      const freshLeads = activeFreshLeads.filter(
        (l) => l.assignedTo?.id === mId
      );

      return {
        memberId: mId,
        name: m.name,
        email: m.email,
        avatar: m.avatar || "",
        availabilityStatus: status,
        lastHeartbeatAt: cfg?.lastHeartbeatAt
          ? new Date(cfg.lastHeartbeatAt).toISOString()
          : undefined,
        maxActiveLeads: cfg?.maxActiveLeads || 1,
        activeFreshCount: freshLeads.length,
        heldDiscussionCount: heldByMember.get(mId) || 0,
        activeFreshLeads: freshLeads.map((l) => ({
          id: l._id.toString(),
          title: l.restaurantName || l.name || l.phone,
          phone: l.phone,
          source: l.sourceCode || l.source,
        })),
      };
    });

    const teamStats = teams.map((t) => {
      const tId = t._id.toString();
      const memberSet = new Set(t.memberIds || []);
      const onlineInTeam = employeeStats.filter(
        (e) => memberSet.has(e.memberId) && e.availabilityStatus === "ONLINE"
      ).length;
      const currentWorkload = activeFreshLeads.filter(
        (l) => l.assignedTeamId === tId
      ).length;

      return {
        id: tId,
        name: t.name,
        isActive: Boolean(t.isActive),
        maxActiveLeads: t.maxActiveLeads || 20,
        currentWorkload,
        onlineMembers: onlineInTeam,
        totalMembers: (t.memberIds || []).length,
      };
    });

    const sourceCodesByGodown = new Map<string, Set<string>>();
    for (const src of sources) {
      if (!src.godownId || !src.code) continue;
      const gId = String(src.godownId);
      if (!sourceCodesByGodown.has(gId)) sourceCodesByGodown.set(gId, new Set());
      sourceCodesByGodown.get(gId)!.add(src.code.toLowerCase());
    }

    const godownDispositions = godowns.map((g) => {
      const gId = g._id.toString();
      const codes = sourceCodesByGodown.get(gId) || new Set<string>();
      const counts = {
        new: 0,
        not_connected: 0,
        call_again: 0,
        in_discussion: 0,
        converted: 0,
        not_interested: 0,
        invalid_number: 0,
      };
      let total = 0;
      for (const row of statusBySourceAgg) {
        const srcCode = String(row._id?.source || "").toLowerCase();
        if (!codes.has(srcCode)) continue;
        const st = row._id?.status as keyof typeof counts;
        const c = Number(row.count || 0);
        if (st && st in counts) {
          counts[st] += c;
        }
        total += c;
      }
      return {
        id: gId,
        name: g.name,
        priority: g.priority || 1,
        isActive: Boolean(g.isActive),
        total,
        counts,
      };
    });

    return NextResponse.json({
      recovery,
      summary: {
        totalWaitingGodown,
        totalCooldownHold,
        assignedFreshCount: activeFreshLeads.length,
        heldDiscussionCount: heldDiscussionAgg.reduce(
          (s, r) => s + Number(r.count || 0),
          0
        ),
        returnedCountTotal: Number(returnedAgg[0]?.total || 0),
        onlineCount,
        busyCount,
        offlineCount,
      },
      employees: employeeStats,
      teams: teamStats,
      godownDispositions,
    });
  } catch (err) {
    console.error("GET /api/lead-distribution/overview error:", err);
    return NextResponse.json(
      { error: "Failed to load live overview" },
      { status: 500 }
    );
  }
}
