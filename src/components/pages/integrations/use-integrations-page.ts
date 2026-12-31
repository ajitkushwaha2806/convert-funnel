"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { useCallback, useMemo, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import { IntegrationsService } from "@/services/integrations.service";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RazorpayAccount, RazorpayFormState } from "./integrations.types";
import { buildMemberToAccountMap, buildMembersByIdMap, filterMembersByQuery, getIntegrationValidationError } from "./integrations.helper";
import { DEFAULT_RAZORPAY_FORM_STATE, INTEGRATIONS_CACHE, INTEGRATIONS_COPY, INTEGRATIONS_QUERY_KEYS } from "./integrations.constants";

export function useIntegrationsPage() {
  const queryClient = useQueryClient();
  const { activeOrgId, activeOrg } = useOrganisation();
  const canManageIntegrations = hasPermission(
    activeOrg,
    PERMISSIONS.INTEGRATIONS_MANAGE
  );

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<RazorpayAccount | null>(null);
  const [formState, setFormState] = useState<RazorpayFormState>(
    DEFAULT_RAZORPAY_FORM_STATE
  );
  const [showSecret, setShowSecret] = useState(false);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const [assigningAccount, setAssigningAccount] = useState<RazorpayAccount | null>(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");

  const accountsQueryKey = INTEGRATIONS_QUERY_KEYS.accounts(activeOrgId);
  const membersQueryKey = INTEGRATIONS_QUERY_KEYS.members(activeOrgId);

  const {
    data: accounts = [],
    isLoading: isLoadingAccounts,
    isFetching: isFetchingAccounts,
    error: accountsError,
    refetch: refetchAccounts,
  } = useQuery({
    queryKey: accountsQueryKey,
    enabled: Boolean(activeOrgId && canManageIntegrations),
    staleTime: INTEGRATIONS_CACHE.STALE_TIME_MS,
    gcTime: INTEGRATIONS_CACHE.GC_TIME_MS,
    queryFn: () => IntegrationsService.getRazorpayAccounts(activeOrgId!),
  });

  const {
    data: members = [],
    isLoading: isLoadingMembers,
    isFetching: isFetchingMembers,
    refetch: refetchMembers,
  } = useQuery({
    queryKey: membersQueryKey,
    enabled: Boolean(activeOrgId && canManageIntegrations),
    staleTime: INTEGRATIONS_CACHE.STALE_TIME_MS,
    gcTime: INTEGRATIONS_CACHE.GC_TIME_MS,
    queryFn: () => IntegrationsService.getActiveMembers(activeOrgId!),
  });

  const saveMutation = useMutation({
    mutationFn: IntegrationsService.saveRazorpayAccount,
    onSuccess: async () => {
      setIsFormOpen(false);
      setFormError("");
      await queryClient.invalidateQueries({ queryKey: accountsQueryKey });
    },
    onError: (err: Error) => {
      setFormError(err.message || INTEGRATIONS_COPY.SAVE_ERROR);
    },
  });

  const toggleMutation = useMutation({
    mutationFn: IntegrationsService.toggleRazorpayActive,
    onMutate: async (variables) => {
      setActionError("");
      await queryClient.cancelQueries({ queryKey: accountsQueryKey });
      const previous =
        queryClient.getQueryData<RazorpayAccount[]>(accountsQueryKey);
      queryClient.setQueryData<RazorpayAccount[]>(accountsQueryKey, (old) =>
        (old ?? []).map((acc) =>
          acc.id === variables.id ? { ...acc, isActive: variables.isActive } : acc
        )
      );
      return { previous };
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(accountsQueryKey, context.previous);
      }
      setActionError(err.message || INTEGRATIONS_COPY.TOGGLE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: accountsQueryKey });
    },
  });

  const assignMutation = useMutation({
    mutationFn: IntegrationsService.assignRazorpayMembers,
    onSuccess: async () => {
      setAssigningAccount(null);
      setActionError("");
      await queryClient.invalidateQueries({ queryKey: accountsQueryKey });
    },
    onError: (err: Error) => {
      setActionError(err.message || INTEGRATIONS_COPY.ASSIGN_ERROR);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: IntegrationsService.deleteRazorpayAccount,
    onMutate: async (variables) => {
      setActionError("");
      await queryClient.cancelQueries({ queryKey: accountsQueryKey });
      const previous =
        queryClient.getQueryData<RazorpayAccount[]>(accountsQueryKey);
      queryClient.setQueryData<RazorpayAccount[]>(accountsQueryKey, (old) =>
        (old ?? []).filter((acc) => acc.id !== variables.id)
      );
      return { previous };
    },
    onError: (err: Error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(accountsQueryKey, context.previous);
      }
      setActionError(err.message || INTEGRATIONS_COPY.DELETE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: accountsQueryKey });
    },
  });

  const memberToAccountMap = useMemo(
    () => buildMemberToAccountMap(accounts),
    [accounts]
  );

  const membersById = useMemo(
    () => buildMembersByIdMap(members),
    [members]
  );

  const filteredMembers = useMemo(
    () => filterMembersByQuery(members, memberSearch),
    [members, memberSearch]
  );

  const openCreateModal = useCallback(() => {
    setEditingAccount(null);
    setFormState(DEFAULT_RAZORPAY_FORM_STATE);
    setShowSecret(false);
    setFormError("");
    setIsFormOpen(true);
  }, []);

  const openEditModal = useCallback((account: RazorpayAccount) => {
    setEditingAccount(account);
    setFormState({
      ...DEFAULT_RAZORPAY_FORM_STATE,
      label: account.label,
    });
    setShowSecret(false);
    setFormError("");
    setIsFormOpen(true);
  }, []);

  const updateFormField = useCallback(
    <K extends keyof RazorpayFormState>(field: K, value: RazorpayFormState[K]) => {
      setFormState((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleSaveAccount = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!activeOrgId) return;
      const validationError = getIntegrationValidationError(
        formState,
        Boolean(editingAccount)
      );
      if (validationError) {
        setFormError(validationError);
        return;
      }
      setFormError("");
      saveMutation.mutate({
        ...(editingAccount ? { id: editingAccount.id } : {}),
        organisationId: activeOrgId,
        label: formState.label,
        keyId: formState.keyId,
        keySecret: formState.keySecret,
        webhookSecret: formState.webhookSecret,
      });
    },
    [activeOrgId, editingAccount, formState, saveMutation]
  );

  const handleToggleActive = useCallback(
    (account: RazorpayAccount) => {
      if (!activeOrgId) return;
      toggleMutation.mutate({
        id: account.id,
        organisationId: activeOrgId,
        isActive: !account.isActive,
      });
    },
    [activeOrgId, toggleMutation]
  );

  const handleDeleteAccount = useCallback(
    (account: RazorpayAccount) => {
      if (!activeOrgId) return;
      if (!window.confirm(INTEGRATIONS_COPY.formatDeleteConfirm(account.label))) {
        return;
      }
      deleteMutation.mutate({
        id: account.id,
        organisationId: activeOrgId,
      });
    },
    [activeOrgId, deleteMutation]
  );

  const openAssignSheet = useCallback((account: RazorpayAccount) => {
    setAssigningAccount(account);
    setSelectedMemberIds(account.assignedMemberIds || []);
    setMemberSearch("");
  }, []);

  const closeAssignSheet = useCallback(() => {
    if (assignMutation.isPending) return;
    setAssigningAccount(null);
  }, [assignMutation.isPending]);

  const toggleMemberSelection = useCallback((memberId: string) => {
    setSelectedMemberIds((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  }, []);

  const handleSaveAssign = useCallback(() => {
    if (!assigningAccount || !activeOrgId) return;
    assignMutation.mutate({
      id: assigningAccount.id,
      organisationId: activeOrgId,
      assignedMemberIds: selectedMemberIds,
    });
  }, [activeOrgId, assignMutation, assigningAccount, selectedMemberIds]);

  const handleRefresh = useCallback(() => {
    void Promise.all([refetchAccounts(), refetchMembers()]);
  }, [refetchAccounts, refetchMembers]);

  const errorMsg =
    actionError ||
    (accountsError instanceof Error ? accountsError.message : "");

  return {
    canManageIntegrations,
    accounts,
    membersById,
    filteredMembers,
    memberToAccountMap,
    isLoading: isLoadingAccounts || isLoadingMembers,
    isRefreshing: isFetchingAccounts || isFetchingMembers,
    errorMsg,
    isFormOpen,
    setIsFormOpen,
    editingAccount,
    formState,
    showSecret,
    setShowSecret,
    formError,
    isSavingForm: saveMutation.isPending,
    togglingId: toggleMutation.isPending ? toggleMutation.variables?.id : undefined,
    deletingId: deleteMutation.isPending ? deleteMutation.variables?.id : undefined,
    assigningAccount,
    selectedMemberIds,
    memberSearch,
    setMemberSearch,
    isSavingAssign: assignMutation.isPending,
    openCreateModal,
    openEditModal,
    updateFormField,
    handleSaveAccount,
    handleToggleActive,
    handleDeleteAccount,
    openAssignSheet,
    closeAssignSheet,
    toggleMemberSelection,
    handleSaveAssign,
    handleRefresh,
  };
}
