"use client";

import Link from "next/link";
import { Layers, Plus, X } from "lucide-react";
import { SERVICES_CONFIG } from "@/constants/lead.constants";
import { MY_SALES_COPY, formatCurrencyINR } from "./my-sales.constants";
import type { MySalesAnalyticsData, ServiceType } from "@/components/pages/leads/leads.types";

interface MySalesServicesBreakdownProps {
  items: MySalesAnalyticsData["serviceBreakdown"];
  selectedService: ServiceType | "all";
  onSelectService: (service: ServiceType | "all") => void;
}

export function MySalesServicesBreakdown({
  items,
  selectedService,
  onSelectService,
}: MySalesServicesBreakdownProps) {
  if (items.length === 0) return null;

  const maxRevenue = Math.max(...items.map((i) => i.revenue), 1);

  return (
    <div className="bg-white dark:bg-zinc-950 border-t border-slate-100 dark:border-zinc-800 px-2.5 sm:px-3 py-2.5 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="flex size-5 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
            <Layers className="size-3" />
          </span>
          <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
            {MY_SALES_COPY.SERVICES_TITLE}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {selectedService !== "all" && (
            <button
              type="button"
              onClick={() => onSelectService("all")}
              className="inline-flex items-center gap-1 rounded-sm bg-slate-100 hover:bg-slate-200/80 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300 transition-colors cursor-pointer shrink-0"
            >
              <X className="size-3" />
              <span>{MY_SALES_COPY.SERVICES_CLEAR}</span>
            </button>
          )}
          <Link
            href="/services"
            className="inline-flex items-center gap-1 rounded-sm bg-primary/10 hover:bg-primary/20 px-2 py-0.5 text-[11px] font-semibold text-primary transition-colors shrink-0"
          >
            <Plus className="size-3" />
            <span>Manage</span>
          </Link>
        </div>
      </div>

      <div className="flex items-stretch gap-2 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 sm:overflow-visible">
        {items.map((item) => {
          const isActive = selectedService === item.service;
          const pct =
            item.revenue > 0 ? Math.max(6, Math.round((item.revenue / maxRevenue) * 100)) : 0;
          const cfg = SERVICES_CONFIG[item.service];

          return (
            <button
              key={item.service}
              type="button"
              onClick={() =>
                onSelectService(isActive ? "all" : item.service)
              }
              className={`min-w-[155px] sm:min-w-0 text-left rounded-sm px-2.5 py-2 transition-colors cursor-pointer space-y-1.5 ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-slate-50/90 hover:bg-slate-100 dark:bg-zinc-900/70 dark:hover:bg-zinc-800/80 text-slate-800 dark:text-zinc-100"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-semibold truncate">
                  {cfg?.short || item.label}
                </span>
                <span
                  className={`shrink-0 rounded-sm px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white dark:bg-zinc-950 text-slate-600 dark:text-zinc-300"
                  }`}
                >
                  {item.converted}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-1">
                <span
                  className={`text-xs font-extrabold tabular-nums ${
                    isActive ? "text-white" : "text-slate-900 dark:text-zinc-100"
                  }`}
                >
                  {formatCurrencyINR(item.revenue)}
                </span>
                <span
                  className={`text-[10px] tabular-nums ${
                    isActive ? "text-white/75" : "text-slate-400 dark:text-zinc-500"
                  }`}
                >
                  {item.leads} leads
                </span>
              </div>

              <div
                className={`h-1 w-full rounded-full overflow-hidden ${
                  isActive ? "bg-white/25" : "bg-slate-200/80 dark:bg-zinc-800"
                }`}
              >
                <div
                  style={{ width: `${pct}%` }}
                  className={`h-full rounded-full transition-all ${
                    isActive ? "bg-white" : "bg-primary"
                  }`}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
