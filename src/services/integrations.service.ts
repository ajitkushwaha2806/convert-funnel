import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { INTEGRATIONS_ENDPOINTS } from "@/components/pages/integrations/integrations.constants";
import type { AssignRazorpayMembersInput, DeleteRazorpayAccountInput, OrgMember, RazorpayAccount, SaveRazorpayAccountInput, ToggleRazorpayActiveInput } from "@/components/pages/integrations/integrations.types";

export const IntegrationsService = {
  async getRazorpayAccounts(organisationId: string): Promise<RazorpayAccount[]> {
    const data = await apiGet<{ accounts?: RazorpayAccount[] }>(
      INTEGRATIONS_ENDPOINTS.RAZORPAY,
      { params: { organisationId } }
    );
    return Array.isArray(data?.accounts) ? data.accounts : [];
  },

  async getActiveMembers(organisationId: string): Promise<OrgMember[]> {
    const data = await apiGet<{ members?: OrgMember[] }>(
      INTEGRATIONS_ENDPOINTS.MEMBERS,
      { params: { organisationId } }
    );
    const rawMembers = Array.isArray(data?.members) ? data.members : [];
    return rawMembers
      .filter((member) => member.status === "Active")
      .map((member) => ({
        ...member,
        id: String(member.id),
      }));
  },

  async saveRazorpayAccount(payload: SaveRazorpayAccountInput): Promise<void> {
    const body = {
      ...(payload.id ? { id: payload.id } : {}),
      organisationId: payload.organisationId,
      label: payload.label.trim(),
      ...(payload.keyId?.trim() ? { keyId: payload.keyId.trim() } : {}),
      ...(payload.keySecret?.trim() ? { keySecret: payload.keySecret.trim() } : {}),
      ...(payload.webhookSecret?.trim()
        ? { webhookSecret: payload.webhookSecret.trim() }
        : {}),
    };
    if (payload.id) {
      await apiPatch(INTEGRATIONS_ENDPOINTS.RAZORPAY, body);
    } else {
      await apiPost(INTEGRATIONS_ENDPOINTS.RAZORPAY, body);
    }
  },

  async toggleRazorpayActive(payload: ToggleRazorpayActiveInput): Promise<void> {
    await apiPatch(INTEGRATIONS_ENDPOINTS.RAZORPAY, payload);
  },

  async assignRazorpayMembers(payload: AssignRazorpayMembersInput): Promise<void> {
    await apiPatch(INTEGRATIONS_ENDPOINTS.RAZORPAY, payload);
  },

  async deleteRazorpayAccount(payload: DeleteRazorpayAccountInput): Promise<void> {
    await apiDelete(INTEGRATIONS_ENDPOINTS.RAZORPAY, {
      params: {
        id: payload.id,
        organisationId: payload.organisationId,
      },
    });
  },
};
