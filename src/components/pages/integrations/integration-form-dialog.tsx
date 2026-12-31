"use client";

import { GlobalButton } from "@/components/global";
import { Check, Eye, EyeOff, X } from "lucide-react";
import { INTEGRATIONS_COPY } from "./integrations.constants";
import type { IntegrationFormDialogProps } from "./integrations.types";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export function IntegrationFormDialog({
  open,
  editingAccount,
  formState,
  showSecret,
  isSaving,
  error,
  onOpenChange,
  onFieldChange,
  onToggleShowSecret,
  onSubmit,
}: IntegrationFormDialogProps) {
  const isEditing = Boolean(editingAccount);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !isSaving && onOpenChange(next)}
    >
      <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[420px] rounded-sm bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
        <DialogHeader className="px-4 py-3 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/40 text-left">
          <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
            {editingAccount
              ? INTEGRATIONS_COPY.formatEditTitle(editingAccount.label)
              : INTEGRATIONS_COPY.BTN_CONNECT_EMPTY}
          </DialogTitle>
          <DialogDescription className="text-[11px] text-slate-400">
            {INTEGRATIONS_COPY.MODAL_SUBTITLE}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="p-4 space-y-3 bg-white dark:bg-zinc-950">
          {error && (
            <div className="rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
              {error}
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {INTEGRATIONS_COPY.LABEL_FIELD} *
            </label>
            <input
              type="text"
              value={formState.label}
              onChange={(e) => onFieldChange("label", e.target.value)}
              placeholder={INTEGRATIONS_COPY.LABEL_PLACEHOLDER}
              className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-900 text-xs focus:outline-none focus:bg-white focus:border-primary"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {INTEGRATIONS_COPY.KEY_ID_FIELD}{" "}
              {isEditing ? INTEGRATIONS_COPY.OPTIONAL_HINT : "*"}
            </label>
            <input
              type="text"
              value={formState.keyId}
              onChange={(e) => onFieldChange("keyId", e.target.value)}
              placeholder={
                editingAccount
                  ? editingAccount.keyIdMasked
                  : INTEGRATIONS_COPY.KEY_ID_PLACEHOLDER
              }
              className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-900 text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
              required={!isEditing}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {INTEGRATIONS_COPY.KEY_SECRET_FIELD}{" "}
              {isEditing ? INTEGRATIONS_COPY.OPTIONAL_HINT : "*"}
            </label>
            <div className="relative">
              <input
                type={showSecret ? "text" : "password"}
                value={formState.keySecret}
                onChange={(e) => onFieldChange("keySecret", e.target.value)}
                placeholder={
                  editingAccount
                    ? editingAccount.keySecretMasked
                    : INTEGRATIONS_COPY.KEY_SECRET_PLACEHOLDER
                }
                className="w-full h-9 pl-3 pr-9 rounded-sm border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-900 text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
                required={!isEditing}
              />
              <button
                type="button"
                onClick={onToggleShowSecret}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                {showSecret ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              {INTEGRATIONS_COPY.WEBHOOK_SECRET_FIELD}
            </label>
            <input
              type="password"
              value={formState.webhookSecret}
              onChange={(e) => onFieldChange("webhookSecret", e.target.value)}
              placeholder={INTEGRATIONS_COPY.WEBHOOK_PLACEHOLDER}
              className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-900 text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
            />
          </div>

          <div className="pt-2 grid grid-cols-2 gap-2.5">
            <GlobalButton
              type="button"
              fullWidth
              variant="outline"
              size="default"
              className="rounded-sm"
              leftIcon={<X className="size-3.5" />}
              text={INTEGRATIONS_COPY.BTN_CANCEL}
              disabled={isSaving}
              action={() => onOpenChange(false)}
            />
            <GlobalButton
              type="submit"
              fullWidth
              variant="default"
              size="default"
              className="rounded-sm"
              leftIcon={<Check className="size-3.5" />}
              loading={isSaving}
              loadingText={
                isEditing
                  ? INTEGRATIONS_COPY.BTN_SAVING
                  : INTEGRATIONS_COPY.BTN_CONNECTING
              }
              text={
                isEditing
                  ? INTEGRATIONS_COPY.BTN_SAVE
                  : INTEGRATIONS_COPY.BTN_CONNECT
              }
              disabled={isSaving}
            />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
