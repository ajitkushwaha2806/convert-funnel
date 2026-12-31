import { NextRequest, NextResponse } from "next/server";
import { OrganisationService } from "@/services/organisation.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { getSessionFromCookies } from "@/lib/auth-session";

/**
 * GET /api/organisations/[id]
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const org = await OrganisationService.getOrganisationById(id);
    if (!org) {
      return NextResponse.json({ error: "Organisation not found" }, { status: 404 });
    }
    return NextResponse.json(org);
  } catch (error) {
    console.error("GET /api/organisations/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch organisation" }, { status: 500 });
  }
}

/**
 * PATCH /api/organisations/[id]
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const session = await getSessionFromCookies();
    if (
      body.autoTriggerPaymentLinkOnDiscussion !== undefined ||
      body.followUpMissedAction !== undefined ||
      body.followUpGraceMinutes !== undefined
    ) {
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      const caller = await OrganisationService.getUserPermissions(
        id,
        session.userId,
        session.email
      );
      if (!caller.permissions.includes(PERMISSIONS.ORG_SETTINGS)) {
        return NextResponse.json(
          { error: "Forbidden: Organisation settings permission required" },
          { status: 403 }
        );
      }
    }
    const updated = await OrganisationService.updateOrganisation(id, {
      name: body.name,
      logo: body.logo,
      autoTriggerPaymentLinkOnDiscussion: body.autoTriggerPaymentLinkOnDiscussion,
      followUpMissedAction: body.followUpMissedAction,
      followUpGraceMinutes: body.followUpGraceMinutes,
    });
    if (!updated) {
      return NextResponse.json({ error: "Organisation not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (error) {
    console.error("PATCH /api/organisations/[id] error:", error);
    return NextResponse.json({ error: "Failed to update organisation" }, { status: 500 });
  }
}

/**
 * DELETE /api/organisations/[id]
 */
export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const result = await OrganisationService.deleteOrganisation(id);
    if (!result.deleted) {
      return NextResponse.json(
        { error: result.error || "Failed to delete organisation" },
        { status: 400 }
      );
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/organisations/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete organisation" }, { status: 500 });
  }
}
