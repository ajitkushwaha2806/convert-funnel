import { ROW_STATUS_CLASSES } from "./my-sales.constants";
import type { CustomerLifecycleStatus, MySalesAnalyticsData, MySalesCustomerItem, PaymentStatus, ServiceType } from "@/components/pages/leads/leads.types";

export function derivePaymentStatus(dealAmount: number, receivedAmount: number): PaymentStatus {
  const deal = Math.max(0, Number(dealAmount) || 0);
  const received = Math.max(0, Number(receivedAmount) || 0);
  if (deal > 0 && received >= deal) return "paid";
  if (received > 0) return "partial";
  return "unpaid";
}

export function getMySalesRowClassName(item: MySalesCustomerItem): string {
  const lifecycle = item.customerStatus || "active";
  if (lifecycle === "dropped_off") return ROW_STATUS_CLASSES.DROPPED_OFF;
  if (lifecycle === "not_responding") return ROW_STATUS_CLASSES.NOT_RESPONDING;
  if (lifecycle === "inactive") return ROW_STATUS_CLASSES.INACTIVE;
  if (item.workDone) return ROW_STATUS_CLASSES.WORK_DONE;
  if (item.paymentStatus === "paid") return ROW_STATUS_CLASSES.PAID;
  if (item.paymentStatus === "partial") return ROW_STATUS_CLASSES.PARTIAL;
  return ROW_STATUS_CLASSES.UNPAID;
}

export function filterMySalesCustomers(
  customers: MySalesCustomerItem[],
  search: string,
  selectedService: ServiceType | "all",
  selectedCustomerStatus: CustomerLifecycleStatus | "all" = "all"
): MySalesCustomerItem[] {
  const q = search.trim().toLowerCase();
  return customers.filter((item) => {
    const lifecycle = item.customerStatus || "active";
    if (selectedCustomerStatus !== "all" && lifecycle !== selectedCustomerStatus) {
      return false;
    }
    if (selectedService !== "all" && !item.services.includes(selectedService)) {
      return false;
    }
    if (!q) return true;
    return (
      item.restaurantName.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.phone.toLowerCase().includes(q) ||
      item.city.toLowerCase().includes(q)
    );
  });
}

export function buildWhatsAppUrl(phone?: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (!digits) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

export function recomputeMySalesSummary(
  base: MySalesAnalyticsData["summary"],
  customers: MySalesCustomerItem[]
): MySalesAnalyticsData["summary"] {
  let totalSales = 0;
  let totalReceived = 0;
  let totalPending = 0;

  for (const c of customers) {
    totalSales += c.dealAmount;
    totalReceived += c.receivedAmount;
    totalPending += c.pendingAmount;
  }

  const convertedCount = customers.length;
  const avgDealSize = convertedCount > 0 ? Math.round(totalSales / convertedCount) : 0;

  return {
    ...base,
    totalSales,
    totalReceived,
    totalPending,
    avgDealSize,
  };
}
