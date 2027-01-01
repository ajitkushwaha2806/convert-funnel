export type LeadStatus =
  | "new"
  | "not_connected"
  | "call_again"
  | "in_discussion"
  | "converted"
  | "not_interested"
  | "invalid_number";

export type LeadSource = string;

export type AssignmentFilter = "all" | "assigned" | "unassigned";

export type ServiceType =
  | "fssai_license"
  | "swiggy_onboarding"
  | "zomato_onboarding"
  | "swiggy_menu_setup"
  | "zomato_menu_setup"
  | "account_handling_growth";

export type PaymentStatus = "unpaid" | "partial" | "paid";

export type CustomerLifecycleStatus =
  | "active"
  | "completed"
  | "inactive"
  | "not_responding"
  | "dropped_off";

export interface SalePaymentEntry {
  id: string;
  amount: number;
  paidAt: string;
  note?: string;
}

export interface SaleServiceItem {
  service: ServiceType;
  qty: number;
  completedQty: number;
}

export interface LeadSaleCard {
  id: string;
  title: string;
  services: ServiceType[];
  completedServices?: ServiceType[];
  serviceItems?: SaleServiceItem[];
  dealAmount: number;
  receivedAmount: number;
  pendingAmount: number;
  paymentStatus: PaymentStatus;
  customerStatus?: CustomerLifecycleStatus;
  customerStatusNote?: string;
  convertedAt?: string;
  paymentDueDate?: string;
  workDone: boolean;
  payments?: SalePaymentEntry[];
}

export interface AssignedRep {
  id?: string;
  name: string;
  email: string;
  avatar?: string;
  initials: string;
}

export type HistoryActionType =
  | "created"
  | "status_change"
  | "converted"
  | "re_converted"
  | "payment_received"
  | "services_updated"
  | "not_interested"
  | "not_connected"
  | "work_done"
  | "assigned"
  | "note_added";

export interface LeadHistoryItem {
  id: string;
  action: HistoryActionType;
  fromStatus?: LeadStatus;
  toStatus?: LeadStatus;
  dealAmount?: number;
  collectNowAmount?: number;
  receivedAmount?: number;
  pendingAmount?: number;
  paymentDueDate?: string;
  convertedAt?: string;
  paymentStatus?: PaymentStatus;
  workDone?: boolean;
  completedServices?: ServiceType[];
  customerStatus?: CustomerLifecycleStatus;
  customerStatusNote?: string;
  sales?: LeadSaleCard[];
  services?: ServiceType[];
  customerBudget?: number;
  serviceCharge?: number;
  trustIssueReason?: string;
  trustIssueNotes?: string;
  notes?: string;
  reason?: string;
  recordingUrl?: string;
  callDurationSec?: number;
  ringingDurationSec?: number;
  callOutcome?: string;
  changedBy?: string;
  changedById?: string;
  changedByEmail?: string;
  timestamp: string;
}

