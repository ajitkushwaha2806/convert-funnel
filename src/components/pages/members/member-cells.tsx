"use client";

import { GlobalBadge } from "@/components/global";
import { MEMBERS_COPY } from "./members.constants";
import { getRoleDisplayMeta } from "@/helpers/role-badge.helper";
import { Ban, Check, CheckCircle2, ChevronDown } from "lucide-react";
import type { MemberRoleCellProps, MemberStatusCellProps } from "./members.types";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export function MemberRoleCell({
  member,
  roles,
  canAssignRoles,
  isSelf,
  isUpdating,
  onChangeRole,
}: MemberRoleCellProps) {
  const roleMeta = getRoleDisplayMeta(roles, member.role);

  if (!canAssignRoles || isSelf) {
    return (
      <GlobalBadge
        size="sm"
        icon={roleMeta.icon}
        text={roleMeta.name}
        className={roleMeta.badgeClass}
      />
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild disabled={isUpdating}>
        <button
          type="button"
          className="rounded-sm outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/25 cursor-pointer disabled:opacity-60"
        >
          <GlobalBadge
            size="sm"
            icon={roleMeta.icon}
            text={roleMeta.name}
            rightIcon={<ChevronDown className="size-3 opacity-60" />}
            className={roleMeta.badgeClass}
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="min-w-[210px] p-1.5 space-y-1 rounded-sm shadow-lg border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950"
      >
        {roles.map((role) => {
          const optionMeta = getRoleDisplayMeta(roles, role.key);
          const selected = roleMeta.key === role.key;
          return (
            <DropdownMenuItem
              key={role.id}
              onClick={() => onChangeRole(member.id, role.key, role.name)}
              className={`flex items-center justify-between gap-2.5 text-xs font-medium rounded-sm px-2.5 py-2 cursor-pointer transition-colors ${
                selected
                  ? "bg-primary/10 text-primary font-semibold"
                  : "hover:bg-slate-50 dark:hover:bg-zinc-900"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <span
                  className={`flex size-6 shrink-0 items-center justify-center rounded-sm border ${optionMeta.badgeClass}`}
                >
                  {optionMeta.icon}
                </span>
                <span>{role.name}</span>
              </span>
              {selected && <Check className="size-3.5 text-primary shrink-0" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function MemberStatusCell({
  member,
  canToggleStatus,
  isSelf,
  isUpdating,
  onToggleStatus,
}: MemberStatusCellProps) {
  const isActive = member.status === "Active";
  const badge = (
    <GlobalBadge
      size="xs"
      variant={isActive ? "success" : "error"}
      icon={isActive ? <CheckCircle2 className="size-3" /> : <Ban className="size-3" />}
      text={isActive ? MEMBERS_COPY.STATUS_ACTIVE : MEMBERS_COPY.STATUS_BLOCKED}
    />
  );

  if (!canToggleStatus || isSelf) {
    return badge;
  }

  return (
    <button
      type="button"
      disabled={isUpdating}
      onClick={() => onToggleStatus(member)}
      title={isActive ? MEMBERS_COPY.BTN_BLOCK : MEMBERS_COPY.BTN_UNBLOCK}
      className="cursor-pointer disabled:opacity-60 transition-opacity hover:opacity-80"
    >
      {badge}
    </button>
  );
}
