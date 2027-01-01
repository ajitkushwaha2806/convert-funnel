import { apiGet, apiPatch } from "@/lib/api-client";
import type { MySalesAnalyticsData } from "@/components/pages/leads/leads.types";
import { MY_SALES_ENDPOINTS } from "@/components/pages/my-sales/my-sales.constants";
import type { GetMySalesParams, SaveSalesCardsInput, ToggleWorkDoneInput, UpdateSalePaymentInput } from "@/components/pages/my-sales/my-sales.types";

export const MySalesService = {
  async getMySales(params: GetMySalesParams): Promise<MySalesAnalyticsData> {
    return apiGet<MySalesAnalyticsData>(MY_SALES_ENDPOINTS.ANALYTICS, {
      params: {
        timeRange: params.timeRange,
        ...(params.organisationId ? { organisationId: params.organisationId } : {}),
      },
    });
  },

  async updatePaymentAndStatus(payload: UpdateSalePaymentInput): Promise<void> {
    const dealAmount = Math.max(0, Number(payload.dealAmount) || 0);
    const receivedAmount = Math.max(0, Number(payload.receivedAmount) || 0);
    const pendingAmount = Math.max(0, dealAmount - receivedAmount);
    await apiPatch(MY_SALES_ENDPOINTS.UPDATE_LEAD, {
      id: payload.id,
      updates: {
        organisationId: payload.organisationId,
        dealAmount,
        receivedAmount,
        pendingAmount,
        paymentDueDate: payload.paymentDueDate || undefined,
        ...(payload.convertedAt ? { convertedAt: payload.convertedAt } : {}),
        ...(payload.services !== undefined ? { services: payload.services } : {}),
        ...(payload.completedServices !== undefined
          ? { completedServices: payload.completedServices }
          : {}),
        ...(payload.customerStatus !== undefined
          ? { customerStatus: payload.customerStatus }
          : {}),
        ...(payload.customerStatusNote !== undefined
          ? { customerStatusNote: payload.customerStatusNote }
          : {}),
        workDone: payload.workDone,
      },
    });
  },

  async toggleWorkDone(payload: ToggleWorkDoneInput): Promise<void> {
    await apiPatch(MY_SALES_ENDPOINTS.UPDATE_LEAD, {
      id: payload.id,
      updates: {
        organisationId: payload.organisationId,
        workDone: payload.workDone,
      },
    });
  },

  async saveSalesCards(payload: SaveSalesCardsInput): Promise<void> {
    await apiPatch(MY_SALES_ENDPOINTS.UPDATE_LEAD, {
      id: payload.id,
      updates: {
        organisationId: payload.organisationId,
        sales: payload.sales,
        ...(payload.actionNote ? { notes: payload.actionNote } : {}),
      },
    });
  },
};
