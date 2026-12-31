import { createElement } from "react";
import type { GlobalTabItem } from "@/components/global";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import { PAYMENTS_COPY, PAYMENT_STATUS_BADGES } from "./payments.constants";
import type { PaymentLinkItem, PaymentLinkSummary, PaymentStatusBadgeMeta } from "./payments.types";

export function formatINR(val: number): string {
  return `₹${Math.round(val || 0).toLocaleString("en-IN")}`;
}

export function formatPaymentDate(iso?: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function getPaymentBadgeMeta(status: string): PaymentStatusBadgeMeta {
  return PAYMENT_STATUS_BADGES[status] ?? PAYMENT_STATUS_BADGES.created;
}

export function renderPaymentBadgeIcon(icon: PaymentStatusBadgeMeta["icon"]) {
  if (icon === "check") return createElement(CheckCircle2, { className: "size-3" });
  if (icon === "x") return createElement(XCircle, { className: "size-3" });
  return createElement(Clock, { className: "size-3" });
}

export function getCollectionProgress(item: PaymentLinkItem) {
  const collected = Math.min(item.paymentLinkAmount || 0, item.receivedAmount || 0);
  const progressPct =
    item.paymentLinkAmount > 0
      ? Math.min(100, Math.round((collected / item.paymentLinkAmount) * 100))
      : 0;
  return { collected, progressPct };
}

export function buildPaymentTabs(summary: PaymentLinkSummary): GlobalTabItem[] {
  const issuesCount = Math.max(
    0,
    summary.totalSent - summary.paidCount - summary.pendingCount
  );

  return [
    {
      id: "all",
      label: PAYMENTS_COPY.TAB_ALL,
      badge: summary.totalSent,
    },
    {
      id: "pending",
      label: PAYMENTS_COPY.TAB_PENDING,
      icon: createElement(Clock, { className: "size-3.5" }),
      iconBoxClassName: "bg-amber-500",
      badge: summary.pendingCount,
    },
    {
      id: "paid",
      label: PAYMENTS_COPY.TAB_PAID,
      icon: createElement(CheckCircle2, { className: "size-3.5" }),
      iconBoxClassName: "bg-emerald-600",
      badge: summary.paidCount,
    },
    {
      id: "issues",
      label: PAYMENTS_COPY.TAB_ISSUES,
      icon: createElement(XCircle, { className: "size-3.5" }),
      iconBoxClassName: "bg-rose-500",
      badge: issuesCount,
    },
  ];
}
