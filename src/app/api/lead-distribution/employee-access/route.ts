import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { EmployeeDistributionConfigModel } from "@/models/EmployeeDistributionConfig.model";
import { LeadSourceModel } from "@/models/LeadSource.model";
import { LeadTeamModel } from "@/models/LeadTeam.model";

/**
 * GET /api/lead-distribution/employee-access?organisationId=...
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

    const [members, configs, teams] = await Promise.all([
      OrganizationMemberModel.find({ organisationId, status: "Active" })
        .sort({ name: 1 })
        .lean(),
      EmployeeDistributionConfigModel.find({ organisationId }).lean(),
      LeadTeamModel.find({ organisationId }).select("_id name memberIds").lean(),
    ]);

    const configByMember = new Map(configs.map((c) => [c.memberId, c]));

    const employees = members.map((m) => {
      const mId = m._id.toString();
      const cfg = configByMember.get(mId);
      const memberTeams = teams
        .filter((t) => Array.isArray(t.memberIds) && t.memberIds.includes(mId))
        .map((t) => ({ id: t._id.toString(), name: t.name }));

      return {
        memberId: mId,
        name: m.name,
        email: m.email,
        role: m.role,
        avatar: m.avatar || "",
        teams: memberTeams,
        allowedSourceIds: cfg?.allowedSourceIds || [],
        maxActiveLeads: cfg?.maxActiveLeads || 1,
        autoDistributionEnabled:
          cfg?.autoDistributionEnabled !== undefined
            ? Boolean(cfg.autoDistributionEnabled)
            : true,
        availabilityStatus: cfg?.availabilityStatus || "OFFLINE",
      };
    });

    return NextResponse.json({ employees });
  } catch (err) {
    console.error("GET /api/lead-distribution/employee-access error:", err);
    return NextResponse.json(
      { error: "Failed to load employee distribution access" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/lead-distribution/employee-access
 * Updates an employee's allowedSourceIds, maxActiveLeads, and autoDistributionEnabled.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const memberId = String(body?.memberId || "").trim();
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    if (!memberId) {
      return NextResponse.json(
        { error: "memberId is required" },
        { status: 400 }
      );
    }

    const member = await OrganizationMemberModel.findOne({
      _id: memberId,
      organisationId,
      status: "Active",
    })
      .select("_id")
      .lean();
    if (!member) {
      return NextResponse.json(
        { error: "Active member not found in this organisation" },
        { status: 404 }
      );
    }

    const updateFields: Record<string, unknown> = {};

    if (Array.isArray(body?.allowedSourceIds)) {
      const validSources = body.allowedSourceIds.length
        ? await LeadSourceModel.find({
            _id: { $in: body.allowedSourceIds.map(String) },
            organisationId,
          })
            .select("_id")
            .lean()
        : [];
      updateFields.allowedSourceIds = validSources.map((s) =>
        s._id.toString()
      );
    }

    if (body?.maxActiveLeads !== undefined) {
      updateFields.maxActiveLeads = Math.min(
        50,
        Math.max(1, Number(body.maxActiveLeads) || 1)
      );
    }

    if (body?.autoDistributionEnabled !== undefined) {
      updateFields.autoDistributionEnabled = Boolean(
        body.autoDistributionEnabled
      );
    }

    const saved = await EmployeeDistributionConfigModel.findOneAndUpdate(
      { organisationId, memberId },
      {
        $set: updateFields,
        $setOnInsert: {
          organisationId,
          memberId,
          availabilityStatus: "OFFLINE",
        },
      },
      { upsert: true, new: true }
    ).lean();

    return NextResponse.json({
      config: {
        memberId: saved.memberId,
        allowedSourceIds: saved.allowedSourceIds || [],
        maxActiveLeads: saved.maxActiveLeads || 1,
        autoDistributionEnabled: Boolean(saved.autoDistributionEnabled),
        availabilityStatus: saved.availabilityStatus || "OFFLINE",
      },
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/employee-access error:", err);
    return NextResponse.json(
      { error: "Failed to save employee access" },
      { status: 500 }
    );
  }
}
