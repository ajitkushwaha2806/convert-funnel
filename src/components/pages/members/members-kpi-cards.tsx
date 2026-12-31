"use client";

import { MEMBERS_COPY } from "./members.constants";
import type { MembersKpiCardsProps } from "./members.types";
import { Ban, CheckCircle2, Mail, Users } from "lucide-react";

export function MembersKpiCards({
  totalMembers,
  activeCount,
  blockedCount,
  pendingInvitesCount,
}: MembersKpiCardsProps) {
  const cards = [
    {
      id: "total",
      label: MEMBERS_COPY.KPI_TOTAL,
      value: String(totalMembers),
      icon: Users,
      cardClass:
        "bg-primary/[0.04] border-primary/20 dark:bg-primary/10 dark:border-primary/25",
      valueClass: "text-slate-900 dark:text-zinc-100",
      iconClass:
        "bg-primary/15 text-primary border-primary/25 dark:bg-primary/20 dark:text-primary",
    },
    {
      id: "active",
      label: MEMBERS_COPY.KPI_ACTIVE,
      value: String(activeCount),
      icon: CheckCircle2,
      cardClass:
        "bg-emerald-50/60 border-emerald-200/80 dark:bg-emerald-950/25 dark:border-emerald-800/60",
      valueClass: "text-emerald-700 dark:text-emerald-300",
      iconClass:
        "bg-emerald-100/90 text-emerald-700 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-300 dark:border-emerald-700",
    },
    {
      id: "blocked",
      label: MEMBERS_COPY.KPI_BLOCKED,
      value: String(blockedCount),
      icon: Ban,
      cardClass:
        "bg-rose-50/60 border-rose-200/80 dark:bg-rose-950/25 dark:border-rose-800/60",
      valueClass: "text-rose-700 dark:text-rose-300",
      iconClass:
        "bg-rose-100/90 text-rose-700 border-rose-200 dark:bg-rose-900/50 dark:text-rose-300 dark:border-rose-700",
    },
    {
      id: "invites",
      label: MEMBERS_COPY.KPI_INVITES,
      value: String(pendingInvitesCount),
      icon: Mail,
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
