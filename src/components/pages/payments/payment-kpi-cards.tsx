"use client";

import { formatINR } from "./payments.helper";
import { PAYMENTS_COPY } from "./payments.constants";
import type { PaymentKpiCardsProps } from "./payments.types";
import { CheckCircle2, Clock, IndianRupee, Link2 } from "lucide-react";

export function PaymentKpiCards({ summary }: PaymentKpiCardsProps) {
  const cards = [
    {
      id: "sent",
      label: PAYMENTS_COPY.KPI_LINKS_SENT,
      value: String(summary.totalSent),
      icon: Link2,
      cardClass:
        "bg-primary/[0.04] border-primary/20 dark:bg-primary/10 dark:border-primary/25",
      valueClass: "text-slate-900 dark:text-zinc-100",
      iconClass:
        "bg-primary/15 text-primary border-primary/25 dark:bg-primary/20 dark:text-primary",
    },
    {
      id: "paid",
      label: PAYMENTS_COPY.KPI_PAID,
      value: formatINR(summary.paidAmount),
      icon: CheckCircle2,
      cardClass:
        "bg-emerald-50/60 border-emerald-200/80 dark:bg-emerald-950/25 dark:border-emerald-800/60",
      valueClass: "text-emerald-700 dark:text-emerald-300",
      iconClass:
        "bg-emerald-100/90 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700",
    },
    {
      id: "pending",
      label: PAYMENTS_COPY.KPI_PENDING,
      value: formatINR(summary.pendingAmount),
      icon: Clock,
      cardClass:
        "bg-amber-50/60 border-amber-200/80 dark:bg-amber-950/25 dark:border-amber-800/60",
      valueClass: "text-amber-700 dark:text-amber-300",
      iconClass:
        "bg-amber-100/90 text-amber-700 border-amber-200 dark:bg-amber-900/50 dark:text-amber-300 dark:border-amber-700",
    },
    {
      id: "deal",
      label: PAYMENTS_COPY.KPI_DEAL_VALUE,
      value: formatINR(summary.totalDealAmount),
      icon: IndianRupee,
      cardClass:
        "bg-sky-50/60 border-sky-200/80 dark:bg-sky-950/25 dark:border-sky-800/60",
      valueClass: "text-sky-700 dark:text-sky-300",
      iconClass:
        "bg-sky-100/90 text-sky-700 border-sky-200 dark:bg-sky-900/50 dark:text-sky-300 dark:border-sky-700",
    },
  ];

  return (
    <div className="p-3 grid grid-cols-2 lg:grid-cols-4 gap-2.5 bg-white dark:bg-zinc-950">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.id}
            className={`rounded-sm border p-3.5 flex items-start justify-between gap-2 ${card.cardClass}`}
          >
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
                {card.label}
              </div>
              <div
                className={`text-2xl font-extrabold tabular-nums mt-1.5 leading-none ${card.valueClass}`}
              >
                {card.value}
              </div>
            </div>
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-sm border ${card.iconClass}`}
            >
              <Icon className="size-4" />
            </span>
          </div>
        );
      })}
    </div>
  );
}
