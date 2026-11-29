import {
  AssignedRep,
  LeadSource,
  LeadStatus,
  PaymentStatus,
  ServiceType,
  TableColumnConfig,
} from "@/types/lead";
import { BadgeProps } from "@/components/ui/badge";

export const SERVICES_CONFIG: Record<
  ServiceType,
  { label: string; short: string; badgeVariant: BadgeProps["variant"]; color: string }
> = {
  fssai_license: {
    label: "FSSAI License",
    short: "FSSAI",
    badgeVariant: "info",
    color: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300 border-sky-200/90 dark:border-sky-800",
  },
  swiggy_onboarding: {
    label: "Swiggy Onboarding",
    short: "Swiggy Onb.",
    badgeVariant: "warning",
    color: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300 border-orange-200/90 dark:border-orange-800",
  },
  zomato_onboarding: {
    label: "Zomato Onboarding",
    short: "Zomato Onb.",
    badgeVariant: "destructive",
    color: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200/90 dark:border-rose-800",
  },
  swiggy_menu_setup: {
    label: "Swiggy Menu Setup",
    short: "Swiggy Menu",
    badgeVariant: "secondary",
    color: "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200/90 dark:border-amber-800",
  },
  zomato_menu_setup: {
    label: "Zomato Menu Setup",
    short: "Zomato Menu",
    badgeVariant: "secondary",
    color: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300 border-red-200/90 dark:border-red-800",
  },
  account_handling_growth: {
    label: "Account Handling & Growth",
    short: "Growth & Mgt",
    badgeVariant: "indigo",
    color: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200/90 dark:border-indigo-800",
  },
};

export const DEFAULT_COLUMNS: TableColumnConfig[] = [
  {
    id: "select",
    label: "",
    sortable: false,
    defaultVisible: true,
    description: "Row selection",
  },
  {
    id: "name",
    label: "Client & Restaurant",
    accessorKey: "name",
    sortable: true,
    defaultVisible: true,
    description: "Owner name, restaurant name & city",
  },
  {
    id: "services",
    label: "Services",
    sortable: false,
    defaultVisible: true,
    description: "Services requested or enrolled",
  },
  {
    id: "status",
    label: "Status",
    accessorKey: "status",
    sortable: true,
    defaultVisible: true,
    description: "Lead pipeline status",
  },
  {
    id: "dealAmount",
    label: "Deal Amount",
    accessorKey: "dealAmount",
    sortable: true,
    defaultVisible: true,
    description: "Total agreed deal amount in ₹",
  },
  {
    id: "payment",
    label: "Payment Split",
    sortable: true,
    accessorKey: "receivedAmount",
    defaultVisible: true,
    description: "Received vs Pending amount",
  },
  {
    id: "paymentDueDate",
    label: "Payment Due Date",
    accessorKey: "paymentDueDate",
    sortable: true,
    defaultVisible: true,
    description: "Date scheduled to message client for payment",
  },
  {
    id: "createdAt",
    label: "Created",
    accessorKey: "createdAt",
    sortable: true,
    defaultVisible: false,
    description: "Date added to system",
  },
  {
    id: "actions",
    label: "Actions",
    sortable: false,
    defaultVisible: true,
    description: "Quick actions & menu",
  },
];

export interface StatusMeta {
  label: string;
  value: LeadStatus;
  variant: BadgeProps["variant"];
  dotClass: string;
  buttonClass: string;
  iconBgClass: string;
  description: string;
}

