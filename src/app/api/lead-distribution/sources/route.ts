import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadSourceModel } from "@/models/LeadSource.model";
import { LeadRoutingRuleModel } from "@/models/LeadRoutingRule.model";
import { LeadModel } from "@/models/Lead.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";

function toSourceCode(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

/**
 * GET /api/lead-distribution/sources?organisationId=...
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
      LeadDistributionEngine.releaseExpiredCooldownLeads(organisationId),
      LeadDistributionEngine.releaseMissedFollowUps(organisationId),
    ]);

    const sources = await LeadSourceModel.find({ organisationId })
      .sort({ priority: 1, createdAt: 1 })
      .lean();

    // Aggregate ready-in-godown, cooldown-hold, and assigned counts per source code
    const now = new Date();
    const leadAgg = await LeadModel.aggregate([
      {
        $match: {
          organisationId,
          status: { $in: ["new", "not_connected"] },
          distributionState: { $ne: "held" },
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
      sources: sources.map((s) => ({
        id: s._id.toString(),
        organisationId: s.organisationId,
        name: s.name,
        code: s.code,
        description: s.description || "",
        isActive: Boolean(s.isActive),
        priority: s.priority || 1,
        notConnectedCooldownMinutes:
          typeof s.notConnectedCooldownMinutes === "number"
            ? s.notConnectedCooldownMinutes
            : 180,
        waitingCount: countsByCode[s.code]?.waiting || 0,
        cooldownCount: countsByCode[s.code]?.cooldown || 0,
        assignedCount: countsByCode[s.code]?.assigned || 0,
      })),
    });
  } catch (err) {
    console.error("GET /api/lead-distribution/sources error:", err);
    return NextResponse.json({ error: "Failed to load sources" }, { status: 500 });
  }
}

/**
 * POST /api/lead-distribution/sources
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
    const code = toSourceCode(String(body?.code || name));
    if (!name || !code) {
      return NextResponse.json({ error: "Source name is required" }, { status: 400 });
    }

    const existing = await LeadSourceModel.findOne({ organisationId, code }).lean();
    if (existing) {
      return NextResponse.json(
        { error: `Source with code "${code}" already exists` },
        { status: 409 }
      );
    }

    const created = await LeadSourceModel.create({
      organisationId,
      name,
      code,
      description: String(body?.description || "").trim(),
      priority: Math.max(1, Number(body?.priority) || 1),
      notConnectedCooldownMinutes:
        body?.notConnectedCooldownMinutes !== undefined
          ? Math.max(0, Number(body.notConnectedCooldownMinutes) || 0)
          : 180,
      isActive: body?.isActive !== false,
      createdBy: auth.session?.email || "",
    });

    return NextResponse.json({
      source: {
        id: created._id.toString(),
        organisationId: created.organisationId,
        name: created.name,
        code: created.code,
        description: created.description,
        isActive: created.isActive,
        priority: created.priority,
        notConnectedCooldownMinutes: created.notConnectedCooldownMinutes,
        waitingCount: 0,
        cooldownCount: 0,
        assignedCount: 0,
      },
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/sources error:", err);
    return NextResponse.json({ error: "Failed to create source" }, { status: 500 });
  }
}

/**
 * PATCH /api/lead-distribution/sources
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
      return NextResponse.json({ error: "Source id is required" }, { status: 400 });
    }

    const doc = await LeadSourceModel.findOne({ _id: id, organisationId });
    if (!doc) {
      return NextResponse.json({ error: "Source not found" }, { status: 404 });
    }

    if (body?.name !== undefined && String(body.name).trim()) {
      doc.name = String(body.name).trim();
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
    if (body?.isActive !== undefined) {
      doc.isActive = Boolean(body.isActive);
    }

    await doc.save();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/lead-distribution/sources error:", err);
    return NextResponse.json({ error: "Failed to update source" }, { status: 500 });
  }
}

/**
 * DELETE /api/lead-distribution/sources?id=...&organisationId=...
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
      return NextResponse.json({ error: "Source id is required" }, { status: 400 });
    }

    await Promise.all([
      LeadSourceModel.deleteOne({ _id: id, organisationId }),
      LeadRoutingRuleModel.deleteMany({ sourceId: id, organisationId }),
    ]);

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/lead-distribution/sources error:", err);
    return NextResponse.json({ error: "Failed to delete source" }, { status: 500 });
  }
}
