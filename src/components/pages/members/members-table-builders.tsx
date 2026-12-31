"use client";

import type { RoleDTO } from "@/services/rbac.service";
import { MEMBERS_COPY } from "./members.constants";
import { formatMemberDate } from "./members.helper";
import { getRoleDisplayMeta } from "@/helpers/role-badge.helper";
import type { InviteItem, MemberItem } from "./members.types";
import { MemberRoleCell, MemberStatusCell } from "./member-cells";
import { Ban, Check, CheckCircle2, Clock, Copy, Mail, ShieldCheck, Trash2, Users } from "lucide-react";
import { GlobalBadge, GlobalButton, GlobalUser, type GlobalTabItem, type GlobalTableColumn } from "@/components/global";

export function buildMembersSubTabs(
  membersCount: number,
  pendingInvitesCount: number
): GlobalTabItem[] {
  return [
    {
      id: "members",
      label: MEMBERS_COPY.TAB_MEMBERS,
      icon: <Users className="size-3.5" />,
      badge: membersCount,
    },
    {
      id: "invitations",
      label: MEMBERS_COPY.TAB_INVITES,
      icon: <Mail className="size-3.5" />,
      badge: pendingInvitesCount,
    },
  ];
}

interface MemberTableBuildersArgs {
  roles: RoleDTO[];
  currentUserEmail: string;
  canAssignRoles: boolean;
  canToggleStatus: boolean;
  canManageMembers: boolean;
  updatingRoleId?: string;
  togglingStatusId?: string;
  removingId?: string;
  onChangeRole: (memberId: string, roleKey: string, roleName: string) => void;
  onToggleBlock: (member: MemberItem) => void;
  onRemoveMember: (member: MemberItem) => void;
}

export function buildMemberColumns({
  roles,
  currentUserEmail,
  canAssignRoles,
  canToggleStatus,
  canManageMembers,
  updatingRoleId,
  togglingStatusId,
  removingId,
  onChangeRole,
  onToggleBlock,
  onRemoveMember,
}: MemberTableBuildersArgs): GlobalTableColumn<MemberItem>[] {
  return [
    {
      key: "member",
      header: MEMBERS_COPY.COL_MEMBER,
      render: (member) => {
        const isSelf =
          Boolean(currentUserEmail) &&
          member.email.toLowerCase() === currentUserEmail;
        return (
          <div className="flex items-center gap-2 min-w-0">
            <GlobalUser
              size="sm"
              name={member.name || member.email}
              avatar={member.avatar}
              subtitle={member.email}
            />
            {isSelf && (
              <GlobalBadge
                size="xs"
                variant="info"
                text={MEMBERS_COPY.BADGE_YOU}
              />
            )}
          </div>
        );
      },
    },
    {
      key: "role",
      header: MEMBERS_COPY.COL_ROLE,
      render: (member) => {
        const isSelf =
          Boolean(currentUserEmail) &&
          member.email.toLowerCase() === currentUserEmail;
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <MemberRoleCell
              member={member}
              roles={roles}
              canAssignRoles={canAssignRoles}
              isSelf={isSelf}
              isUpdating={updatingRoleId === member.id}
              onChangeRole={onChangeRole}
            />
          </div>
        );
      },
    },
    {
      key: "status",
      header: MEMBERS_COPY.COL_STATUS,
      render: (member) => {
        const isSelf =
          Boolean(currentUserEmail) &&
          member.email.toLowerCase() === currentUserEmail;
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <MemberStatusCell
              member={member}
              canToggleStatus={canToggleStatus}
              isSelf={isSelf}
              isUpdating={togglingStatusId === member.id}
              onToggleStatus={onToggleBlock}
            />
          </div>
        );
      },
    },
    {
      key: "joined",
      header: MEMBERS_COPY.COL_JOINED,
      cellClassName:
        "text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap",
      render: (member) => formatMemberDate(member.joinedAt),
    },
    {
      key: "actions",
      header: MEMBERS_COPY.COL_ACTIONS,
      align: "right",
      render: (member) => {
        const isSelf =
          Boolean(currentUserEmail) &&
          member.email.toLowerCase() === currentUserEmail;
        if (isSelf || (!canToggleStatus && !canManageMembers)) {
          return <span className="text-xs text-slate-300">—</span>;
        }
        const isActive = member.status === "Active";
        const isToggling = togglingStatusId === member.id;
        const isRemoving = removingId === member.id;

        return (
          <div
            className="inline-flex items-center gap-1.5"
            onClick={(e) => e.stopPropagation()}
          >
            {canToggleStatus && (
              <GlobalButton
                variant="outline"
                size="xs"
                className={`rounded-sm ${
                  isActive
                    ? "text-amber-700 hover:text-amber-800 hover:bg-amber-50 border-amber-200/80"
                    : "text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 border-emerald-200/80"
                }`}
                leftIcon={
                  isActive ? (
                    <Ban className="size-3" />
                  ) : (
                    <ShieldCheck className="size-3" />
                  )
                }
                loading={isToggling}
                disabled={isToggling || isRemoving}
                text={isActive ? MEMBERS_COPY.BTN_BLOCK : MEMBERS_COPY.BTN_UNBLOCK}
                action={() => onToggleBlock(member)}
              />
            )}
            {canManageMembers && (
              <GlobalButton
                variant="outline"
                size="icon"
                className="h-7 w-7 rounded-sm text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                leftIcon={<Trash2 className="size-3.5" />}
                loading={isRemoving}
                disabled={isRemoving || isToggling}
                aria-label={MEMBERS_COPY.BTN_REMOVE}
                title={MEMBERS_COPY.BTN_REMOVE}
                action={() => onRemoveMember(member)}
              />
            )}
          </div>
        );
      },
    },
  ];
}

