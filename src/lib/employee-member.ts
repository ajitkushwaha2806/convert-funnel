import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";

export async function getActiveMemberForSession(organisationId: string) {
  if (!organisationId) {
    return { error: "organisationId is required", status: 400 as const, session: null, member: null };
  }
  const session = await getSessionFromCookies();
  if (!session) {
    return { error: "Unauthorized", status: 401 as const, session: null, member: null };
  }
  const member = await OrganizationMemberModel.findOne({
    organisationId,
    status: "Active",
    $or: [
      { userId: session.userId },
      { email: session.email.toLowerCase() },
    ],
  }).lean();

  if (!member) {
    return {
      error: "Active organisation member not found",
      status: 404 as const,
      session,
      member: null,
    };
  }
  return { error: null, status: 200 as const, session, member };
}
