import { apiGet, apiPost } from "@/lib/api-client";
import { DEFAULT_PAYMENT_PAGINATION, DEFAULT_PAYMENT_SUMMARY, PAYMENTS_ENDPOINTS } from "@/components/pages/payments/payments.constants";
import type { GetPaymentLinksParams, PaymentLinksListResponse, ResendPaymentLinkInput } from "@/components/pages/payments/payments.types";

export const PaymentsService = {
  async getPaymentLinks(
    params: GetPaymentLinksParams
  ): Promise<PaymentLinksListResponse> {
    const data = await apiGet<Partial<PaymentLinksListResponse>>(
      PAYMENTS_ENDPOINTS.LIST,
      {
        params: {
          organisationId: params.organisationId,
          status: params.status,
          search: params.search.trim(),
          date: params.date || "all",
          page: params.page,
          pageSize: params.pageSize,
          ...(params.employees.length > 0
            ? { employees: params.employees.join(",") }
            : {}),
        },
      }
    );

    return {
      summary: data?.summary ?? DEFAULT_PAYMENT_SUMMARY,
      items: Array.isArray(data?.items) ? data.items : [],
      pagination: data?.pagination ?? DEFAULT_PAYMENT_PAGINATION,
    };
  },

  async resendPaymentLink(payload: ResendPaymentLinkInput): Promise<void> {
    await apiPost(PAYMENTS_ENDPOINTS.RESEND, payload);
  },
};
