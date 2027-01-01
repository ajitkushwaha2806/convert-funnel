"use client";

import { formatCurrencyINR } from "./my-sales.constants";
import { CheckCircle2, Clock3, IndianRupee, Wallet } from "lucide-react";

interface MySalesKpiCardsProps {
  totalSales: number;
  totalReceived: number;
  totalPending: number;
  convertedCount: number;
  conversionRate: number;
  avgDealSize: number;
  totalLeads: number;
}

export function MySalesKpiCards({
  totalSales,
  totalReceived,
  totalPending,
  convertedCount,
  conversionRate,
  avgDealSize,
  totalLeads,
}: MySalesKpiCardsProps) {
  const collectionPct =
    totalSales > 0 ? Math.min(100, Math.round((totalReceived / totalSales) * 100)) : 0;

  const cards = [
    {
      label: "Total Sales",
      value: formatCurrencyINR(totalSales),
      sub: avgDealSize > 0 ? `Avg ${formatCurrencyINR(avgDealSize)} / deal` : "No deals yet",
      icon: IndianRupee,
      bg: "bg-slate-50/80 dark:bg-zinc-900/60",
      iconBg: "bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300",
      valueColor: "text-slate-900 dark:text-zinc-100",
    },
    {
      label: "Collected",
      value: formatCurrencyINR(totalReceived),
      sub: `${collectionPct}% collected`,
      icon: Wallet,
      bg: "bg-slate-50/80 dark:bg-zinc-900/60",
      iconBg: "bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400",
      valueColor: "text-emerald-700 dark:text-emerald-400",
    },
    {
      label: "Pending",
      value: formatCurrencyINR(totalPending),
      sub: totalPending > 0 ? "Due balance" : "All settled",
      icon: Clock3,
      bg: "bg-slate-50/80 dark:bg-zinc-900/60",
      iconBg: "bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400",
      valueColor: totalPending > 0 ? "text-amber-700 dark:text-amber-400" : "text-slate-900 dark:text-zinc-100",
    },
    {
      label: "Converted",
      value: `${convertedCount}`,
      sub: `${conversionRate}% of ${totalLeads} leads`,
      icon: CheckCircle2,
      bg: "bg-slate-50/80 dark:bg-zinc-900/60",
      iconBg: "bg-white dark:bg-zinc-800 text-slate-600 dark:text-zinc-300",
      valueColor: "text-slate-900 dark:text-zinc-100",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 p-2.5 sm:p-3 bg-white dark:bg-zinc-950">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`rounded-sm ${card.bg} px-3 py-2.5 flex items-center justify-between gap-2`}
          >
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
                {card.label}
              </div>
              <div
                className={`text-base sm:text-lg font-extrabold tabular-nums leading-tight mt-0.5 truncate ${card.valueColor}`}
              >
                {card.value}
              </div>
              <div className="text-[10.5px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                {card.sub}
              </div>
            </div>
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${card.iconBg}`}
            >
              <Icon className="size-4" />
            </span>
          </div>
        );
      })}
    </div>
  );
}
