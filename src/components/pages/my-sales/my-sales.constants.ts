import type { CustomerLifecycleStatus, PaymentStatus } from "@/components/pages/leads/leads.types";

export const MY_SALES_ENDPOINTS = {
  ANALYTICS: "/api/analytics/my-sales",
  UPDATE_LEAD: "/api/leads",
} as const;

export const MY_SALES_CACHE = {
  STALE_TIME_MS: 30_000,
  TOAST_TIMEOUT_MS: 3_000,
} as const;

export const SERVICES_PREVIEW_LIMIT = 2;

export const MY_SALES_QUERY_KEYS = {
  all: ["my-sales"] as const,
  byOrgAndRange: (orgId: string | undefined, timeRange: string) =>
    ["my-sales", orgId || "default", timeRange] as const,
};

export const MY_SALES_TIME_PRESETS = [
  { id: "today", label: "Today" },
  { id: "week", label: "7D" },
  { id: "month", label: "30D" },
  { id: "all", label: "All" },
] as const;

export const MY_SALES_COPY = {
  PAGE_TITLE: "My Sales",
  SEARCH_PLACEHOLDER: "Search restaurant, customer, phone, or city...",
  SERVICES_TITLE: "Services Opted For",
  SERVICES_CLEAR: "Clear filter",
  SERVICES_POPOVER_TITLE: "All Services Opted",
  EMPTY_TITLE: "No converted customers",
  EMPTY_DESC: "Converted leads matching your selected date range and filters will appear here.",
  EMPTY_FILTERED_TITLE: "No matching customers",
  EMPTY_FILTERED_DESC: "Try clearing the service filter or adjusting your search query.",
  BTN_RESET: "Reset filters",
  BTN_ALL_DATES: "View all time",
  BTN_EDIT_PAYMENT: "Edit Payment",
  BTN_MARK_DONE: "Mark Done",
  BTN_DONE: "Done",
  BTN_CANCEL: "Cancel",
  BTN_SAVE_PAYMENT: "Save Changes",
  BTN_SAVING: "Saving...",
  REFRESH_ARIA: "Refresh my sales",
  COL_CUSTOMER: "Customer",
  COL_SERVICES: "Services Opted",
  COL_DEAL: "Deal & Payment",
  COL_STATUS: "Status",
  COL_CONVERTED: "Converted",
  COL_ACTIONS: "Actions",
  WORK_DONE: "Work Done",
  SHEET_TITLE: "Update Payment & Work Status",
  SHEET_DESC: "Adjust deal amount, collected payment, due date, and work completion.",
  LABEL_DEAL_AMOUNT: "Deal Amount (₹)",
  LABEL_RECEIVED_AMOUNT: "Received Amount (₹)",
  LABEL_PENDING_BALANCE: "Pending Balance",
  LABEL_DUE_DATE: "Payment Due Date",
  LABEL_CONVERTED_DATE: "Converted Date",
  LABEL_WORK_DONE: "Work Done",
  LABEL_WORK_DONE_DESC: "Mark this customer's opted services as completed.",
  LABEL_CUSTOMER_STATUS: "Customer Status",
  LABEL_STATUS_NOTE: "Status Note (optional)",
  PLACEHOLDER_STATUS_NOTE: "Reason for drop-off, pause, or no response...",
  TOAST_PAYMENT_UPDATED: "Customer updated successfully",
  TOAST_WORK_DONE: "Marked as work done",
  TOAST_WORK_REOPENED: "Marked as work pending",
  TOAST_UPDATE_ERROR: "Failed to update customer",
  formatMoreServices: (count: number) => `+${count} more`,
} as const;

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; variant: "success" | "warning" | "error" }
> = {
  paid: { label: "Paid", variant: "success" },
  partial: { label: "Partial", variant: "warning" },
  unpaid: { label: "Unpaid", variant: "error" },
};

export const CUSTOMER_STATUS_OPTIONS: readonly {
  id: CustomerLifecycleStatus;
  label: string;
  variant: "success" | "neutral" | "warning" | "error" | "info";
  activeClass: string;
}[] = [
  {
    id: "active",
    label: "Active",
    variant: "info",
    activeClass: "bg-sky-600 text-white",
  },
  {
    id: "completed",
    label: "Completed",
    variant: "success",
    activeClass: "bg-emerald-600 text-white",
  },
  {
    id: "inactive",
    label: "Inactive",
    variant: "neutral",
    activeClass: "bg-slate-600 text-white",
  },
  {
    id: "not_responding",
    label: "No Response",
    variant: "warning",
    activeClass: "bg-orange-500 text-white",
  },
  {
    id: "dropped_off",
    label: "Dropped Off",
    variant: "error",
    activeClass: "bg-rose-600 text-white",
  },
] as const;

export const CUSTOMER_STATUS_META: Record<
  CustomerLifecycleStatus,
  { label: string; variant: "success" | "neutral" | "warning" | "error" | "info" }
> = {
  active: { label: "Active", variant: "info" },
  completed: { label: "Completed", variant: "success" },
  inactive: { label: "Inactive", variant: "neutral" },
  not_responding: { label: "Not Responding", variant: "warning" },
  dropped_off: { label: "Dropped Off", variant: "error" },
};

export const ROW_STATUS_CLASSES = {
  DROPPED_OFF:
    "bg-white hover:bg-slate-50/70 dark:bg-zinc-950 dark:hover:bg-zinc-900/40 border-l-2 border-l-rose-400 opacity-80",
  NOT_RESPONDING:
    "bg-white hover:bg-slate-50/70 dark:bg-zinc-950 dark:hover:bg-zinc-900/40 border-l-2 border-l-amber-400",
  INACTIVE:
    "bg-slate-50/50 hover:bg-slate-50/90 dark:bg-zinc-900/30 dark:hover:bg-zinc-900/50 border-l-2 border-l-slate-300 opacity-80",
  WORK_DONE:
    "bg-white hover:bg-slate-50/70 dark:bg-zinc-950 dark:hover:bg-zinc-900/40",
  PAID:
    "bg-white hover:bg-slate-50/70 dark:bg-zinc-950 dark:hover:bg-zinc-900/40",
  PARTIAL:
    "bg-white hover:bg-slate-50/70 dark:bg-zinc-950 dark:hover:bg-zinc-900/40",
  UNPAID:
    "bg-white hover:bg-slate-50/70 dark:bg-zinc-950 dark:hover:bg-zinc-900/40",
} as const;

export function formatCurrencyINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

export function formatSalesDate(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatSalesDateTime(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function toDateInputValue(iso?: string): string {
  if (!iso) return "";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
