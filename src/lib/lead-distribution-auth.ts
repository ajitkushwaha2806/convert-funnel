import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { PERMISSIONS, type PermissionKey } from "@/constants/rbac.constants";

export async function requireOrgPermission(
  organisationId: string,
  permission: PermissionKey
) {
  if (!organisationId) {
    return {
      error: "organisationId is required",
      status: 400 as const,
      session: null,
    };
  }
  const session = await getSessionFromCookies();
  if (!session) {
    return { error: "Unauthorized", status: 401 as const, session: null };
  }
  const { permissions } = await OrganisationService.getUserPermissions(
    organisationId,
    session.userId,
    session.email
  );
  if (!permissions.includes(permission)) {
    return {
      error: "Forbidden: Insufficient permissions",
      status: 403 as const,
      session: null,
    };
  }
  return { error: null, status: 200 as const, session };
}

export async function requireDistributionAdmin(organisationId: string) {
  return requireOrgPermission(organisationId, PERMISSIONS.DISTRIBUTION_MANAGE);
}
