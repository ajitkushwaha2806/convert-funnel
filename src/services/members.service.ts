import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { DEFAULT_MEMBERS_STATS, MEMBERS_ENDPOINTS } from "@/components/pages/members/members.constants";
import type { MembersListResponse, SendInviteInput, SendInviteResponse, UpdateMemberRoleInput, UpdateMemberStatusInput } from "@/components/pages/members/members.types";

export const MembersService = {
  async getCurrentUserEmail(): Promise<string> {
    try {
      const data = await apiGet<{ user?: { email?: string } }>(
        MEMBERS_ENDPOINTS.AUTH_ME
      );
      return data?.user?.email ? String(data.user.email).toLowerCase() : "";
    } catch {
      return "";
    }
  },

  async getMembersAndInvites(
    organisationId: string
  ): Promise<MembersListResponse> {
    const data = await apiGet<Partial<MembersListResponse>>(
      MEMBERS_ENDPOINTS.LIST,
      { params: { organisationId } }
    );
    return {
      members: Array.isArray(data?.members) ? data.members : [],
      invites: Array.isArray(data?.invites) ? data.invites : [],
      stats: data?.stats ?? DEFAULT_MEMBERS_STATS,
    };
  },

  async updateMemberRole(payload: UpdateMemberRoleInput): Promise<void> {
    await apiPatch(MEMBERS_ENDPOINTS.LIST, {
      id: payload.id,
      role: payload.role,
    });
  },

  async updateMemberStatus(payload: UpdateMemberStatusInput): Promise<void> {
    await apiPatch(MEMBERS_ENDPOINTS.LIST, {
      id: payload.id,
      status: payload.status,
    });
  },

  async removeMember(id: string): Promise<void> {
    await apiDelete(MEMBERS_ENDPOINTS.LIST, { params: { id } });
  },

  async sendInvite(payload: SendInviteInput): Promise<SendInviteResponse> {
    const data = await apiPost<SendInviteResponse>(
      MEMBERS_ENDPOINTS.INVITE,
      payload
    );
    return { inviteLink: data?.inviteLink };
  },

  async revokeInvite(inviteId: string): Promise<void> {
    await apiDelete(MEMBERS_ENDPOINTS.INVITE, { params: { id: inviteId } });
  },

  async getMemberSessions(
    memberId: string,
    organisationId: string
  ): Promise<{ sessions: MemberSessionItem[]; count: number }> {
    const data = await apiGet<{
      sessions?: MemberSessionItem[];
      count?: number;
    }>(`/api/organisations/members/${encodeURIComponent(memberId)}/sessions`, {
      params: { organisationId },
    });
    const sessions = Array.isArray(data?.sessions) ? data.sessions : [];
    return {
      sessions,
      count: typeof data?.count === "number" ? data.count : sessions.length,
    };
  },

  async revokeMemberSession(
    memberId: string,
    organisationId: string,
    sessionId: string
  ): Promise<void> {
    await apiDelete(
      `/api/organisations/members/${encodeURIComponent(memberId)}/sessions`,
      { params: { organisationId, sessionId } }
    );
  },

  async revokeAllMemberSessions(
    memberId: string,
    organisationId: string
  ): Promise<void> {
    await apiDelete(
      `/api/organisations/members/${encodeURIComponent(memberId)}/sessions`,
      { params: { organisationId, all: "true" } }
    );
  },
};

export interface MemberSessionItem {
  id: string;
  deviceName: string;
  browser: string;
  os: string;
  deviceType: "mobile" | "tablet" | "desktop";
  ipAddress: string;
  userAgent: string;
  lastActiveAt: string;
  createdAt: string;
  expiresAt: string;
  isCurrent: boolean;
}
