import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";

export async function requireDistributionAdmin(organisationId: string) {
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
  const role = await OrganisationService.getUserRoleInOrganisation(
    organisationId,
    session.userId,
    session.email
  );
  if (role === "Member") {
    return {
      error: "Forbidden: Admin access required",
      status: 403 as const,
      session: null,
    };
  }
  return { error: null, status: 200 as const, session };
}
