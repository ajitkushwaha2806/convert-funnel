import { NextRequest, NextResponse } from "next/server";
import { LeadService } from "@/services/lead.service";
import { OrganisationService } from "@/services/organisation.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { LeadModel } from "@/models/Lead.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { getSessionFromCookies } from "@/lib/auth-session";
import { AssignmentFilter, CreateLeadInput, LeadSource, LeadStatus, ServiceType, SortOrder } from "@/components/pages/leads/leads.types";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

async function resolveActor(
  session: { userId?: string; email?: string; name?: string } | null,
  organisationId?: string
): Promise<{ id?: string; name?: string; email?: string } | undefined> {
  if (!session) return undefined;
  const emailLower = session.email?.toLowerCase();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const orConds: any[] = [];
  if (session.userId) orConds.push({ userId: session.userId });
  if (emailLower) orConds.push({ email: emailLower });

  if (orConds.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const query: any = { $or: orConds };
    if (organisationId) query.organisationId = organisationId;
    const member = await OrganizationMemberModel.findOne(query)
      .select("_id name email")
      .lean();
    if (member) {
      return {
        id: member._id.toString(),
        name: member.name || session.name || session.email,
        email: member.email || session.email,
      };
    }
  }

  return {
    id: session.userId,
    name: session.name || session.email,
    email: session.email,
  };
}

/**
 * GET /api/leads
 * Server-side filtered, searched, sorted & paginated lead collection
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const isExport = searchParams.get("export") === "true";
    const maxLimit = isExport ? 10000 : 100;
    const pageSize = Math.min(maxLimit, Math.max(1, parseInt(searchParams.get("pageSize") || "10", 10)));
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = (searchParams.get("sortOrder") || "desc") as SortOrder;
    const status = (searchParams.get("status") || "all") as LeadStatus | "all";
    const service = (searchParams.get("service") || "all") as ServiceType | "all";
    const source = (searchParams.get("source") || "all") as LeadSource | "all";
    const assignment = (searchParams.get("assignment") || "all") as AssignmentFilter;
    const assignedUser = searchParams.get("assignedUser") || "all";
    const selectedDate = searchParams.get("selectedDate") || "today";
    const onlyDuplicates = searchParams.get("duplicates") === "true";
    const godownId = searchParams.get("godownId") || "all";
    const organisationId = searchParams.get("organisationId")?.trim() || undefined;

    // Fail-closed security: never return leads without an authenticated session,
    // a valid organisationId, and verified membership/permission scoping.
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in" },
        { status: 401, headers: corsHeaders }
      );
    }
    if (!organisationId) {
      return NextResponse.json(
        { error: "organisationId is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const { roleKey, permissions } = await OrganisationService.getUserPermissions(
      organisationId,
      session.userId,
      session.email
    );
    if (!roleKey) {
      return NextResponse.json(
        { error: "Forbidden: Not a member of this organisation" },
        { status: 403, headers: corsHeaders }
      );
    }

    let assignedToFilter: { id?: string; email?: string } | undefined;
    let isMember = false;
    if (!permissions.includes(PERMISSIONS.LEADS_VIEW_ALL)) {
      isMember = true;
      const member = await OrganizationMemberModel.findOne({
        organisationId,
        status: "Active",
        $or: [
          { userId: session.userId },
          { email: session.email.toLowerCase() },
        ],
      })
        .select("_id")
        .lean();
      if (!member) {
        return NextResponse.json(
          { error: "Forbidden: Active member record not found" },
          { status: 403, headers: corsHeaders }
        );
      }
      assignedToFilter = {
        id: member._id.toString(),
        email: session.email,
      };
    }

    const result = await LeadService.getLeads({
      organisationId,
      page,
      pageSize,
      search,
      sortBy,
      sortOrder,
      status,
      service,
      source,
      assignment,
      assignedUser,
      selectedDate,
      onlyDuplicates,
      godownId: isMember ? "all" : godownId,
      assignedTo: assignedToFilter,
    });

    if (isMember) {
      if (Array.isArray(result.leads)) {
        result.leads = result.leads.map((l) => ({
          ...l,
          history: [],
          godownId: undefined,
          godownName: undefined,
        }));
      }
      if (result.summary) {
        result.summary.godowns = undefined;
      }
    }

    return NextResponse.json(result, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("GET /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Internal server error fetching leads";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * POST /api/leads
 * Add a new restaurant lead with initial transaction history
 */