export const STATUS_CONFIG: Record<LeadStatus, StatusMeta> = {
  new: {
    label: "New",
    value: "new",
    variant: "info",
    dotClass: "bg-sky-500",
    buttonClass: "bg-sky-50/90 text-sky-800 border-sky-200/90 hover:bg-sky-100 hover:border-sky-300 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800",
    iconBgClass: "bg-sky-500 text-white",
    description: "Fresh lead received",
  },
  contacted: {
    label: "Contacted",
    value: "contacted",
    variant: "warning",
    dotClass: "bg-amber-500",
    buttonClass: "bg-amber-50/90 text-amber-800 border-amber-200/90 hover:bg-amber-100 hover:border-amber-300 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    iconBgClass: "bg-amber-500 text-white",
    description: "Initial message / call completed",
  },
  not_connected: {
    label: "Not Connected",
    value: "not_connected",
    variant: "secondary",
    dotClass: "bg-purple-500",
    buttonClass: "bg-purple-50/90 text-purple-800 border-purple-200/90 hover:bg-purple-100 hover:border-purple-300 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
    iconBgClass: "bg-purple-500 text-white",
    description: "Call unanswered, busy, or switched off",
  },
  in_discussion: {
    label: "In Discussion",
    value: "in_discussion",
    variant: "indigo",
    dotClass: "bg-indigo-500",
    buttonClass: "bg-indigo-50/90 text-indigo-800 border-indigo-200/90 hover:bg-indigo-100 hover:border-indigo-300 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800",
    iconBgClass: "bg-indigo-600 text-white",
    description: "Quotation sent / discussing requirements",
  },
  converted: {
    label: "Converted",
    value: "converted",
    variant: "success",
    dotClass: "bg-emerald-500",
    buttonClass: "bg-emerald-50/90 text-emerald-800 border-emerald-200/90 hover:bg-emerald-100 hover:border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    iconBgClass: "bg-emerald-600 text-white",
    description: "Deal closed & payment terms agreed",
  },
  lapsed: {
    label: "Lapsed Out",
    value: "lapsed",
    variant: "secondary",
    dotClass: "bg-slate-500",
    buttonClass: "bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200 hover:border-slate-400 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
    iconBgClass: "bg-slate-600 text-white",
    description: "Interested earlier, but doubtful / confused / not responding",
  },
  low_budget: {
    label: "Low Budget",
    value: "low_budget",
    variant: "warning",
    dotClass: "bg-amber-500",
    buttonClass: "bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100 hover:border-amber-400 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-700",
    iconBgClass: "bg-amber-600 text-white",
    description: "Interested but customer budget is lower than our service charge",
  },
  trust_issue: {
    label: "Trust Issues",
    value: "trust_issue",
    variant: "destructive",
    dotClass: "bg-rose-500",
    buttonClass: "bg-rose-50 text-rose-900 border-rose-300 hover:bg-rose-100 hover:border-rose-400 dark:bg-rose-950/40 dark:text-rose-200 dark:border-rose-700",
    iconBgClass: "bg-rose-600 text-white",
    description: "Customer doubtful about fraud/legitimacy & refused advance payment",
  },
  not_interested: {
    label: "Not Interested",
    value: "not_interested",
    variant: "destructive",
    dotClass: "bg-rose-500",
    buttonClass: "bg-rose-50/90 text-rose-800 border-rose-200/90 hover:bg-rose-100 hover:border-rose-300 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
    iconBgClass: "bg-rose-500 text-white",
    description: "Declined or lost opportunity",
  },
};

export const NOT_INTERESTED_REASONS = [
  "Price too high / Budget issue",
  "Already has FSSAI / Already on Swiggy & Zomato",
  "Restaurant opening postponed / Delayed launch",
  "Doing internally / Self onboarding",
  "Opted for a competitor agency",
  "Not responding / Invalid contact",
  "Other",
] as const;

export const TRUST_ISSUE_REASONS = [
  "Refused advance payment (wants 100% post-work payment)",
  "Fears online fraud / fake agency scam",
  "Demands physical office visit / meeting before paying",
  "Demands GST, company registration certificate & agreement first",
  "Had bad past experience with another agency",
  "Doubts service timeline / deliverable quality",
  "Other trust / credibility hesitation",
] as const;

export const SOURCE_LABELS: Record<LeadSource, string> = {
  website: "Website Form",
  instagram: "Instagram DM / Ad",
  referral: "Client Referral",
  cold_call: "Telecalling",
  whatsapp: "WhatsApp Inbound",
  field_visit: "Field Visit / Walk-in",
};

export const PAYMENT_STATUS_CONFIG: Record<
  PaymentStatus,
  { label: string; variant: BadgeProps["variant"]; color: string }
> = {
  unpaid: {
    label: "0 Advance • Full Due",
    variant: "warning",
    color: "bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
  partial: {
    label: "Advance Paid",
    variant: "warning",
    color: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
  },
  paid: {
    label: "Fully Paid",
    variant: "success",
    color: "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
  },
};

export const TEAM_MEMBERS: AssignedRep[] = [
  { id: "u-1", name: "Aman Verma", email: "aman@leadio.in", initials: "AV" },
  { id: "u-2", name: "Priya Nair", email: "priya@leadio.in", initials: "PN" },
  { id: "u-3", name: "Rohan Gupta", email: "rohan@leadio.in", initials: "RG" },
];

export const DEFAULT_SORT = {
  sortBy: "createdAt",
  sortOrder: "desc" as const,
};

export const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

export const QUICK_STATUS_TABS: { label: string; value: LeadStatus | "all" }[] = [
  { label: "All Leads", value: "all" },
  { label: "New", value: "new" },
  { label: "Contacted", value: "contacted" },
  { label: "Not Connected", value: "not_connected" },
  { label: "In Discussion", value: "in_discussion" },
  { label: "Converted", value: "converted" },
  { label: "Lapsed Out", value: "lapsed" },
  { label: "Low Budget", value: "low_budget" },
  { label: "Trust Issues", value: "trust_issue" },
  { label: "Not Interested", value: "not_interested" },
];

export const DEFAULT_PAGINATION = {
  page: 1,
  pageSize: 10,
  pageSizeOptions: PAGE_SIZE_OPTIONS,
};
