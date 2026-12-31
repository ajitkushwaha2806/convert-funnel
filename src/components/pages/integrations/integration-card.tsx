"use client";

import { INTEGRATIONS_COPY } from "./integrations.constants";
import type { IntegrationCardProps } from "./integrations.types";
import { GlobalBadge, GlobalButton, GlobalUser } from "@/components/global";
import { Pause, Pencil, Play, ShieldCheck, Trash2, UserPlus } from "lucide-react";

export function IntegrationCard({
  account,
  assignedMembers,
  isToggling,
  isDeleting,
  onAssign,
  onEdit,
  onToggleActive,
  onDelete,
}: IntegrationCardProps) {
  return (
    <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3.5 shadow-sm flex flex-col justify-between gap-3">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 truncate">
              {account.label}
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10.5px] bg-white dark:bg-zinc-950 px-2 py-0.5 rounded-sm border border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-300">
                {account.keyIdMasked}
              </span>
              <span className="font-mono text-[10.5px] bg-white dark:bg-zinc-950 px-2 py-0.5 rounded-sm border border-slate-200/80 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                {account.keySecretMasked}
              </span>
              {account.hasWebhookSecret && (
                <GlobalBadge
                  size="xs"
                  variant="info"
                  icon={<ShieldCheck className="size-3" />}
                  text={INTEGRATIONS_COPY.WEBHOOK_BADGE}
                />
              )}
            </div>
          </div>

          <GlobalBadge
            size="xs"
            variant={account.isActive ? "success" : "neutral"}
            text={
              account.isActive
                ? INTEGRATIONS_COPY.STATUS_ACTIVE
                : INTEGRATIONS_COPY.STATUS_PAUSED
            }
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {assignedMembers.length === 0 ? (
            <span className="text-[11px] text-slate-400">
              {INTEGRATIONS_COPY.NO_USERS_ASSIGNED}
            </span>
          ) : (
            assignedMembers.map((member) => (
              <GlobalUser
                key={member.id}
                name={member.name}
                avatar={member.avatar}
                size="xs"
                variant="pill"
                className="max-w-[160px]"
              />
            ))
          )}
        </div>
      </div>

      <div className="pt-2.5 border-t border-slate-200/70 dark:border-zinc-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-1 min-w-0">
          <GlobalButton
            variant="outline"
            size="sm"
            className="flex-1 sm:flex-none rounded-sm"
            leftIcon={<UserPlus className="size-3.5 text-primary" />}
            text={INTEGRATIONS_COPY.formatAssignButton(assignedMembers.length)}
            action={() => onAssign(account)}
          />

          <GlobalButton
            variant="outline"
            size="sm"
            className="rounded-sm"
            leftIcon={<Pencil className="size-3.5" />}
            text={INTEGRATIONS_COPY.BTN_EDIT}
            action={() => onEdit(account)}
          />

          <GlobalButton
            variant="outline"
            size="sm"
            className="rounded-sm"
            leftIcon={
              account.isActive ? (
                <Pause className="size-3.5" />
              ) : (
                <Play className="size-3.5" />
              )
            }
            loading={isToggling}
            text={
              account.isActive
                ? INTEGRATIONS_COPY.BTN_PAUSE
                : INTEGRATIONS_COPY.BTN_ENABLE
            }
            disabled={isToggling || isDeleting}
            action={() => onToggleActive(account)}
          />
        </div>

        <GlobalButton
          variant="outline"
          size="icon"
          className="h-8 w-8 rounded-sm text-rose-600 hover:text-rose-700 hover:bg-rose-50 shrink-0"
          leftIcon={<Trash2 className="size-3.5" />}
          loading={isDeleting}
          disabled={isDeleting || isToggling}
          aria-label={INTEGRATIONS_COPY.REMOVE_ARIA}
          action={() => onDelete(account)}
        />
      </div>
    </div>
  );
}
