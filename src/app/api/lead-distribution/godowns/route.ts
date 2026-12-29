import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadGodownModel } from "@/models/LeadGodown.model";
import { LeadSourceModel } from "@/models/LeadSource.model";
import { LeadRoutingRuleModel } from "@/models/LeadRoutingRule.model";
import { LeadModel } from "@/models/Lead.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";

/**
 * Idempotently migrates legacy sourceId-based routing rules to Godown-based routing rules
 * and drops the legacy unique index on (organisationId, sourceId, teamId).
 */
export async function ensureGodownMigration(organisationId: string) {
  try {
    await LeadRoutingRuleModel.collection
      .dropIndex("organisationId_1_sourceId_1_teamId_1")
      .catch(() => {});

    const legacyRules = await LeadRoutingRuleModel.find({
      organisationId,
      $or: [{ godownId: { $exists: false } }, { godownId: "" }],
      sourceId: { $exists: true, $ne: "" },
    }).lean();

    if (legacyRules.length === 0) return;

    const legacySourceIds = Array.from(
      new Set(legacyRules.map((r) => String(r.sourceId || "")).filter(Boolean))
    );
    const sources = await LeadSourceModel.find({
      _id: { $in: legacySourceIds },
      organisationId,
    }).lean();

    for (const src of sources) {
      const srcId = src._id.toString();
      let gId = src.godownId || "";
      if (!gId) {
        const existingGodown = await LeadGodownModel.findOne({
          organisationId,
          name: src.name,
        }).lean();
        if (existingGodown) {
          gId = existingGodown._id.toString();
        } else {
          const created = await LeadGodownModel.create({
            organisationId,
            name: src.name,
            description: src.description || `Auto-created godown for ${src.name}`,
            priority: src.priority || 1,
            isActive: src.isActive !== false,
          });
          gId = created._id.toString();
        }
        await LeadSourceModel.updateOne(
          { _id: src._id, organisationId },
          { $set: { godownId: gId } }
        );
      }

      await LeadRoutingRuleModel.updateMany(
        {
          organisationId,
          sourceId: srcId,
          $or: [{ godownId: { $exists: false } }, { godownId: "" }],
        },
        { $set: { godownId: gId } }
      );
    }
  } catch (err) {
    console.warn("ensureGodownMigration warning:", err);
  }
}

