"use client";

import { useEffect, useState } from "react";
import { MEMBERS_COPY } from "./members.constants";
import { RolesService } from "@/services/roles.service";
import { ROLES_QUERY_KEYS } from "@/components/pages/roles";
import { MembersService } from "@/services/members.service";
import { Check, Mail, Shield, UserPlus, X } from "lucide-react";
import type { InviteMemberSheetProps } from "./members.types";
import { SYSTEM_ROLE_KEYS } from "@/constants/rbac.constants";
import { getRoleDisplayMeta } from "@/helpers/role-badge.helper";
import { useMutation, useQuery } from "@tanstack/react-query";
import { GlobalBadge, GlobalButton, GlobalLoader, GlobalSheet } from "@/components/global";

export function InviteMemberSheet({
  open,
  organisationId,
  organizationName,
  onClose,
  onInvited,
}: InviteMemberSheetProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string>(SYSTEM_ROLE_KEYS.SALES_EXECUTIVE);
  const [error, setError] = useState("");

  const { data: rolesData, isLoading: isLoadingRoles } = useQuery({
    queryKey: ROLES_QUERY_KEYS.byOrg(organisationId),
    enabled: Boolean(organisationId && open),
    queryFn: () => RolesService.listRoles(organisationId!),
  });
  const roles = rolesData?.roles ?? [];

  useEffect(() => {
    if (roles.length > 0 && !roles.some((r) => r.key === role)) {
      const defaultRole =
        roles.find((r) => r.key === SYSTEM_ROLE_KEYS.SALES_EXECUTIVE) ?? roles[0];
      setRole(defaultRole.key);
    }
  }, [roles, role]);

  const inviteMutation = useMutation({
    mutationFn: MembersService.sendInvite,
    onSuccess: (data) => {
      setEmail("");
      setRole(SYSTEM_ROLE_KEYS.SALES_EXECUTIVE);
      setError("");
      onInvited(data.inviteLink);
      onClose();
    },
    onError: (err: Error) => {
      setError(err.message || MEMBERS_COPY.INVITE_ERROR);
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(MEMBERS_COPY.INVITE_INVALID_EMAIL);
      return;
    }

    if (!organisationId) {
      setError(MEMBERS_COPY.INVITE_NO_ORG);
      return;
    }

    inviteMutation.mutate({
      organisationId,
      email: cleanEmail,
      role,
    });
  };

  return (
    <GlobalSheet
      open={open}
      onOpenChange={(next) => !next && !inviteMutation.isPending && onClose()}
      title={MEMBERS_COPY.INVITE_SHEET_TITLE}
      side="right"
      hideCloseButton
      className="sm:max-w-[440px]"
      bodyClassName="p-4 space-y-6 bg-white dark:bg-zinc-950"
      footer={
        <div className="grid grid-cols-2 gap-2.5">
          <GlobalButton
            fullWidth
            variant="outline"
            size="lg"
            className="rounded-sm text-sm"
            leftIcon={<X className="size-4" />}
            text={MEMBERS_COPY.INVITE_CANCEL}
            disabled={inviteMutation.isPending}
            action={onClose}
          />
          <GlobalButton
            type="submit"
            form="invite-member-form"
            fullWidth
            variant="default"
            size="lg"
            className="rounded-sm text-sm"
            leftIcon={<UserPlus className="size-4" />}
            loading={inviteMutation.isPending}
            loadingText={MEMBERS_COPY.INVITE_SENDING}
            text={MEMBERS_COPY.INVITE_SUBMIT}
            disabled={inviteMutation.isPending}
          />
        </div>
      }
    >
      <form id="invite-member-form" onSubmit={handleSubmit} className="space-y-6">
        {organizationName && (
          <div className="flex items-center gap-3 rounded-sm bg-primary/[0.05] dark:bg-primary/10 px-3.5 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary/15 text-primary">
              <UserPlus className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                {organizationName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                {MEMBERS_COPY.INVITE_SHEET_TITLE}
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-sm bg-rose-50 dark:bg-rose-950/30 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:text-rose-300">
            {error}
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor="invite-email"
            className="text-xs font-bold text-slate-800 dark:text-zinc-200 block"
          >
            {MEMBERS_COPY.INVITE_EMAIL_LABEL}
          </label>
          <div className="relative group">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400 group-focus-within:text-primary transition-colors" />
            <input
              id="invite-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              placeholder={MEMBERS_COPY.INVITE_EMAIL_PLACEHOLDER}
              className="w-full h-10 pl-9.5 pr-3 rounded-sm border border-slate-200/80 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-900 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-primary focus:ring-2 focus:ring-primary/15 transition-all"
              autoFocus
              required
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
              <Shield className="size-3.5 text-primary" />
              <span>{MEMBERS_COPY.INVITE_ROLE_LABEL}</span>
            </label>
            <GlobalBadge
              size="xs"
              variant="neutral"
              className="border-0"
              text={`${roles.length}`}
            />
          </div>

          {isLoadingRoles ? (
            <GlobalLoader variant="inline" size="sm" className="py-6" />
          ) : (
            <div className="space-y-1">
              {roles.map((r) => {
                const meta = getRoleDisplayMeta(roles, r.key);
                const selected = role === r.key;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRole(r.key)}
                    className={`w-full flex items-center justify-between gap-3 rounded-sm px-3 py-3 text-left transition-colors cursor-pointer ${
                      selected
                        ? "bg-primary/[0.06] dark:bg-primary/15"
                        : "bg-slate-50/50 dark:bg-zinc-900/40 hover:bg-slate-100/80 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex size-8 shrink-0 items-center justify-center rounded-sm border-0 ${meta.badgeClass}`}
                      >
                        {meta.icon}
                      </span>
                      <div className="min-w-0">
                        <div
                          className={`text-xs font-bold truncate ${
                            selected
                              ? "text-primary"
                              : "text-slate-800 dark:text-zinc-100"
                          }`}
                        >
                          {r.name}
                        </div>
                        {r.description && (
                          <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                            {r.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <GlobalBadge
                        size="xs"
                        variant={selected ? "default" : "neutral"}
                        className={
                          selected
                            ? "border-0 text-primary bg-primary/15"
                            : "border-0 bg-white/80 dark:bg-zinc-800"
                        }
                        text={MEMBERS_COPY.formatPermsCount(r.permissions.length)}
                      />
                      <span
                        className={`flex size-4.5 items-center justify-center rounded-full transition-colors ${
                          selected
                            ? "bg-primary text-primary-foreground"
                            : "bg-slate-200/80 dark:bg-zinc-700"
                        }`}
                      >
                        {selected && <Check className="size-3 stroke-[3]" />}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </form>
    </GlobalSheet>
  );
}
