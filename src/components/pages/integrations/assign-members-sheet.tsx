"use client";

import { Check, Search, X } from "lucide-react";
import { INTEGRATIONS_COPY } from "./integrations.constants";
import type { AssignMembersSheetProps } from "./integrations.types";
import { GlobalButton, GlobalSheet, GlobalUser } from "@/components/global";

export function AssignMembersSheet({
  account,
  members,
  selectedMemberIds,
  memberToAccountMap,
  search,
  isSaving,
  onSearchChange,
  onToggleMember,
  onClose,
  onSave,
}: AssignMembersSheetProps) {
  return (
    <GlobalSheet
      open={Boolean(account)}
      onOpenChange={(next) => !next && onClose()}
      title={account?.label}
      side="right"
      hideCloseButton
      bodyClassName="p-3 space-y-2.5"
      footer={
        <div className="grid grid-cols-2 gap-3">
          <GlobalButton
            fullWidth
            variant="outline"
            size="lg"
            className="rounded-sm text-sm"
            leftIcon={<X className="size-4" />}
            text={INTEGRATIONS_COPY.BTN_CANCEL}
            disabled={isSaving}
            action={onClose}
          />
          <GlobalButton
            fullWidth
            variant="default"
            size="lg"
            className="rounded-sm text-sm"
            leftIcon={<Check className="size-4" />}
            loading={isSaving}
            loadingText={INTEGRATIONS_COPY.BTN_SAVING}
            text={INTEGRATIONS_COPY.formatSaveAssignButton(
              selectedMemberIds.length
            )}
            disabled={isSaving}
            action={onSave}
          />
        </div>
      }
    >
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder={INTEGRATIONS_COPY.SEARCH_MEMBERS_PLACEHOLDER}
          className="w-full h-9 pl-8 pr-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-900 text-xs focus:outline-none focus:bg-white focus:border-primary"
        />
      </div>

      <div className="divide-y divide-slate-100 dark:divide-zinc-800 border border-slate-200/80 dark:border-zinc-800 rounded-sm overflow-hidden">
        {members.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            {INTEGRATIONS_COPY.NO_ACTIVE_MEMBERS}
          </div>
        ) : (
          members.map((member) => {
            const isSelected = selectedMemberIds.includes(member.id);
            const currentMappedAcc = memberToAccountMap.get(member.id);
            const mappedElsewhere =
              currentMappedAcc &&
              account &&
              currentMappedAcc.id !== account.id;

            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onToggleMember(member.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? "bg-emerald-50/70 dark:bg-emerald-950/30"
                    : "bg-white dark:bg-zinc-950 hover:bg-slate-50 dark:hover:bg-zinc-900/60"
                }`}
              >
                <GlobalUser
                  name={member.name}
                  avatar={member.avatar}
                  subtitle={
                    mappedElsewhere
                      ? INTEGRATIONS_COPY.formatMovesFrom(currentMappedAcc.label)
                      : member.email
                  }
                  size="sm"
                  variant="inline"
                  className="flex-1"
                />
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                    isSelected
                      ? "bg-primary border-primary text-primary-foreground"
                      : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                </span>
              </button>
            );
          })
        )}
      </div>
    </GlobalSheet>
  );
}
