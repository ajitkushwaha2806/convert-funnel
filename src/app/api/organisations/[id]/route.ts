import { NextRequest, NextResponse } from "next/server";
import { OrganisationService } from "@/services/organisation.service";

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
    const updated = await OrganisationService.updateOrganisation(id, {
      name: body.name,
      logo: body.logo,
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