export function MemberMobileCard({
  member,
  roles,
  currentUserEmail,
  canAssignRoles,
  canToggleStatus,
  canManageMembers,
  updatingRoleId,
  togglingStatusId,
  removingId,
  onChangeRole,
  onToggleBlock,
  onRemoveMember,
}: { member: MemberItem } & MemberTableBuildersArgs) {
  const isSelf =
    Boolean(currentUserEmail) &&
    member.email.toLowerCase() === currentUserEmail;
  const isActive = member.status === "Active";
  const isToggling = togglingStatusId === member.id;
  const isRemoving = removingId === member.id;

  return (
    <div className="rounded-sm bg-slate-50/70 dark:bg-zinc-900/50 p-3 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <GlobalUser
            size="sm"
            name={member.name || member.email}
            avatar={member.avatar}
            subtitle={member.email}
            className="min-w-0 flex-1"
          />
          {isSelf && (
            <GlobalBadge
              size="xs"
              variant="info"
              className="border-0 shrink-0"
              text={MEMBERS_COPY.BADGE_YOU}
            />
          )}
        </div>
        <div className="shrink-0">
          <MemberStatusCell
            member={member}
            canToggleStatus={canToggleStatus}
            isSelf={isSelf}
            isUpdating={isToggling}
            onToggleStatus={onToggleBlock}
          />
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <MemberRoleCell
          member={member}
          roles={roles}
          canAssignRoles={canAssignRoles}
          isSelf={isSelf}
          isUpdating={updatingRoleId === member.id}
          onChangeRole={onChangeRole}
        />

        <div className="flex items-center gap-1.5 shrink-0">
          {!isSelf && canToggleStatus && (
            <GlobalButton
              variant="outline"
              size="icon"
              className={`h-8 w-8 rounded-sm border-0 ${
                isActive
                  ? "bg-amber-50 text-amber-700 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:text-amber-300"
                  : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:text-emerald-300"
              }`}
              leftIcon={
                isActive ? (
                  <Ban className="size-3.5" />
                ) : (
                  <ShieldCheck className="size-3.5" />
                )
              }
              loading={isToggling}
              disabled={isToggling || isRemoving}
              aria-label={
                isActive ? MEMBERS_COPY.BTN_BLOCK : MEMBERS_COPY.BTN_UNBLOCK
              }
              title={
                isActive ? MEMBERS_COPY.BTN_BLOCK : MEMBERS_COPY.BTN_UNBLOCK
              }
              action={() => onToggleBlock(member)}
            />
          )}
          {!isSelf && canManageMembers && (
            <GlobalButton
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-sm border-0 bg-rose-50 text-rose-600 hover:bg-rose-100/80 dark:bg-rose-950/40 dark:text-rose-300 shrink-0"
              leftIcon={<Trash2 className="size-3.5" />}
              loading={isRemoving}
              disabled={isRemoving || isToggling}
              aria-label={MEMBERS_COPY.BTN_REMOVE}
              title={MEMBERS_COPY.BTN_REMOVE}
              action={() => onRemoveMember(member)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface InviteTableBuildersArgs {
  roles: RoleDTO[];
  canManageMembers: boolean;
  copiedInviteId: string;
  revokingId?: string;
  onCopyInviteLink: (inviteId: string, token: string) => void;
  onRevokeInvite: (inviteId: string) => void;
}

export function buildInviteColumns({
  roles,
  canManageMembers,
  copiedInviteId,
  revokingId,
  onCopyInviteLink,
  onRevokeInvite,
}: InviteTableBuildersArgs): GlobalTableColumn<InviteItem>[] {
  return [
    {
      key: "email",
      header: MEMBERS_COPY.COL_INVITED_EMAIL,
      render: (inv) => (
        <GlobalUser size="sm" name={inv.email} subtitle={inv.invitedByName} />
      ),
    },
    {
      key: "role",
      header: MEMBERS_COPY.COL_ROLE,
      render: (inv) => {
        const meta = getRoleDisplayMeta(roles, inv.role);
        return (
          <span
            className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[11px] font-semibold border ${meta.badgeClass}`}
          >
            {meta.icon}
            <span>{meta.name}</span>
          </span>
        );
      },
    },
    {
      key: "status",
      header: MEMBERS_COPY.COL_STATUS,
      render: (inv) => (
        <GlobalBadge
          size="xs"
          variant={
            inv.status === "Accepted"
              ? "success"
              : inv.status === "Revoked"
              ? "error"
              : "warning"
          }
          icon={
            inv.status === "Accepted" ? (
              <CheckCircle2 className="size-3" />
            ) : inv.status === "Revoked" ? (
              <Ban className="size-3" />
            ) : (
              <Clock className="size-3" />
            )
          }
          text={inv.status}
        />
      ),
    },
    {
      key: "sentAt",
      header: MEMBERS_COPY.COL_SENT_AT,
      cellClassName:
        "text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap",
      render: (inv) => formatMemberDate(inv.createdAt),
    },
    {
      key: "actions",
      header: MEMBERS_COPY.COL_ACTIONS,
      align: "right",
      render: (inv) => (
        <div className="inline-flex items-center gap-1.5">
          {inv.status === "Pending" && (
            <GlobalButton
              variant="outline"
              size="xs"
              className="rounded-sm"
              leftIcon={
                copiedInviteId === inv.id ? (
                  <Check className="size-3 text-emerald-600" />
                ) : (
                  <Copy className="size-3" />
                )
              }
              text={
                copiedInviteId === inv.id
                  ? MEMBERS_COPY.BTN_COPIED
                  : MEMBERS_COPY.BTN_COPY_LINK
              }
              action={() => onCopyInviteLink(inv.id, inv.token)}
            />
          )}
          {canManageMembers && (
            <GlobalButton
              variant="outline"
              size="icon"
              className="h-7 w-7 rounded-sm text-rose-600 hover:text-rose-700 hover:bg-rose-50"
              leftIcon={<Trash2 className="size-3.5" />}
              loading={revokingId === inv.id}
              disabled={revokingId === inv.id}
              aria-label={MEMBERS_COPY.BTN_REVOKE}
              title={MEMBERS_COPY.BTN_REVOKE}
              action={() => onRevokeInvite(inv.id)}
            />
          )}
        </div>
      ),
    },
  ];
}

export function InviteMobileCard({
  inv,
  roles,
  canManageMembers,
  copiedInviteId,
  revokingId,
  onCopyInviteLink,
  onRevokeInvite,
}: { inv: InviteItem } & InviteTableBuildersArgs) {
  const meta = getRoleDisplayMeta(roles, inv.role);

  return (
    <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900/50 p-3 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <GlobalUser size="sm" name={inv.email} subtitle={inv.invitedByName} />
        <GlobalBadge
          size="xs"
          variant={
            inv.status === "Accepted"
              ? "success"
              : inv.status === "Revoked"
              ? "error"
              : "warning"
          }
          text={inv.status}
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1 text-[11px] font-semibold border ${meta.badgeClass}`}
        >
          {meta.icon}
          <span>{meta.name}</span>
        </span>
        <span className="text-[11px] text-slate-400">
          {formatMemberDate(inv.createdAt)}
        </span>
      </div>
      {(inv.status === "Pending" || canManageMembers) && (
        <div className="pt-2 border-t border-slate-200/70 dark:border-zinc-800 flex items-center gap-1.5">
          {inv.status === "Pending" && (
            <GlobalButton
              fullWidth
              variant="outline"
              size="sm"
              className="rounded-sm"
              leftIcon={
                copiedInviteId === inv.id ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )
              }
              text={
                copiedInviteId === inv.id
                  ? MEMBERS_COPY.BTN_COPIED
                  : MEMBERS_COPY.BTN_COPY_LINK
              }
              action={() => onCopyInviteLink(inv.id, inv.token)}
            />
          )}
          {canManageMembers && (
            <GlobalButton
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-sm text-rose-600 hover:text-rose-700 hover:bg-rose-50 shrink-0"
              leftIcon={<Trash2 className="size-3.5" />}
              loading={revokingId === inv.id}
              disabled={revokingId === inv.id}
              aria-label={MEMBERS_COPY.BTN_REVOKE}
              action={() => onRevokeInvite(inv.id)}
            />
          )}
        </div>
      )}
    </div>
  );
}
