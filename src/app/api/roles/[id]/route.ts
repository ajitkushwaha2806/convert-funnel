import { NextRequest, NextResponse } from "next/server";
import { RoleModel } from "@/models/Role.model";
import { RbacService } from "@/services/rbac.service";
import { getSessionFromCookies } from "@/lib/auth-session";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { OrganisationService } from "@/services/organisation.service";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json();
    const { name, description, permissions } = body;

    const existing = await RoleModel.findById(id).select("organisationId").lean();
    if (!existing) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    const session = await getSessionFromCookies();
    if (session) {
      const caller = await OrganisationService.getUserPermissions(
        existing.organisationId,
        session.userId,
        session.email
      );
      if (!caller.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
        return NextResponse.json(
          { error: "Forbidden: Roles management permission required" },
          { status: 403 }
        );
      }
    }

    const updated = await RbacService.updateRole(id, {
      name,
      description,
      permissions,
    });
    if (!updated) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    return NextResponse.json({ role: updated });
  } catch (error) {
    console.error("PATCH /api/roles/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to update role" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const existing = await RoleModel.findById(id).select("organisationId").lean();
    if (!existing) {
      return NextResponse.json({ error: "Role not found" }, { status: 404 });
    }

    const session = await getSessionFromCookies();
    if (session) {
      const caller = await OrganisationService.getUserPermissions(
        existing.organisationId,
        session.userId,
        session.email
      );
      if (!caller.permissions.includes(PERMISSIONS.ROLES_MANAGE)) {
        return NextResponse.json(
          { error: "Forbidden: Roles management permission required" },
          { status: 403 }
        );
      }
    }

    const result = await RbacService.deleteRole(id);
    if (!result.deleted) {
      return NextResponse.json(
        { error: result.error || "Failed to delete role" },
        { status: 400 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/roles/[id] error:", error);
    return NextResponse.json(
      { error: "Failed to delete role" },
      { status: 500 }
    );
  }
}
