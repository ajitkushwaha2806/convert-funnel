import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { LeadTeamModel } from "@/models/LeadTeam.model";
import { LeadRoutingRuleModel } from "@/models/LeadRoutingRule.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";

/**
 * GET /api/lead-distribution/teams?organisationId=...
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

    const teams = await LeadTeamModel.find({ organisationId })
      .sort({ priority: 1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      teams: teams.map((t) => ({
        id: t._id.toString(),
        organisationId: t.organisationId,
        name: t.name,
        description: t.description || "",
        teamLeaderId: t.teamLeaderId || "",
        memberIds: Array.isArray(t.memberIds) ? t.memberIds : [],
        maxActiveLeads: t.maxActiveLeads || 20,
        allocationMode: t.allocationMode || "round_robin",
        priority: t.priority || 1,
        godownOrder: Array.isArray(t.godownOrder) ? t.godownOrder : [],
        isActive: Boolean(t.isActive),
      })),
    });
  } catch (err) {
    console.error("GET /api/lead-distribution/teams error:", err);
    return NextResponse.json({ error: "Failed to load teams" }, { status: 500 });
  }
}

/**
 * POST /api/lead-distribution/teams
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
      return NextResponse.json({ error: "Team name is required" }, { status: 400 });
    }

    const existing = await LeadTeamModel.findOne({ organisationId, name }).lean();
    if (existing) {
      return NextResponse.json(
        { error: `Team "${name}" already exists` },
        { status: 409 }
      );
    }

    // Validate memberIds belong to this organisation
    const requestedMembers: string[] = Array.isArray(body?.memberIds)
      ? body.memberIds.map(String)
      : [];
    const validMembers = requestedMembers.length
      ? await OrganizationMemberModel.find({
          _id: { $in: requestedMembers },
          organisationId,
          status: "Active",
        })
          .select("_id")
          .lean()
      : [];

    const created = await LeadTeamModel.create({
      organisationId,
      name,
      description: String(body?.description || "").trim(),
      teamLeaderId: String(body?.teamLeaderId || "").trim(),
      memberIds: validMembers.map((m) => m._id.toString()),
      maxActiveLeads: Math.max(1, Number(body?.maxActiveLeads) || 20),
      allocationMode:
        body?.allocationMode === "weighted" ? "weighted" : "round_robin",
      priority: Math.max(1, Number(body?.priority) || 1),
      godownOrder: Array.isArray(body?.godownOrder)
        ? body.godownOrder.map(String).filter(Boolean)
        : [],
      isActive: body?.isActive !== false,
    });

    return NextResponse.json({
      team: {
        id: created._id.toString(),
        organisationId: created.organisationId,
        name: created.name,
        description: created.description,
        teamLeaderId: created.teamLeaderId,
        memberIds: created.memberIds,
        maxActiveLeads: created.maxActiveLeads,
        allocationMode: created.allocationMode,
        priority: created.priority,
        godownOrder: created.godownOrder || [],
        isActive: created.isActive,
      },
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/teams error:", err);
    return NextResponse.json({ error: "Failed to create team" }, { status: 500 });
  }
}

/**
 * PATCH /api/lead-distribution/teams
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
      return NextResponse.json({ error: "Team id is required" }, { status: 400 });
    }

    const doc = await LeadTeamModel.findOne({ _id: id, organisationId });
    if (!doc) {
      return NextResponse.json({ error: "Team not found" }, { status: 404 });
    }

    if (body?.name !== undefined && String(body.name).trim()) {
      doc.name = String(body.name).trim();
    }
    if (body?.description !== undefined) {
      doc.description = String(body.description).trim();
    }
    if (body?.teamLeaderId !== undefined) {
      doc.teamLeaderId = String(body.teamLeaderId).trim();
    }
    if (Array.isArray(body?.memberIds)) {
      const validMembers = await OrganizationMemberModel.find({
        _id: { $in: body.memberIds.map(String) },
        organisationId,
        status: "Active",
      })
        .select("_id")
        .lean();
      doc.memberIds = validMembers.map((m) => m._id.toString());
    }
    if (body?.maxActiveLeads !== undefined) {
      doc.maxActiveLeads = Math.max(1, Number(body.maxActiveLeads) || 20);
    }
    if (body?.allocationMode !== undefined) {
      doc.allocationMode =
        body.allocationMode === "weighted" ? "weighted" : "round_robin";
    }
    if (body?.priority !== undefined) {
      doc.priority = Math.max(1, Number(body.priority) || 1);
    }
    if (Array.isArray(body?.godownOrder)) {
      doc.godownOrder = body.godownOrder.map(String).filter(Boolean);
    }
    if (body?.isActive !== undefined) {
      doc.isActive = Boolean(body.isActive);
    }

    await doc.save();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/lead-distribution/teams error:", err);
    return NextResponse.json({ error: "Failed to update team" }, { status: 500 });
  }
}

/**
 * DELETE /api/lead-distribution/teams?id=...&organisationId=...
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
      return NextResponse.json({ error: "Team id is required" }, { status: 400 });
    }

    await Promise.all([
      LeadTeamModel.deleteOne({ _id: id, organisationId }),
      LeadRoutingRuleModel.deleteMany({ teamId: id, organisationId }),
    ]);

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/lead-distribution/teams error:", err);
    return NextResponse.json({ error: "Failed to delete team" }, { status: 500 });
  }
}
