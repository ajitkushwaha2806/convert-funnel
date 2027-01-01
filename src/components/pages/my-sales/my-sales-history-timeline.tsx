"use client";

import { GlobalEmptyState } from "@/components/global";
import { useServiceCatalog } from "@/components/pages/services";
import { formatCurrencyINR, formatSalesDateTime } from "./my-sales.constants";
import type { LeadHistoryItem } from "@/components/pages/leads/leads.types";
import { CheckCircle2, Clock, IndianRupee, Layers, PhoneOff, Repeat, Sparkles, UserCheck } from "lucide-react";

interface MySalesHistoryTimelineProps {
  history: LeadHistoryItem[];
  organisationId?: string;
}

const ACTION_META: Record<
  string,
  { label: string; iconBg: string; icon: typeof Clock }
> = {
  converted: {
    label: "Converted",
    iconBg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    icon: Sparkles,
  },
  re_converted: {
    label: "Repeat Conversion",
    iconBg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    icon: Repeat,
  },
  payment_received: {
    label: "Payment Updated",
    iconBg: "bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
    icon: IndianRupee,
  },
  work_done: {
    label: "Work Status Updated",
    iconBg: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    icon: CheckCircle2,
  },
  services_updated: {
    label: "Services Updated",
    iconBg: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    icon: Layers,
  },
  assigned: {
    label: "Assigned",
    iconBg: "bg-violet-100 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
    icon: UserCheck,
  },
  not_connected: {
    label: "Not Connected",
    iconBg: "bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
    icon: PhoneOff,
  },
  created: {
    label: "Lead Created",
    iconBg: "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300",
    icon: Clock,
  },
};

export function MySalesHistoryTimeline({
  history,
  organisationId,
}: MySalesHistoryTimelineProps) {
  const { getServiceMeta } = useServiceCatalog(organisationId);

  if (!history || history.length === 0) {
    return (
      <GlobalEmptyState
        size="sm"
        icon={<Clock className="size-4" />}
        title="No history recorded yet"
        description="Conversions, payments, work updates, and edits will appear here chronologically."
      />
    );
  }

  return (
    <div className="relative space-y-3 pl-1">
      <div
        aria-hidden="true"
        className="absolute left-[17px] top-3 bottom-3 w-px bg-slate-200 dark:bg-zinc-800"
      />

      {history.map((item, idx) => {
        const meta = ACTION_META[item.action] ?? {
          label: item.action.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
          iconBg: "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300",
          icon: Clock,
        };
        const Icon = meta.icon;
        const hasMoney =
          typeof item.dealAmount === "number" || typeof item.receivedAmount === "number";

        return (
          <div key={item.id || `${item.action}-${item.timestamp}-${idx}`} className="relative flex gap-3">
            <span
              className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full ring-2 ring-white dark:ring-zinc-950 ${meta.iconBg}`}
            >
              <Icon className="size-3.5" />
            </span>

            <div className="min-w-0 flex-1 rounded-sm bg-slate-50/80 dark:bg-zinc-900/60 px-3 py-2 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100">
                  {meta.label}
                </span>
                <span className="text-[10px] text-slate-400 dark:text-zinc-500 whitespace-nowrap shrink-0 tabular-nums">
                  {formatSalesDateTime(item.timestamp)}
                </span>
              </div>

              {item.notes && (
                <p className="text-[11px] text-slate-600 dark:text-zinc-300 leading-snug">
                  {item.notes}
                </p>
              )}

              {hasMoney && (
                <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[10.5px] tabular-nums">
                  {typeof item.dealAmount === "number" && (
                    <span className="font-semibold text-slate-700 dark:text-zinc-200">
                      Deal {formatCurrencyINR(item.dealAmount)}
                    </span>
                  )}
                  {typeof item.receivedAmount === "number" && (
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                      Paid {formatCurrencyINR(item.receivedAmount)}
                    </span>
                  )}
                  {typeof item.pendingAmount === "number" && item.pendingAmount > 0 && (
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      Due {formatCurrencyINR(item.pendingAmount)}
                    </span>
                  )}
                </div>
              )}

              {item.services && item.services.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {item.services.map((svc) => {
                    const svcMeta = getServiceMeta(svc);
                    return (
                      <span
                        key={svc}
                        className={`inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-semibold ${svcMeta.badgeClass}`}
                      >
                        {svcMeta.shortLabel}
                      </span>
                    );
                  })}
                </div>
              )}

              <div className="text-[10px] text-slate-400 dark:text-zinc-500">
                By {item.changedBy || "Staff"}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