/**
 * GET /api/lead-distribution/godowns?organisationId=...
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const auth = await getActiveMemberForSession(organisationId);
    if (auth.error || !auth.member) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await Promise.all([
      ensureGodownMigration(organisationId),
      LeadDistributionEngine.releaseExpiredCooldownLeads(organisationId),
      LeadDistributionEngine.releaseMissedFollowUps(organisationId),
    ]);

    const [godowns, sources] = await Promise.all([
      LeadGodownModel.find({ organisationId })
        .sort({ priority: 1, createdAt: 1 })
        .lean(),
      LeadSourceModel.find({ organisationId })
        .sort({ priority: 1, createdAt: 1 })
        .lean(),
    ]);

    const now = new Date();
    const leadAgg = await LeadModel.aggregate([
      {
        $match: {
          organisationId,
          status: { $in: ["new", "not_connected"] },
          distributionState: { $nin: ["held", "closed"] },
        },
      },
      {
        $group: {
          _id: {
            source: {
              $cond: [
                {
                  $and: [
                    { $ne: ["$sourceCode", null] },
                    { $ne: ["$sourceCode", ""] },
                  ],
                },
                "$sourceCode",
                "$source",
              ],
            },
            bucket: {
              $cond: [
                {
                  $or: [
                    { $eq: ["$assignedTo.name", "Unassigned"] },
                    { $eq: ["$assignedTo.name", ""] },
                    { $not: ["$assignedTo.name"] },
                  ],
                },
                {
                  $cond: [
                    {
                      $and: [
                        { $ne: ["$cooldownUntil", null] },
                        { $gt: ["$cooldownUntil", now] },
                      ],
                    },
                    "cooldown",
                    "waiting",
                  ],
                },
                "assigned",
              ],
            },
          },
          count: { $sum: 1 },
        },
      },
    ]);

    const countsByCode: Record<
      string,
      { waiting: number; cooldown: number; assigned: number }
    > = {};
    for (const row of leadAgg) {
      const code = String(row._id?.source || "other").toLowerCase();
      if (!countsByCode[code]) {
        countsByCode[code] = { waiting: 0, cooldown: 0, assigned: 0 };
      }
      if (row._id?.bucket === "waiting") countsByCode[code].waiting += row.count;
      else if (row._id?.bucket === "cooldown")
        countsByCode[code].cooldown += row.count;
      else countsByCode[code].assigned += row.count;
    }

    return NextResponse.json({
      godowns: godowns.map((g) => {
        const gId = g._id.toString();
        const orderList = Array.isArray(g.sourceOrder) ? g.sourceOrder : [];
        const orderIdx = new Map(orderList.map((sid, i) => [sid, i]));
        const connectedSources = sources
          .filter((s) => s.godownId === gId)
          .sort((a, b) => {
            const idxA = orderIdx.get(a._id.toString()) ?? Number.MAX_SAFE_INTEGER;
            const idxB = orderIdx.get(b._id.toString()) ?? Number.MAX_SAFE_INTEGER;
            if (idxA !== idxB) return idxA - idxB;
            return (a.priority || 1) - (b.priority || 1);
          });
        let waitingCount = 0;
        let cooldownCount = 0;
        let assignedCount = 0;
        for (const s of connectedSources) {
          const c = countsByCode[s.code];
          if (c) {
            waitingCount += c.waiting;
            cooldownCount += c.cooldown;
            assignedCount += c.assigned;
          }
        }
        return {
          id: gId,
          organisationId: g.organisationId,
          name: g.name,
          description: g.description || "",
          priority: g.priority || 1,
          notConnectedCooldownMinutes:
            typeof g.notConnectedCooldownMinutes === "number"
              ? g.notConnectedCooldownMinutes
              : 180,
          maxNotConnectedAttempts:
            typeof g.maxNotConnectedAttempts === "number"
              ? g.maxNotConnectedAttempts
              : 0,
          followUpRetentionMinutes:
            typeof g.followUpRetentionMinutes === "number"
              ? g.followUpRetentionMinutes
              : 0,
          isActive: Boolean(g.isActive),
          sourceIds: connectedSources.map((s) => s._id.toString()),
          sources: connectedSources.map((s) => ({
            id: s._id.toString(),
            name: s.name,
            code: s.code,
            isActive: Boolean(s.isActive),
          })),
          waitingCount,
          cooldownCount,
          assignedCount,
        };
      }),
    });
  } catch (err) {
    console.error("GET /api/lead-distribution/godowns error:", err);
    return NextResponse.json(
      { error: "Failed to load godowns" },
      { status: 500 }
    );
  }
}

async function findConflictingSourceInOtherGodown(
  organisationId: string,
  sourceIds: string[],
  excludeGodownId?: string
): Promise<string | null> {
  if (sourceIds.length === 0) return null;
  const alreadyAssigned = await LeadSourceModel.find({
    _id: { $in: sourceIds },
    organisationId,
    godownId: {
      $exists: true,
      $nin: excludeGodownId ? ["", null, excludeGodownId] : ["", null],
    },
  })
    .select("name godownId")
    .lean();

  if (alreadyAssigned.length === 0) return null;

  const conflictGodownIds = alreadyAssigned
    .map((s) => String(s.godownId || ""))
    .filter(Boolean);
  const conflictGodowns = await LeadGodownModel.find({
    _id: { $in: conflictGodownIds },
    organisationId,
  })
    .select("_id name")
    .lean();
  const gNameMap = new Map(
    conflictGodowns.map((g) => [g._id.toString(), String(g.name || "")])
  );
  const first = alreadyAssigned[0];
  const gName = gNameMap.get(String(first.godownId || "")) || "another godown";
  return `"${first.name}" is already connected to "${gName}". One lead source can only belong to one godown.`;
}

/**
 * POST /api/lead-distribution/godowns
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const name = String(body?.name || "").trim();
    if (!name) {
      return NextResponse.json(
        { error: "Godown name is required" },
        { status: 400 }
      );
    }

    const existing = await LeadGodownModel.findOne({
      organisationId,
      name,
    }).lean();
    if (existing) {
      return NextResponse.json(
        { error: `Godown "${name}" already exists` },
        { status: 409 }
      );
    }

    const sourceIds = Array.isArray(body?.sourceIds)
      ? body.sourceIds.map((id: unknown) => String(id).trim()).filter(Boolean)
      : [];

    const conflictError = await findConflictingSourceInOtherGodown(
      organisationId,
      sourceIds
    );
    if (conflictError) {
      return NextResponse.json({ error: conflictError }, { status: 409 });
    }

    const created = await LeadGodownModel.create({
      organisationId,
      name,
      description: String(body?.description || "").trim(),
      priority: Math.max(1, Number(body?.priority) || 1),
      notConnectedCooldownMinutes:
        body?.notConnectedCooldownMinutes !== undefined
          ? Math.max(0, Number(body.notConnectedCooldownMinutes) || 0)
          : 180,
      maxNotConnectedAttempts:
        body?.maxNotConnectedAttempts !== undefined
          ? Math.max(0, Number(body.maxNotConnectedAttempts) || 0)
          : 0,
      followUpRetentionMinutes:
        body?.followUpRetentionMinutes !== undefined
          ? Math.max(0, Number(body.followUpRetentionMinutes) || 0)
          : 0,
      sourceOrder: sourceIds,
      isActive: body?.isActive !== false,
      createdBy: auth.session?.email || "",
    });

    const gId = created._id.toString();

    if (sourceIds.length > 0) {
      await LeadSourceModel.updateMany(
        { _id: { $in: sourceIds }, organisationId },
        { $set: { godownId: gId } }
      );
    }

    return NextResponse.json({
      godown: {
        id: gId,
        organisationId: created.organisationId,
        name: created.name,
        description: created.description,
        priority: created.priority,
        notConnectedCooldownMinutes: created.notConnectedCooldownMinutes,
        maxNotConnectedAttempts: created.maxNotConnectedAttempts,
        followUpRetentionMinutes: created.followUpRetentionMinutes,
        isActive: created.isActive,
        sourceIds,
      },
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/godowns error:", err);
    return NextResponse.json(
      { error: "Failed to create godown" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/lead-distribution/godowns
 */
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const id = String(body?.id || "").trim();
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    if (!id) {
      return NextResponse.json(
        { error: "Godown id is required" },
        { status: 400 }
      );
    }

    const doc = await LeadGodownModel.findOne({ _id: id, organisationId });
    if (!doc) {
      return NextResponse.json({ error: "Godown not found" }, { status: 404 });
    }

    if (body?.name !== undefined && String(body.name).trim()) {
      const nextName = String(body.name).trim();
      if (nextName !== doc.name) {
        const dup = await LeadGodownModel.findOne({
          organisationId,
          name: nextName,
          _id: { $ne: id },
        }).lean();
        if (dup) {
          return NextResponse.json(
            { error: `Godown "${nextName}" already exists` },
            { status: 409 }
          );
        }
        doc.name = nextName;
      }
    }
    if (body?.description !== undefined) {
      doc.description = String(body.description).trim();
    }
    if (body?.priority !== undefined) {
      doc.priority = Math.max(1, Number(body.priority) || 1);
    }
    if (body?.notConnectedCooldownMinutes !== undefined) {
      doc.notConnectedCooldownMinutes = Math.max(
        0,
        Number(body.notConnectedCooldownMinutes) || 0
      );
    }
    if (body?.maxNotConnectedAttempts !== undefined) {
      doc.maxNotConnectedAttempts = Math.max(
        0,
        Number(body.maxNotConnectedAttempts) || 0
      );
    }
    if (body?.followUpRetentionMinutes !== undefined) {
      doc.followUpRetentionMinutes = Math.max(
        0,
        Number(body.followUpRetentionMinutes) || 0
      );
    }
    if (body?.isActive !== undefined) {
      doc.isActive = Boolean(body.isActive);
    }

    await doc.save();

    if (Array.isArray(body?.sourceIds)) {
      const nextSourceIds = body.sourceIds
        .map((sid: unknown) => String(sid).trim())
        .filter(Boolean);

      const conflictError = await findConflictingSourceInOtherGodown(
        organisationId,
        nextSourceIds,
        id
      );
      if (conflictError) {
        return NextResponse.json({ error: conflictError }, { status: 409 });
      }

      // Unlink sources previously in this godown that are no longer selected
      await LeadSourceModel.updateMany(
        {
          organisationId,
          godownId: id,
          ...(nextSourceIds.length > 0 ? { _id: { $nin: nextSourceIds } } : {}),
        },
        { $set: { godownId: "" } }
      );

      // Link newly selected sources to this godown
      if (nextSourceIds.length > 0) {
        await LeadSourceModel.updateMany(
          { _id: { $in: nextSourceIds }, organisationId },
          { $set: { godownId: id } }
        );
      }

      doc.sourceOrder = nextSourceIds;
      await doc.save();
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/lead-distribution/godowns error:", err);
    return NextResponse.json(
      { error: "Failed to update godown" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lead-distribution/godowns?id=...&organisationId=...
 */
export async function DELETE(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const id = searchParams.get("id")?.trim() || "";
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    if (!id) {
      return NextResponse.json(
        { error: "Godown id is required" },
        { status: 400 }
      );
    }

    await Promise.all([
      LeadGodownModel.deleteOne({ _id: id, organisationId }),
      LeadSourceModel.updateMany(
        { organisationId, godownId: id },
        { $set: { godownId: "" } }
      ),
      LeadRoutingRuleModel.deleteMany({ godownId: id, organisationId }),
    ]);

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/lead-distribution/godowns error:", err);
    return NextResponse.json(
      { error: "Failed to delete godown" },
      { status: 500 }
    );
  }
}
