"use client";

import { useMemo } from "react";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { GlobalBadge, GlobalButton, GlobalTable } from "@/components/global";
import { AlertCircle, CheckCircle2, Mail, RefreshCw, RotateCcw, UserPlus, Users } from "lucide-react";
import { InviteMemberSheet, InviteMobileCard, MEMBERS_COPY, MemberMobileCard, MemberSessionsPanel, MembersKpiCards, buildInviteColumns, buildMemberColumns, buildMembersSubTabs, useMembersPage } from "@/components/pages/members";

export default function AdminMembersPage() {
  const {
    activeOrg,
    activeOrgId,
    canViewMembers,
    canManageMembers,
    canAssignRoles,
    canToggleStatus,
    canViewSessions,
    canRevokeSessions,
    expandedMemberId,
    toggleExpandMember,
    currentUserEmail,
    roles,
    membersCount,
    activeCount,
    blockedCount,
    pendingInvitesCount,
    pagedMembers,
    pagedInvites,
    membersPagination,
    invitesPagination,
    subTab,
    setSubTab,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    setPage,
    setPageSize,
    hasActiveFilters,
    resetFilters,
    isLoading,
    isRefreshing,
    refetch,
    isInviteOpen,
    setIsInviteOpen,
    toast,
    copiedInviteId,
    updatingRoleId,
    togglingStatusId,
    removingId,
    revokingId,
    handleRoleChange,
    handleToggleBlock,
    handleRemoveMember,
    handleCopyInviteLink,
    handleRevokeInvite,
    handleInvited,
  } = useMembersPage();

  const subTabs = useMemo(
    () => buildMembersSubTabs(membersCount, pendingInvitesCount),
    [membersCount, pendingInvitesCount]
  );

  const memberColumns = useMemo(
    () =>
      buildMemberColumns({
        roles,
        currentUserEmail,
        canAssignRoles,
        canToggleStatus,
        canManageMembers,
        updatingRoleId,
        togglingStatusId,
        removingId,
        onChangeRole: handleRoleChange,
        onToggleBlock: handleToggleBlock,
        onRemoveMember: handleRemoveMember,
      }),
    [
      roles,
      currentUserEmail,
      canAssignRoles,
      canToggleStatus,
      canManageMembers,
      updatingRoleId,
      togglingStatusId,
      removingId,
      handleRoleChange,
      handleToggleBlock,
      handleRemoveMember,
    ]
  );

  const inviteColumns = useMemo(
    () =>
      buildInviteColumns({
        roles,
        canManageMembers,
        copiedInviteId,
        revokingId,
        onCopyInviteLink: handleCopyInviteLink,
        onRevokeInvite: handleRevokeInvite,
      }),
    [
      roles,
      canManageMembers,
      copiedInviteId,
      revokingId,
      handleCopyInviteLink,
      handleRevokeInvite,
    ]
  );

  const statusFilterOptions = [
    { id: "all", label: MEMBERS_COPY.FILTER_ALL_STATUS },
    { id: "Active", label: MEMBERS_COPY.FILTER_ACTIVE },
    { id: "Inactive", label: MEMBERS_COPY.FILTER_BLOCKED },
  ] as const;

  const filterActions = (
    <>
      {toast && (
        <GlobalBadge
          size="xs"
          variant={toast.type === "error" ? "error" : "success"}
          icon={
            toast.type === "error" ? (
              <AlertCircle className="size-3" />
            ) : (
              <CheckCircle2 className="size-3" />
            )
          }
          text={toast.text}
          className="hidden sm:inline-flex"
        />
      )}

      {subTab === "members" && (
        <div className="hidden md:flex items-center rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900 p-0.5">
          {statusFilterOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setStatusFilter(opt.id)}
              className={`h-7 px-2.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === opt.id
                  ? "bg-white dark:bg-zinc-800 text-primary shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <GlobalButton
        variant="outline"
        size="icon"
        className="h-9 w-9 rounded-sm shrink-0"
        leftIcon={
          <RefreshCw
            className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}
          />
        }
        aria-label={MEMBERS_COPY.REFRESH_ARIA}
        disabled={isRefreshing}
        action={refetch}
      />

      {canManageMembers && (
        <GlobalButton
          variant="default"
          size="sm"
          className="h-9 rounded-sm shrink-0"
          leftIcon={<UserPlus className="size-4" />}
          text={MEMBERS_COPY.BTN_INVITE}
          action={() => setIsInviteOpen(true)}
        />
      )}
    </>
  );

  const kpiSlot = (
    <MembersKpiCards
      totalMembers={membersCount}
      activeCount={activeCount}
      blockedCount={blockedCount}
      pendingInvitesCount={pendingInvitesCount}
    />
  );

  return (
    <WorkspaceShell>
      {!canViewMembers ? (
        <div className="p-8 text-center text-xs text-slate-400">
          {MEMBERS_COPY.NO_ACCESS}
        </div>
      ) : subTab === "members" ? (
        <GlobalTable
          data={pagedMembers}
          columns={memberColumns}
          getRowKey={(member) => member.id}
          isLoading={isLoading}
          loadingRows={4}
          search={{
            value: search,
            onChange: setSearch,
            placeholder: MEMBERS_COPY.SEARCH_MEMBERS,
          }}
          filterActions={filterActions}
          topSlot={kpiSlot}
          tabs={{
            items: subTabs,
            activeId: subTab,
            onChange: setSubTab,
          }}
          onRowClick={canViewSessions ? toggleExpandMember : undefined}
          expandedRowKey={canViewSessions ? expandedMemberId : null}
          renderExpandedRow={
            canViewSessions && activeOrgId
              ? (member) => (
                  <MemberSessionsPanel
                    memberId={member.id}
                    memberName={member.name || member.email}
                    organisationId={activeOrgId}
                    canRevoke={canRevokeSessions}
                  />
                )
              : undefined
          }
          renderMobileCard={(member) => (
            <div className="space-y-1">
              <div
                onClick={canViewSessions ? () => toggleExpandMember(member) : undefined}
                className={canViewSessions ? "cursor-pointer" : ""}
              >
                <MemberMobileCard
                  member={member}
                  roles={roles}
                  currentUserEmail={currentUserEmail}
                  canAssignRoles={canAssignRoles}
                  canToggleStatus={canToggleStatus}
                  canManageMembers={canManageMembers}
                  updatingRoleId={updatingRoleId}
                  togglingStatusId={togglingStatusId}
                  removingId={removingId}
                  onChangeRole={handleRoleChange}
                  onToggleBlock={handleToggleBlock}
                  onRemoveMember={handleRemoveMember}
                />
              </div>
              {canViewSessions && activeOrgId && expandedMemberId === member.id && (
                <div className="rounded-sm overflow-hidden">
                  <MemberSessionsPanel
                    memberId={member.id}
                    memberName={member.name || member.email}
                    organisationId={activeOrgId}
                    canRevoke={canRevokeSessions}
                  />
                </div>
              )}
            </div>
          )}
          emptyState={{
            icon: <Users className="size-5" />,
            title: MEMBERS_COPY.EMPTY_MEMBERS_TITLE,
            description: MEMBERS_COPY.EMPTY_MEMBERS_DESC,
            action: hasActiveFilters ? (
              <GlobalButton
                variant="outline"
                size="sm"
                className="rounded-sm"
                leftIcon={<RotateCcw className="size-3.5" />}
                text={MEMBERS_COPY.BTN_RESET_FILTERS}
                action={resetFilters}
              />
            ) : undefined,
          }}
          pagination={{
            meta: membersPagination,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
            isLoading: isRefreshing,
          }}
        />
      ) : (
        <GlobalTable
          data={pagedInvites}
          columns={inviteColumns}
          getRowKey={(inv) => inv.id}
          isLoading={isLoading}
          loadingRows={4}
          search={{
            value: search,
            onChange: setSearch,
            placeholder: MEMBERS_COPY.SEARCH_INVITES,
          }}
          filterActions={filterActions}
          topSlot={kpiSlot}
          tabs={{
            items: subTabs,
            activeId: subTab,
            onChange: setSubTab,
          }}
          renderMobileCard={(inv) => (
            <InviteMobileCard
              inv={inv}
              roles={roles}
              canManageMembers={canManageMembers}
              copiedInviteId={copiedInviteId}
              revokingId={revokingId}
              onCopyInviteLink={handleCopyInviteLink}
              onRevokeInvite={handleRevokeInvite}
            />
          )}
          emptyState={{
            icon: <Mail className="size-5" />,
            title: MEMBERS_COPY.EMPTY_INVITES_TITLE,
            description: MEMBERS_COPY.EMPTY_INVITES_DESC,
            action: canManageMembers ? (
              <GlobalButton
                variant="default"
                size="sm"
                className="rounded-sm"
                leftIcon={<UserPlus className="size-3.5" />}
                text={MEMBERS_COPY.BTN_INVITE}
                action={() => setIsInviteOpen(true)}
              />
            ) : undefined,
          }}
          pagination={{
            meta: invitesPagination,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
            isLoading: isRefreshing,
          }}
        />
      )}

      <InviteMemberSheet
        open={isInviteOpen}
        organisationId={activeOrgId}
        organizationName={activeOrg?.name}
        onClose={() => setIsInviteOpen(false)}
        onInvited={handleInvited}
      />
    </WorkspaceShell>
  );
}
