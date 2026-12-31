import type { PaginationMeta } from "@/components/pages/leads/leads.types";

export interface PaymentLinkItem {
  id: string;
  name: string;
  restaurantName: string;
  phone: string;
  leadStatus: string;
  dealAmount: number;
  collectNowAmount: number;
  receivedAmount: number;
  paymentLinkId: string;
  paymentLinkUrl: string;
  paymentLinkStatus: string;
  paymentLinkAmount: number;
  paymentLinkSentAt?: string;
  sentBy?: { name: string; email?: string; initials: string; avatar?: string };
  accountLabel?: string;
  assignedTo: { name?: string; initials?: string };
}

export interface PaymentLinkSummary {
  totalSent: number;
  totalLinkAmount: number;
  totalDealAmount: number;
  paidCount: number;
  paidAmount: number;
  pendingCount: number;
  pendingAmount: number;
}

export interface PaymentLinksListResponse {
  summary: PaymentLinkSummary;
  items: PaymentLinkItem[];
  pagination: PaginationMeta;
}

export interface GetPaymentLinksParams {
  organisationId: string;
  status: string;
  search: string;
  date: string;
  employees: string[];
  page: number;
  pageSize: number;
}

export interface ResendPaymentLinkInput {
  leadId: string;
  organisationId: string;
  amount: number;
  dealAmount: number;
  notifyCustomer: boolean;
}

export type PaymentBadgeVariant = "success" | "warning" | "error";

export interface PaymentStatusBadgeMeta {
  label: string;
  variant: PaymentBadgeVariant;
  icon: "clock" | "check" | "x";
}

export interface PaymentKpiCardsProps {
  summary: PaymentLinkSummary;
}

export interface PaymentLinksListProps {
  items: PaymentLinkItem[];
  isLoading: boolean;
  copiedId: string;
  resendingId: string;
  resentId: string;
  onCopy: (id: string, url: string) => void;
  onResend: (item: PaymentLinkItem) => void;
}