export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as CreateLeadInput & {
      account?: string;
      mobile?: string;
      phoneNumber?: string;
      fullName?: string;
      contactName?: string;
      company?: string;
    };

    const name = (
      body.name ||
      body.fullName ||
      body.contactName ||
      body.restaurantName ||
      body.company ||
      "WhatsApp Contact"
    ).trim();
    const restaurantName = (
      body.restaurantName ||
      body.company ||
      body.name ||
      body.fullName ||
      "Restaurant"
    ).trim();
    const phone = (body.phone || body.mobile || body.phoneNumber || "").trim();
    const city = (body.city || "Unspecified").trim();
    const sourceAccount = (body.sourceAccount || body.account || "").trim();

    if (!phone) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const rawOrgId = body.organisationId ? String(body.organisationId).trim() : undefined;
    const organisationId =
      rawOrgId === "6b257f8ec2ac1311c2a819e6"
        ? "6b2fb2497f52fc26d792effa"
        : rawOrgId;

    const session = await getSessionFromCookies();
    const actor = await resolveActor(session, organisationId);

    let autoAssignedTo = body.assignedTo;
    let isAdminCreator = false;
    if (organisationId && session) {
      const { roleKey, permissions } =
        await OrganisationService.getUserPermissions(
          organisationId,
          session.userId,
          session.email
        );
      if (roleKey && !permissions.includes(PERMISSIONS.LEADS_ASSIGN)) {
        if (!autoAssignedTo) {
          const member = await OrganizationMemberModel.findOne({
            organisationId,
            status: "Active",
            $or: [
              { userId: session.userId },
              { email: session.email.toLowerCase() },
            ],
          })
            .select("_id name email")
            .lean();
          const memberName = member?.name || session.name || session.email.split("@")[0];
          autoAssignedTo = {
            id: member?._id?.toString() || session.userId,
            name: memberName,
            email: session.email,
            initials: memberName
              .split(" ")
              .map((p: string) => p[0])
              .join("")
              .toUpperCase()
              .slice(0, 2) || "M",
          };
        }
      } else {
        isAdminCreator = true;
      }
    }

    const payload: CreateLeadInput = {
      ...body,
      organisationId,
      name,
      restaurantName,
      phone,
      city,
      source: body.source || "whatsapp",
      sourceId: body.sourceId || undefined,
      sourceCode: body.sourceCode || undefined,
      sourceAccount,
      services: Array.isArray(body.services) ? body.services : [],
      status: body.status || "new",
      assignedTo: autoAssignedTo,
      skipAutoDistribution: isAdminCreator,
    };

    const created = await LeadService.createLead(payload, actor);

    return NextResponse.json(created, { status: 201, headers: corsHeaders });
  } catch (error: unknown) {
    console.error("POST /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Failed to create lead";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * PATCH /api/leads
 * Update lead and log state change / financial transaction into history
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, updates } = body;

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400, headers: corsHeaders });
    }

    const session = await getSessionFromCookies();
    const effectiveUpdates = updates || body;
    let targetOrgId: string | undefined =
      effectiveUpdates?.organisationId || body.organisationId;
    if (!targetOrgId) {
      const existingLead = await LeadModel.findById(id)
        .select("organisationId")
        .lean();
      targetOrgId = existingLead?.organisationId;
    }

    if (session && targetOrgId) {
      const { permissions } = await OrganisationService.getUserPermissions(
        targetOrgId,
        session.userId,
        session.email
      );
      const isAssignOnly =
        effectiveUpdates?.assignedTo !== undefined &&
        Object.keys(effectiveUpdates).every(
          (k) => k === "assignedTo" || k === "organisationId"
        );
      if (isAssignOnly) {
        if (!permissions.includes(PERMISSIONS.LEADS_ASSIGN)) {
          return NextResponse.json(
            { error: "Forbidden: Lead assignment permission required" },
            { status: 403, headers: corsHeaders }
          );
        }
      } else if (!permissions.includes(PERMISSIONS.LEADS_EDIT)) {
        return NextResponse.json(
          { error: "Forbidden: Lead edit permission required" },
          { status: 403, headers: corsHeaders }
        );
      }
    }

    const actor = await resolveActor(session, targetOrgId);
    const updated = await LeadService.updateLead(id, effectiveUpdates, actor);

    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json(updated, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("PATCH /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Failed to update lead";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * DELETE /api/leads?id=...
 * Delete a lead by ID
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400, headers: corsHeaders });
    }

    const session = await getSessionFromCookies();
    if (session) {
      const existingLead = await LeadModel.findById(id)
        .select("organisationId")
        .lean();
      if (existingLead?.organisationId) {
        const { permissions } = await OrganisationService.getUserPermissions(
          existingLead.organisationId,
          session.userId,
          session.email
        );
        if (!permissions.includes(PERMISSIONS.LEADS_DELETE)) {
          return NextResponse.json(
            { error: "Forbidden: Lead delete permission required" },
            { status: 403, headers: corsHeaders }
          );
        }
      }
    }

    const deleted = await LeadService.deleteLead(id);

    if (!deleted) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json({ success: true, message: "Lead deleted successfully" }, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("DELETE /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Failed to delete lead";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
