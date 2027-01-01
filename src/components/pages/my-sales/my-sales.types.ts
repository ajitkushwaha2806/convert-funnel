import type { CustomerLifecycleStatus, MySalesAnalyticsData, MySalesCustomerItem, ServiceType } from "@/components/pages/leads/leads.types";

export interface GetMySalesParams {
  organisationId?: string;
  timeRange: string;
}

export interface UpdateSalePaymentInput {
  id: string;
  organisationId?: string;
  dealAmount: number;
  receivedAmount: number;
  paymentDueDate?: string;
  convertedAt?: string;
  workDone: boolean;
  completedServices?: ServiceType[];
  customerStatus?: CustomerLifecycleStatus;
  customerStatusNote?: string;
}

export interface ToggleWorkDoneInput {
  id: string;
  organisationId?: string;
  workDone: boolean;
}

export interface MySalesToastMessage {
  type: "success" | "error";
  text: string;
}

export interface MySalesServicesCellProps {
  services: ServiceType[];
}

export interface MySalesPaymentSheetProps {
  customer: MySalesCustomerItem | null;
  organisationId?: string;
  isSaving: boolean;
  onClose: () => void;
  onSave: (payload: UpdateSalePaymentInput) => void;
}

export interface MySalesKpiCardsProps {
  totalSales: number;
  totalReceived: number;
  totalPending: number;
  convertedCount: number;
  conversionRate: number;
  avgDealSize: number;
  totalLeads: number;
}

export interface MySalesServicesBreakdownProps {
  items: MySalesAnalyticsData["serviceBreakdown"];
  selectedService: ServiceType | "all";
  onSelectService: (service: ServiceType | "all") => void;
}
