import { NextRequest, NextResponse } from "next/server";
import { RbacService } from "@/services/rbac.service";
import { getSessionFromCookies } from "@/lib/auth-session";
import { PERMISSION_GROUPS, PERMISSIONS } from "@/constants/rbac.constants";
import { OrganisationService } from "@/services/organisation.service";

export async function GET(request: NextRequest) {
  try {
    const organisationId = request.nextUrl.searchParams.get("organisationId");
    if (!organisationId) {
      return NextResponse.json(
        { error: "organisationId is required" },
        { status: 400 }
      );
    }

    const session = await getSessionFromCookies();
    if (session) {
      const { roleKey } = await OrganisationService.getUserPermissions(
        organisationId,
        session.userId,
        session.email
      );
      if (!roleKey) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const roles = await RbacService.listRoles(organisationId);
    return NextResponse.json({
      roles,
      permissionGroups: PERMISSION_GROUPS,
    });
  } catch (error) {
    console.error("GET /api/roles error:", error);
    return NextResponse.json(
      { error: "Failed to fetch roles" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { organisationId, name, key, description, permissions } = body;

    if (!organisationId) {
      return NextResponse.json(
        { error: "organisationId is required" },
        { status: 400 }
      );
    }

    const session = await getSessionFromCookies();
    if (session) {
      const caller = await OrganisationService.getUserPermissions(
        organisationId,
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

    const created = await RbacService.createRole(organisationId, {
      name,
      key,
      description,
      permissions,
    });

    return NextResponse.json({ role: created }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create role";
    const status = message.includes("already exists") || message.includes("required") ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
