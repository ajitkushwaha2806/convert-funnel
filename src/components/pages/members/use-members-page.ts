"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { RolesService } from "@/services/roles.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { ROLES_QUERY_KEYS } from "@/components/pages/roles";
import { MembersService } from "@/services/members.service";
import { useOrganisation } from "@/contexts/organisation-context";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { filterInvitesList, filterMembersList, paginateItems } from "./members.helper";
import { MEMBERS_CACHE, MEMBERS_COPY, MEMBERS_QUERY_KEYS } from "./members.constants";
import type { MemberItem, MemberStatusFilter, MembersListResponse, MembersSubTab, MembersToastMessage } from "./members.types";

export function useMembersPage() {
  const queryClient = useQueryClient();
  const { activeOrg, activeOrgId } = useOrganisation();

  const canViewMembers = hasPermission(activeOrg, PERMISSIONS.MEMBERS_VIEW);
  const canManageMembers = hasPermission(activeOrg, PERMISSIONS.MEMBERS_MANAGE);
  const canAssignRoles = hasPermission(activeOrg, PERMISSIONS.MEMBERS_ASSIGN_ROLE);
  const canToggleStatus = hasPermission(
    activeOrg,
    PERMISSIONS.MEMBERS_TOGGLE_STATUS
  );
  const canViewSessions = hasPermission(
    activeOrg,
    PERMISSIONS.MEMBERS_SESSIONS_VIEW
  );
  const canRevokeSessions = hasPermission(
    activeOrg,
    PERMISSIONS.MEMBERS_SESSIONS_REVOKE
  );

  const [subTab, setSubTab] = useState<MembersSubTab>("members");
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<MemberStatusFilter>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [copiedInviteId, setCopiedInviteId] = useState("");
  const [toast, setToast] = useState<MembersToastMessage | null>(null);

  const showToast = useCallback(
    (type: "success" | "error", text: string) => {
      setToast({ type, text });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), MEMBERS_CACHE.TOAST_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const membersQueryKey = MEMBERS_QUERY_KEYS.byOrg(activeOrgId);

  const { data: currentUserEmail = "" } = useQuery({
    queryKey: MEMBERS_QUERY_KEYS.currentUser(),
    staleTime: MEMBERS_CACHE.GC_TIME_MS,
    queryFn: MembersService.getCurrentUserEmail,
  });

  const {
    data: membersData,
    isLoading,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: membersQueryKey,
    enabled: Boolean(activeOrgId && canViewMembers),
    staleTime: MEMBERS_CACHE.STALE_TIME_MS,
    gcTime: MEMBERS_CACHE.GC_TIME_MS,
    queryFn: () => MembersService.getMembersAndInvites(activeOrgId!),
  });

  const { data: rolesData } = useQuery({
    queryKey: ROLES_QUERY_KEYS.byOrg(activeOrgId),
    enabled: Boolean(activeOrgId && canViewMembers),
    staleTime: MEMBERS_CACHE.STALE_TIME_MS,
    queryFn: () => RolesService.listRoles(activeOrgId!),
  });

  const members = useMemo(() => membersData?.members ?? [], [membersData?.members]);
  const invites = useMemo(() => membersData?.invites ?? [], [membersData?.invites]);
  const roles = useMemo(() => rolesData?.roles ?? [], [rolesData?.roles]);

  const roleMutation = useMutation({
    mutationFn: MembersService.updateMemberRole,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: membersQueryKey });
      const previous = queryClient.getQueryData<MembersListResponse>(membersQueryKey);
      queryClient.setQueryData<MembersListResponse>(membersQueryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          members: old.members.map((m) =>
            m.id === variables.id ? { ...m, role: variables.role } : m
          ),
        };
      });
      return { previous };
    },
    onSuccess: () => {
      showToast("success", MEMBERS_COPY.ROLE_UPDATED);
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(membersQueryKey, context.previous);
      }
      showToast("error", err.message || MEMBERS_COPY.UPDATE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: membersQueryKey });
    },
  });

  const statusMutation = useMutation({
    mutationFn: MembersService.updateMemberStatus,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: membersQueryKey });
      const previous = queryClient.getQueryData<MembersListResponse>(membersQueryKey);
      queryClient.setQueryData<MembersListResponse>(membersQueryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          members: old.members.map((m) =>
            m.id === variables.id ? { ...m, status: variables.status } : m
          ),
        };
      });
      return { previous };
    },
    onSuccess: (_data, variables) => {
      const label = variables.memberName || "Member";
      showToast(
        "success",
        variables.status === "Inactive"
          ? MEMBERS_COPY.formatBlockedMsg(label)
          : MEMBERS_COPY.formatUnblockedMsg(label)
      );
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(membersQueryKey, context.previous);
      }
      showToast("error", err.message || MEMBERS_COPY.UPDATE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: membersQueryKey });
    },
  });

  const removeMutation = useMutation({
    mutationFn: MembersService.removeMember,
    onMutate: async (memberId) => {
      await queryClient.cancelQueries({ queryKey: membersQueryKey });
      const previous = queryClient.getQueryData<MembersListResponse>(membersQueryKey);
      queryClient.setQueryData<MembersListResponse>(membersQueryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          members: old.members.filter((m) => m.id !== memberId),
        };
      });
      return { previous };
    },
    onSuccess: () => {
      showToast("success", MEMBERS_COPY.MEMBER_REMOVED);
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(membersQueryKey, context.previous);
      }
      showToast("error", err.message || MEMBERS_COPY.REMOVE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: membersQueryKey });
    },
  });

  const revokeInviteMutation = useMutation({
    mutationFn: MembersService.revokeInvite,
    onMutate: async (inviteId) => {
      await queryClient.cancelQueries({ queryKey: membersQueryKey });
      const previous = queryClient.getQueryData<MembersListResponse>(membersQueryKey);
      queryClient.setQueryData<MembersListResponse>(membersQueryKey, (old) => {
        if (!old) return old;
        return {
          ...old,
          invites: old.invites.filter((inv) => inv.id !== inviteId),
        };
      });
      return { previous };
    },
    onSuccess: () => {
      showToast("success", MEMBERS_COPY.INVITE_REVOKED);
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(membersQueryKey, context.previous);
      }
      showToast("error", err.message || MEMBERS_COPY.REVOKE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: membersQueryKey });
    },
  });

  const activeCount = useMemo(
    () => members.filter((m) => m.status === "Active").length,
    [members]
  );
  const blockedCount = useMemo(
    () => members.filter((m) => m.status === "Inactive").length,
    [members]
  );
  const pendingInvitesCount = useMemo(
    () => invites.filter((i) => i.status === "Pending").length,
    [invites]
  );

  const filteredMembers = useMemo(
    () => filterMembersList(members, search, statusFilter),
    [members, search, statusFilter]
  );

  const filteredInvites = useMemo(
    () => filterInvitesList(invites, search),
    [invites, search]
  );

  const { pagedItems: pagedMembers, pagination: membersPagination } = useMemo(
    () => paginateItems(filteredMembers, page, pageSize),
    [filteredMembers, page, pageSize]
  );

  const { pagedItems: pagedInvites, pagination: invitesPagination } = useMemo(
    () => paginateItems(filteredInvites, page, pageSize),
    [filteredInvites, page, pageSize]
  );

  const handleSubTabChange = useCallback((nextTab: string) => {
    setSubTab(nextTab === "invitations" ? "invitations" : "members");
    setExpandedMemberId(null);
    setPage(1);
  }, []);

  const toggleExpandMember = useCallback((member: MemberItem) => {
    setExpandedMemberId((prev) => (prev === member.id ? null : member.id));
  }, []);

  const handleSearchChange = useCallback((nextSearch: string) => {
    setSearch(nextSearch);
    setPage(1);
  }, []);

  const handleStatusFilterChange = useCallback((nextStatus: MemberStatusFilter) => {
    setStatusFilter(nextStatus);
    setPage(1);
  }, []);

  const handlePageSizeChange = useCallback((nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }, []);

  const handleRoleChange = useCallback(
    (memberId: string, roleKey: string, roleName: string) => {
      roleMutation.mutate({ id: memberId, role: roleKey, roleLabel: roleName });
    },
    [roleMutation]
  );

  const handleToggleBlock = useCallback(
    (member: MemberItem) => {
      const nextStatus = member.status === "Active" ? "Inactive" : "Active";
      statusMutation.mutate({
        id: member.id,
        status: nextStatus,
        memberName: member.name || member.email,
      });
    },
    [statusMutation]
  );

  const handleRemoveMember = useCallback(
    (member: MemberItem) => {
      const label = member.name || member.email;
      if (!window.confirm(MEMBERS_COPY.formatRemoveConfirm(label))) return;
      removeMutation.mutate(member.id);
    },
    [removeMutation]
  );

  const handleCopyInviteLink = useCallback(
    async (inviteId: string, token: string) => {
      const link = `${window.location.origin}/invite?token=${token}`;
      try {
        await navigator.clipboard.writeText(link);
        setCopiedInviteId(inviteId);
        showToast("success", MEMBERS_COPY.LINK_COPIED);
        setTimeout(() => setCopiedInviteId(""), 1600);
      } catch {
        // Clipboard unavailable
      }
    },
    [showToast]
  );

  const handleRevokeInvite = useCallback(
    (inviteId: string) => {
      revokeInviteMutation.mutate(inviteId);
    },
    [revokeInviteMutation]
  );

  const handleInvited = useCallback(
    async (inviteLink?: string) => {
      if (inviteLink) {
        try {
          await navigator.clipboard.writeText(inviteLink);
          showToast("success", MEMBERS_COPY.INVITE_SENT_COPIED);
        } catch {
          showToast("success", MEMBERS_COPY.INVITE_SENT);
        }
      } else {
        showToast("success", MEMBERS_COPY.INVITE_SENT);
      }
      await queryClient.invalidateQueries({ queryKey: membersQueryKey });
    },
    [membersQueryKey, queryClient, showToast]
  );

  const hasActiveFilters = Boolean(search.trim() || statusFilter !== "all");

  return {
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
    membersCount: members.length,
    activeCount,
    blockedCount,
    pendingInvitesCount,
    pagedMembers,
    pagedInvites,
    membersPagination,
    invitesPagination,
    subTab,
    setSubTab: handleSubTabChange,
    search,
    setSearch: handleSearchChange,
    statusFilter,
    setStatusFilter: handleStatusFilterChange,
    setPage,
    setPageSize: handlePageSizeChange,
    hasActiveFilters,
    resetFilters,
    isLoading,
    isRefreshing: isFetching,
    refetch: () => void refetch(),
    isInviteOpen,
    setIsInviteOpen,
    toast,
    copiedInviteId,
    updatingRoleId: roleMutation.isPending ? roleMutation.variables?.id : undefined,
    togglingStatusId: statusMutation.isPending
      ? statusMutation.variables?.id
      : undefined,
    removingId: removeMutation.isPending ? removeMutation.variables : undefined,
    revokingId: revokeInviteMutation.isPending
      ? revokeInviteMutation.variables
      : undefined,
    handleRoleChange,
    handleToggleBlock,
    handleRemoveMember,
    handleCopyInviteLink,
    handleRevokeInvite,
    handleInvited,
  };
}
