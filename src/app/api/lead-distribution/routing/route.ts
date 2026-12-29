import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { LeadRoutingRuleModel } from "@/models/LeadRoutingRule.model";
import { LeadGodownModel } from "@/models/LeadGodown.model";
import { LeadTeamModel } from "@/models/LeadTeam.model";
import { ensureGodownMigration } from "@/app/api/lead-distribution/godowns/route";

/**
 * GET /api/lead-distribution/routing?organisationId=...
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

    await ensureGodownMigration(organisationId);

    const rules = await LeadRoutingRuleModel.find({ organisationId })
      .sort({ godownId: 1, priority: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      rules: rules.map((r) => ({
        id: r._id.toString(),
        organisationId: r.organisationId,
        godownId: r.godownId || "",
        sourceId: r.sourceId || "",
        teamId: r.teamId,
        mode: r.mode || "priority",
        priority: r.priority || 1,
        weight: r.weight || 100,
        isActive: Boolean(r.isActive),
      })),
    });
  } catch (err) {
    console.error("GET /api/lead-distribution/routing error:", err);
    return NextResponse.json(
      { error: "Failed to load routing rules" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lead-distribution/routing
 * Connects a Godown to a Team.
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

    await ensureGodownMigration(organisationId);

    const godownId = String(body?.godownId || "").trim();
    const teamId = String(body?.teamId || "").trim();
    if (!godownId || !teamId) {
      return NextResponse.json(
        { error: "godownId and teamId are required" },
        { status: 400 }
      );
    }

    // Tenant isolation check: both godown and team must belong to this organisation
    const [godown, team] = await Promise.all([
      LeadGodownModel.findOne({ _id: godownId, organisationId })
        .select("_id")
        .lean(),
      LeadTeamModel.findOne({ _id: teamId, organisationId })
        .select("_id")
        .lean(),
    ]);
    if (!godown || !team) {
      return NextResponse.json(
        { error: "Godown or team not found in this organisation" },
        { status: 404 }
      );
    }

    const existing = await LeadRoutingRuleModel.findOne({
      organisationId,
      godownId,
      teamId,
    }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "This godown is already routed to the selected team" },
        { status: 409 }
      );
    }

    const mode = ["primary", "priority", "weighted"].includes(body?.mode)
      ? body.mode
      : "priority";

    if (mode === "primary") {
      const existingPrimary = await LeadRoutingRuleModel.findOne({
        organisationId,
        godownId,
        mode: "primary",
        teamId: { $ne: teamId },
      }).lean();
      if (existingPrimary) {
        return NextResponse.json(
          {
            error:
              "This godown already has a Primary team. Only one Primary team is allowed per godown (add other teams as Priority P2+ fallback).",
          },
          { status: 409 }
        );
      }
    }

    const parsedPriority =
      mode === "primary" ? 1 : Math.max(1, Number(body?.priority) || 1);
    const parsedWeight =
      mode === "primary"
        ? 100
        : Math.min(100, Math.max(1, Number(body?.weight) || 100));

    if (mode === "weighted") {
      const otherWeightedRules = await LeadRoutingRuleModel.find({
        organisationId,
        godownId,
        mode: "weighted",
        teamId: { $ne: teamId },
      })
        .select("weight")
        .lean();
      const usedWeight = otherWeightedRules.reduce(
        (sum, r) => sum + (Number(r.weight) || 0),
        0
      );
      if (usedWeight + parsedWeight > 100) {
        const remaining = Math.max(0, 100 - usedWeight);
        return NextResponse.json(
          {
            error: `Total weight for this godown cannot exceed 100% (${usedWeight}% already allocated, ${remaining}% remaining).`,
          },
          { status: 409 }
        );
      }
    }

    const created = await LeadRoutingRuleModel.create({
      organisationId,
      godownId,
      teamId,
      mode,
      priority: parsedPriority,
      weight: parsedWeight,
      isActive: body?.isActive !== false,
    });

    return NextResponse.json({
      rule: {
        id: created._id.toString(),
        organisationId: created.organisationId,
        godownId: created.godownId,
        teamId: created.teamId,
        mode: created.mode,
        priority: created.priority,
        weight: created.weight,
        isActive: created.isActive,
      },
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/routing error:", err);
    return NextResponse.json(
      { error: "Failed to create routing rule" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/lead-distribution/routing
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
      return NextResponse.json({ error: "Rule id is required" }, { status: 400 });
    }

    const doc = await LeadRoutingRuleModel.findOne({ _id: id, organisationId });
    if (!doc) {
      return NextResponse.json({ error: "Rule not found" }, { status: 404 });
    }

    const nextTeamId = body?.teamId ? String(body.teamId).trim() : doc.teamId;
    if (nextTeamId !== doc.teamId) {
      const teamExists = await LeadTeamModel.findOne({
        _id: nextTeamId,
        organisationId,
      })
        .select("_id")
        .lean();
      if (!teamExists) {
        return NextResponse.json(
          { error: "Target team not found in this organisation" },
          { status: 404 }
        );
      }
      const dupRule = await LeadRoutingRuleModel.findOne({
        organisationId,
        godownId: doc.godownId,
        teamId: nextTeamId,
        _id: { $ne: id },
      }).lean();
      if (dupRule) {
        return NextResponse.json(
          { error: "This godown is already routed to the selected team" },
          { status: 409 }
        );
      }
    }

    const nextMode = ["primary", "priority", "weighted"].includes(body?.mode)
      ? body.mode
      : doc.mode;
    const nextWeight =
      nextMode === "primary"
        ? 100
        : body?.weight !== undefined
        ? Math.min(100, Math.max(1, Number(body.weight) || 100))
        : doc.weight;

    if (nextMode === "primary") {
      const existingPrimary = await LeadRoutingRuleModel.findOne({
        organisationId,
        godownId: doc.godownId,
        mode: "primary",
        _id: { $ne: id },
      }).lean();
      if (existingPrimary) {
        return NextResponse.json(
          {
            error:
              "This godown already has a Primary team. Only one Primary team is allowed per godown.",
          },
          { status: 409 }
        );
      }
    }

    if (nextMode === "weighted") {
      const otherWeightedRules = await LeadRoutingRuleModel.find({
        organisationId,
        godownId: doc.godownId,
        mode: "weighted",
        _id: { $ne: id },
      })
        .select("weight")
        .lean();
      const usedWeight = otherWeightedRules.reduce(
        (sum, r) => sum + (Number(r.weight) || 0),
        0
      );
      if (usedWeight + nextWeight > 100) {
        const remaining = Math.max(0, 100 - usedWeight);
        return NextResponse.json(
          {
            error: `Total weight for this godown cannot exceed 100% (${usedWeight}% already allocated, ${remaining}% remaining).`,
          },
          { status: 409 }
        );
      }
    }

    doc.teamId = nextTeamId;
    doc.mode = nextMode;
    if (nextMode === "primary") {
      doc.priority = 1;
      doc.weight = 100;
    } else {
      if (body?.priority !== undefined) {
        doc.priority = Math.max(1, Number(body.priority) || 1);
      }
      if (body?.weight !== undefined) {
        doc.weight = nextWeight;
      }
    }
    if (body?.isActive !== undefined) {
      doc.isActive = Boolean(body.isActive);
    }

    await doc.save();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/lead-distribution/routing error:", err);
    return NextResponse.json(
      { error: "Failed to update routing rule" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/lead-distribution/routing?id=...&organisationId=...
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
      return NextResponse.json({ error: "Rule id is required" }, { status: 400 });
    }

    await LeadRoutingRuleModel.deleteOne({ _id: id, organisationId });
    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/lead-distribution/routing error:", err);
    return NextResponse.json(
      { error: "Failed to delete routing rule" },
      { status: 500 }
    );
  }
}
