"use client";

import { INTEGRATIONS_COPY } from "./integrations.constants";
import { GlobalBadge, GlobalButton } from "@/components/global";
import { CreditCard, Lock, Plus, RefreshCw } from "lucide-react";
import type { IntegrationsHeaderProps } from "./integrations.types";

export function IntegrationsHeader({
  accountCount,
  isRefreshing,
  onRefresh,
  onConnect,
}: IntegrationsHeaderProps) {
  return (
    <div className="px-3.5 py-3 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2 bg-white dark:bg-zinc-950">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
          <CreditCard className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
              {INTEGRATIONS_COPY.TITLE}
            </h2>
            <GlobalBadge
              size="xs"
              variant="success"
              icon={<Lock className="size-3" />}
              text={INTEGRATIONS_COPY.ENCRYPTED_BADGE}
            />
          </div>
          <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
            {INTEGRATIONS_COPY.formatAccountCount(accountCount)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <GlobalButton
          variant="outline"
          size="icon"
          className="h-8 w-8 rounded-sm shrink-0"
          leftIcon={
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
          }
          aria-label={INTEGRATIONS_COPY.REFRESH_ARIA}
          disabled={isRefreshing}
          action={onRefresh}
        />

        <GlobalButton
          variant="default"
          size="sm"
          className="rounded-sm shrink-0"
          leftIcon={<Plus className="size-3.5" />}
          text={INTEGRATIONS_COPY.BTN_CONNECT}
          action={onConnect}
        />
      </div>
    </div>
  );
}