export interface Lead {
  id: string;
  organisationId?: string;
  name: string;
  restaurantName: string;
  company?: string;
  email: string;
  phone: string;
  city: string;
  services: ServiceType[];
  status: LeadStatus;
  source: LeadSource;
  sourceId?: string;
  sourceCode?: string;
  adSource?: string;
  sourceAccount?: string;
  zomatoUrl?: string;
  // Converted payment details
  dealAmount: number;
  collectNowAmount?: number;
  paymentLinkId?: string;
  paymentLinkUrl?: string;
  paymentLinkStatus?: "created" | "partially_paid" | "paid" | "expired" | "cancelled" | "failed";
  paymentLinkAmount?: number;
  paymentLinkSentAt?: string;
  paymentLinkSentBy?: { id?: string; name?: string; email?: string };
  paymentLinkAccountLabel?: string;
  receivedAmount: number;
  pendingAmount: number;
  paymentDueDate?: string; // Date on which we need to message for payment
  followUpReassignAt?: string;
  duplicateCount?: number;
  godownId?: string;
  godownName?: string;
  paymentStatus: PaymentStatus;
  workDone?: boolean;
  workDoneAt?: string;
  // Not interested details
  notInterestedReason?: string;
  notInterestedNotes?: string;
  // Low budget details
  customerBudget?: number;
  serviceCharge?: number;
  // Trust issue details
  trustIssueReason?: string;
  trustIssueNotes?: string;
  notes?: string;
  // Other details
  score: number;
  assignedTo: AssignedRep;
  assignedAt?: string;
  cooldownUntil?: string;
  returnedCount?: number;
  history?: LeadHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadInput {
  organisationId?: string;
  name: string;
  restaurantName: string;
  phone: string;
  email?: string;
  city: string;
  services: ServiceType[];
  status?: LeadStatus;
  dealAmount?: number;
  collectNowAmount?: number;
  receivedAmount?: number;
  paymentDueDate?: string;
  source?: LeadSource;
  sourceId?: string;
  sourceCode?: string;
  adSource?: string;
  sourceAccount?: string;
  zomatoUrl?: string;
  assignedTo?: AssignedRep;
  customerBudget?: number;
  serviceCharge?: number;
  trustIssueReason?: string;
  trustIssueNotes?: string;
  notes?: string;
  skipAutoDistribution?: boolean;
}

export interface UpdateLeadInput {
  id: string;
  status?: LeadStatus;
  dealAmount?: number;
  collectNowAmount?: number;
  receivedAmount?: number;
  pendingAmount?: number;
  paymentDueDate?: string;
  convertedAt?: string;
  paymentStatus?: PaymentStatus;
  workDone?: boolean;
  completedServices?: ServiceType[];
  customerStatus?: CustomerLifecycleStatus;
  customerStatusNote?: string;
  sales?: LeadSaleCard[];
  services?: ServiceType[];
  notInterestedReason?: string;
  notInterestedNotes?: string;
  customerBudget?: number;
  serviceCharge?: number;
  trustIssueReason?: string;
  trustIssueNotes?: string;
  name?: string;
  restaurantName?: string;
  email?: string;
  phone?: string;
  city?: string;
  assignedTo?: AssignedRep;
  source?: LeadSource;
  sourceId?: string;
  sourceCode?: string;
  adSource?: string;
  sourceAccount?: string;
  zomatoUrl?: string;
  recordingUrl?: string;
  callDurationSec?: number;
  ringingDurationSec?: number;
  callOutcome?: string;
  notes?: string;
}

export type SortOrder = "asc" | "desc";

export interface TableColumnConfig {
  id: string;
  label: string;
  accessorKey?: keyof Lead;
  sortable?: boolean;
  defaultVisible?: boolean;
  description?: string;
}

export interface LeadQueryParams {
  organisationId?: string;
  page: number;
  pageSize: number;
  search?: string;
  sortBy?: string;
  sortOrder?: SortOrder;
  status?: LeadStatus | "all";
  service?: ServiceType | "all";
  source?: LeadSource | "all";
  assignment?: AssignmentFilter;
  assignedUser?: string;
  selectedDate?: string; // "all", "today", or "YYYY-MM-DD"
  assignedTo?: { id?: string; email?: string };
  onlyDuplicates?: boolean;
  godownId?: string;
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface SalesChallengeData {
  id?: string;
  title: string;
  target: number;
  startDate: string; // ISO
  endDate: string; // ISO
  isActive?: boolean;
  achieved: number;
  collected: number;
  pending: number;
  remaining: number;
  progressPct: number;
  daysTotal: number;
  currentDay: number;
  daysRemaining: number;
  hoursRemaining: number;
  dailyRunRateNeeded: number;
  dealsClosedCount: number;
  status: "upcoming" | "active" | "completed";
  milestones: {
    amount: number;
    label: string;
    reached: boolean;
  }[];
}

export interface LeadSummaryMeta {
  totalCount: number;
  totalPipelineValue: number;
  totalReceived: number;
  totalPending: number;
  statusCounts: Record<LeadStatus, number>;
  availableDates?: string[];
  godowns?: { id: string; name: string }[];
  challenge?: SalesChallengeData;
}

export interface LeadApiResponse {
  leads: Lead[];
  pagination: PaginationMeta;
  summary: LeadSummaryMeta;
}

export interface SalesAnalyticsData {
  summary: {
    totalLeads: number;
    totalConverted: number;
    conversionRate: number;
    totalPipelineValue: number;
    totalReceived: number;
    totalPending: number;
    overdueAmount: number;
    overdueCount: number;
    avgDealSize: number;
    totalLowBudget: number;
    totalTrustIssue: number;
    totalNotInterested: number;
    activeDiscussions: number;
  };
  funnel: {
    stage: string;
    label: string;
    count: number;
    pct: number;
    color: string;
  }[];
  servicesBreakdown: {
    service: ServiceType;
    label: string;
    leadsCount: number;
    convertedCount: number;
    revenue: number;
    sharePct: number;
  }[];
  sourcesBreakdown: {
    source: LeadSource;
    label: string;
    leadsCount: number;
    convertedCount: number;
    revenue: number;
    conversionRate: number;
  }[];
  overdueLeads: {
    id: string;
    restaurantName: string;
    name: string;
    phone: string;
    dealAmount: number;
    receivedAmount: number;
    pendingAmount: number;
    paymentDueDate: string;
    daysOverdue: number;
  }[];
  objections: {
    trustIssues: { reason: string; count: number }[];
    lowBudgetStats: {
      count: number;
      avgBudget: number;
      avgServiceCharge: number;
      totalGap: number;
    };
    notInterested: { reason: string; count: number }[];
  };
  recentTimeline: {
    date: string;
    label: string;
    newLeads: number;
    convertedLeads: number;
    revenueCollected: number;
  }[];
  teamPerformance: {
    name: string;
    initials: string;
    email: string;
    avatar?: string;
    assignedCount: number;
    convertedCount: number;
    conversionRate: number;
    revenue: number;
    received?: number;
    pending?: number;
  }[];
  challenge: SalesChallengeData;
  challenges?: SalesChallengeData[];
}

export interface MySalesCustomerItem {
  id: string;
  restaurantName: string;
  name: string;
  phone: string;
  city: string;
  services: ServiceType[];
  completedServices?: ServiceType[];
  dealAmount: number;
  receivedAmount: number;
  pendingAmount: number;
  paymentStatus: PaymentStatus;
  paymentDueDate?: string;
  workDone: boolean;
  customerStatus?: CustomerLifecycleStatus;
  customerStatusNote?: string;
  sales?: LeadSaleCard[];
  history?: LeadHistoryItem[];
  createdAt: string;
  convertedAt: string;
}

export interface MySalesAnalyticsData {
  executive: {
    name: string;
    email: string;
  };
  summary: {
    totalLeads: number;
    convertedCount: number;
    conversionRate: number;
    inDiscussionCount: number;
    notConnectedCount: number;
    notInterestedCount: number;
    totalSales: number;
    totalReceived: number;
    totalPending: number;
    avgDealSize: number;
  };
  serviceBreakdown: {
    service: ServiceType;
    label: string;
    leads: number;
    converted: number;
    revenue: number;
  }[];
  convertedCustomers: MySalesCustomerItem[];
  availableDates: string[];
}
