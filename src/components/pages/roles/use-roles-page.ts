"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { RolesService } from "@/services/roles.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import type { CreateRoleInput } from "@/services/rbac.service";
import type { RolesStatusMessage } from "./roles.types";
import { useOrganisation } from "@/contexts/organisation-context";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { buildRoleTabs, getSelectedRole, getTotalPermissionsCount } from "./roles.helper";
import { ROLES_MESSAGES, ROLES_QUERY_KEYS, ROLES_STATUS_TIMEOUT_MS } from "./roles.constants";

export function useRolesPage() {
  const queryClient = useQueryClient();
  const { activeOrg, refreshOrganisations } = useOrganisation();
  const organisationId = activeOrg?.id;
  const canManageRoles = hasPermission(activeOrg, PERMISSIONS.ROLES_MANAGE);

  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [draftPermissions, setDraftPermissions] = useState<string[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [statusMessage, setStatusMessage] =
    useState<RolesStatusMessage | null>(null);

  const showSuccess = useCallback((text: string) => {
    setStatusMessage({ type: "success", text });
  }, []);

  const showError = useCallback((err: unknown) => {
    const text =
      err instanceof Error ? err.message : ROLES_MESSAGES.ACTION_FAILED;
    setStatusMessage({ type: "error", text });
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(
      () => setStatusMessage(null),
      ROLES_STATUS_TIMEOUT_MS
    );
    return () => clearTimeout(timer);
  }, [statusMessage]);

  const { data, isLoading } = useQuery({
    queryKey: ROLES_QUERY_KEYS.byOrg(organisationId),
    enabled: Boolean(organisationId && canManageRoles),
    queryFn: () => RolesService.listRoles(organisationId!),
  });

  const roles = useMemo(() => data?.roles ?? [], [data?.roles]);
  const permissionGroups = useMemo(
    () => data?.permissionGroups ?? [],
    [data?.permissionGroups]
  );

  const totalPermissionsCount = useMemo(
    () => getTotalPermissionsCount(permissionGroups),
    [permissionGroups]
  );

  const roleTabs = useMemo(
    () => buildRoleTabs(roles, totalPermissionsCount),
    [roles, totalPermissionsCount]
  );

  const selectedRole = useMemo(
    () => getSelectedRole(roles, selectedRoleId),
    [roles, selectedRoleId]
  );

  useEffect(() => {
    if (roles.length > 0 && !roles.some((r) => r.id === selectedRoleId)) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  useEffect(() => {
    setDraftPermissions(selectedRole?.permissions ?? []);
  }, [selectedRole?.id, selectedRole?.permissions]);

  const isDirty = useMemo(() => {
    if (!selectedRole) return false;
    return (
      draftPermissions.length !== selectedRole.permissions.length ||
      draftPermissions.some((p) => !selectedRole.permissions.includes(p))
    );
  }, [draftPermissions, selectedRole]);

  const togglePermission = useCallback((permKey: string, enabled: boolean) => {
    setDraftPermissions((prev) =>
      enabled
        ? Array.from(new Set([...prev, permKey]))
        : prev.filter((p) => p !== permKey)
    );
  }, []);

  const invalidateRolesAndOrg = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ROLES_QUERY_KEYS.byOrg(organisationId),
    });
    await refreshOrganisations();
  }, [organisationId, queryClient, refreshOrganisations]);

  const createRoleMutation = useMutation({
    mutationFn: (input: CreateRoleInput) =>
      RolesService.createRole(organisationId!, input),
    onSuccess: async (created) => {
      await invalidateRolesAndOrg();
      setSelectedRoleId(created.id);
      setIsCreateOpen(false);
      showSuccess(ROLES_MESSAGES.ROLE_CREATED);
    },
    onError: showError,
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({
      roleId,
      permissions,
    }: {
      roleId: string;
      permissions: string[];
    }) => RolesService.updateRole(roleId, { permissions }),
    onSuccess: async () => {
      await invalidateRolesAndOrg();
      showSuccess(ROLES_MESSAGES.ROLE_UPDATED);
    },
    onError: showError,
  });

  const deleteRoleMutation = useMutation({
    mutationFn: (roleId: string) => RolesService.deleteRole(roleId),
    onSuccess: async () => {
      await invalidateRolesAndOrg();
      setSelectedRoleId("");
      showSuccess(ROLES_MESSAGES.ROLE_DELETED);
    },
    onError: showError,
  });

  const saveSelectedPermissions = useCallback(async () => {
    if (!selectedRole) return;
    await updateRoleMutation.mutateAsync({
      roleId: selectedRole.id,
      permissions: draftPermissions,
    });
  }, [draftPermissions, selectedRole, updateRoleMutation]);

  const deleteSelectedRole = useCallback(async () => {
    if (!selectedRole || selectedRole.isSystem) return;
    await deleteRoleMutation.mutateAsync(selectedRole.id);
  }, [deleteRoleMutation, selectedRole]);

  return {
    isLoading,
    canManageRoles,
    roles,
    roleTabs,
    selectedRole,
    draftPermissions,
    isDirty,
    permissionGroups,
    isCreateOpen,
    setIsCreateOpen,
    setSelectedRoleId,
    statusMessage,
    isCreating: createRoleMutation.isPending,
    isSaving: updateRoleMutation.isPending,
    isDeleting: deleteRoleMutation.isPending,
    togglePermission,
    createRole: async (input: CreateRoleInput) => {
      await createRoleMutation.mutateAsync(input);
    },
    saveSelectedPermissions,
    deleteSelectedRole,
  };
}
