export type ServiceColorKey =
  | "sky"
  | "orange"
  | "rose"
  | "amber"
  | "indigo"
  | "emerald"
  | "violet"
  | "slate";

export const SERVICES_ENDPOINTS = {
  LIST: "/api/services",
  byId: (id: string) => `/api/services/${encodeURIComponent(id)}`,
} as const;

export const SERVICES_QUERY_KEYS = {
  all: ["services-catalog"] as const,
  byOrg: (orgId?: string) => ["services-catalog", orgId || "default"] as const,
};

export const SERVICES_CACHE = {
  STALE_TIME_MS: 60_000,
  TOAST_TIMEOUT_MS: 3_000,
} as const;

export const SERVICE_COLOR_OPTIONS: readonly {
  key: ServiceColorKey;
  label: string;
  badgeClass: string;
  swatchClass: string;
}[] = [
  {
    key: "sky",
    label: "Sky",
    badgeClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
    swatchClass: "bg-sky-500",
  },
  {
    key: "orange",
    label: "Orange",
    badgeClass: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
    swatchClass: "bg-orange-500",
  },
  {
    key: "rose",
    label: "Rose",
    badgeClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
    swatchClass: "bg-rose-500",
  },
  {
    key: "amber",
    label: "Amber",
    badgeClass: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
    swatchClass: "bg-amber-500",
  },
  {
    key: "indigo",
    label: "Indigo",
    badgeClass: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
    swatchClass: "bg-indigo-500",
  },
  {
    key: "emerald",
    label: "Emerald",
    badgeClass: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
    swatchClass: "bg-emerald-500",
  },
  {
    key: "violet",
    label: "Violet",
    badgeClass: "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
    swatchClass: "bg-violet-500",
  },
  {
    key: "slate",
    label: "Slate",
    badgeClass: "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300",
    swatchClass: "bg-slate-500",
  },
] as const;

export const SERVICE_COLOR_CLASS_MAP: Record<ServiceColorKey, string> = {
  sky: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  orange: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
  rose: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
  amber: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
  indigo: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
  emerald: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  violet: "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
  slate: "bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300",
};

export const SERVICES_COPY = {
  SEARCH_PLACEHOLDER: "Search services by name or key...",
  BTN_ADD: "Add Service",
  BTN_SAVE: "Save Changes",
  BTN_CREATE: "Create Service",
  BTN_CANCEL: "Cancel",
  BTN_SAVING: "Saving...",
  EMPTY_TITLE: "No services found",
  EMPTY_DESC: "Create your first service offering to use across leads and sales.",
  COL_SERVICE: "Service",
  COL_BADGE: "Badge Preview",
  COL_PRICE: "Default Price",
  COL_STATUS: "Status",
  COL_ACTIONS: "Actions",
  SHEET_CREATE_TITLE: "Create Service",
  SHEET_EDIT_TITLE: "Edit Service",
  LABEL_NAME: "Service Name",
  PLACEHOLDER_NAME: "e.g. Google Business Profile Setup",
  LABEL_SHORT: "Short Label",
  PLACEHOLDER_SHORT: "e.g. GMB Setup",
  LABEL_PRICE: "Default Price (₹)",
  LABEL_COLOR: "Badge Color",
  LABEL_ACTIVE: "Active",
  LABEL_ACTIVE_DESC: "Available for selection on leads and sales.",
  TOAST_CREATED: "Service created",
  TOAST_UPDATED: "Service updated",
  TOAST_DELETED: "Service deleted",
  TOAST_ERROR: "Failed to save service",
  REFRESH_ARIA: "Refresh services",
} as const;

export function formatServicePrice(price: number): string {
  if (!price || price <= 0) return "Custom";
  return `₹${price.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}
