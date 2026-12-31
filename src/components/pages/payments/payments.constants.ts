import type { PaginationMeta } from "@/components/pages/leads/leads.types";
import type { PaymentLinkSummary, PaymentStatusBadgeMeta } from "./payments.types";

export const PAYMENTS_ENDPOINTS = {
  LIST: "/api/integrations/razorpay/payment-links",
  RESEND: "/api/integrations/razorpay/payment-link",
} as const;

export const PAYMENTS_QUERY_KEYS = {
  all: ["payments"] as const,
  lists: () => [...PAYMENTS_QUERY_KEYS.all, "list"] as const,
  list: (
    organisationId: string | undefined,
    status: string,
    search: string,
    date: string,
    employees: string[],
    page: number,
    pageSize: number
  ) =>
    [
      ...PAYMENTS_QUERY_KEYS.lists(),
      organisationId ?? "none",
      status,
      search,
      date,
      employees.join(","),
      page,
      pageSize,
    ] as const,
} as const;

export const DEFAULT_PAYMENT_PAGINATION: PaginationMeta = {
  page: 1,
  pageSize: 10,
  totalCount: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

export const DEFAULT_PAYMENT_SUMMARY: PaymentLinkSummary = {
  totalSent: 0,
  totalLinkAmount: 0,
  totalDealAmount: 0,
  paidCount: 0,
  paidAmount: 0,
  pendingCount: 0,
  pendingAmount: 0,
};

export const PAYMENTS_TIMERS = {
  SEARCH_DEBOUNCE_MS: 200,
  COPY_FEEDBACK_MS: 1600,
  RESENT_FEEDBACK_MS: 2000,
} as const;

export const PAYMENTS_COPY = {
  SEARCH_PLACEHOLDER: "Search name, phone, rep...",
  REFRESH_ARIA: "Refresh payment links",
  EMPTY_STATE: "No payment links found",
  EMPTY_STATE_DESC: "Try adjusting your search, date, or employee filters.",
  BTN_RESET_FILTERS: "Reset filters",
  NO_ACCESS: "You do not have permission to view payment links.",
  KPI_LINKS_SENT: "Links sent",
  KPI_PAID: "Paid",
  KPI_PENDING: "Pending",
  KPI_DEAL_VALUE: "Deal value",
  KPI_QUOTED_DEALS: "Quoted deals",
  KPI_AWAITING: "awaiting",
  TAB_ALL: "All",
  TAB_PENDING: "Pending",
  TAB_PAID: "Paid",
  TAB_ISSUES: "Failed / Expired",
  COL_CUSTOMER: "Customer",
  COL_LINK_AMOUNT: "Link Amount",
  COL_DEAL_VALUE: "Deal Value",
  COL_STATUS: "Status",
  COL_SENT_BY: "Sent By",
  COL_SENT_AT: "Sent At",
  COL_ACTIONS: "Actions",
  BTN_COPY: "Copy",
  BTN_COPIED: "Copied",
  BTN_OPEN: "Open",
  BTN_RESEND: "Resend",
  BTN_SENT: "Sent",
  DEFAULT_STAFF: "Staff",
  EMPLOYEE_FILTER_TOOLTIP: "Filter by employee",
  ALL_EMPLOYEES: "All Employees",
  SEARCH_EMPLOYEES: "Search employee...",
} as const;

export const PAYMENT_STATUS_BADGES: Record<string, PaymentStatusBadgeMeta> = {
  paid: { label: "Paid", variant: "success", icon: "check" },
  partially_paid: { label: "Partial", variant: "warning", icon: "clock" },
  created: { label: "Pending", variant: "warning", icon: "clock" },
  expired: { label: "Expired", variant: "error", icon: "x" },
  cancelled: { label: "Cancelled", variant: "error", icon: "x" },
  failed: { label: "Failed", variant: "error", icon: "x" },
};
