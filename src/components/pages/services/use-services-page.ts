"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { useOrganisation } from "@/contexts/organisation-context";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ServicesCatalogService } from "@/services/services-catalog.service";
import { SERVICES_CACHE, SERVICES_COPY, SERVICES_QUERY_KEYS } from "./services.constants";
import type { CreateServiceInput, ServiceCatalogItem, ServicesToastMessage, UpdateServiceInput } from "./services.types";

export type ServiceStatusFilter = "all" | "active" | "inactive";

export function useServicesPage() {
  const queryClient = useQueryClient();
  const { activeOrg, activeOrgId } = useOrganisation();

  const canViewServices = hasPermission(activeOrg, PERMISSIONS.SERVICES_VIEW);
  const canCreateServices = hasPermission(activeOrg, PERMISSIONS.SERVICES_CREATE);
  const canEditServices = hasPermission(activeOrg, PERMISSIONS.SERVICES_EDIT);
  const canDeleteServices = hasPermission(activeOrg, PERMISSIONS.SERVICES_DELETE);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ServiceStatusFilter>("all");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingService, setEditingService] = useState<ServiceCatalogItem | null>(null);
  const [toast, setToast] = useState<ServicesToastMessage | null>(null);

  const queryKey = SERVICES_QUERY_KEYS.byOrg(activeOrgId);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), SERVICES_CACHE.TOAST_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const { data: services = [], isLoading, isFetching, refetch } = useQuery({
    queryKey,
    enabled: Boolean(activeOrgId && canViewServices),
    staleTime: SERVICES_CACHE.STALE_TIME_MS,
    queryFn: () => ServicesCatalogService.listServices(activeOrgId!),
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreateServiceInput) =>
      ServicesCatalogService.createService(payload),
    onSuccess: () => {
      setIsEditorOpen(false);
      setEditingService(null);
      showToast("success", SERVICES_COPY.TOAST_CREATED);
    },
    onError: (err: Error) => {
      showToast("error", err.message || SERVICES_COPY.TOAST_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateServiceInput) =>
      ServicesCatalogService.updateService(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<ServiceCatalogItem[]>(queryKey);
      if (prev) {
        queryClient.setQueryData<ServiceCatalogItem[]>(
          queryKey,
          prev.map((s) => (s.id === payload.id ? { ...s, ...payload } : s))
        );
      }
      return { prev };
    },
    onSuccess: () => {
      setIsEditorOpen(false);
      setEditingService(null);
      showToast("success", SERVICES_COPY.TOAST_UPDATED);
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
      showToast("error", err.message || SERVICES_COPY.TOAST_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => ServicesCatalogService.deleteService(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<ServiceCatalogItem[]>(queryKey);
      if (prev) {
        queryClient.setQueryData<ServiceCatalogItem[]>(
          queryKey,
          prev.filter((s) => s.id !== id)
        );
      }
      return { prev };
    },
    onSuccess: () => {
      showToast("success", SERVICES_COPY.TOAST_DELETED);
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
      showToast("error", err.message || SERVICES_COPY.TOAST_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const counts = useMemo(() => {
    let active = 0;
    let inactive = 0;
    for (const s of services) {
      if (s.isActive) active++;
      else inactive++;
    }
    return { all: services.length, active, inactive };
  }, [services]);

  const filteredServices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((s) => {
      if (statusFilter === "active" && !s.isActive) return false;
      if (statusFilter === "inactive" && s.isActive) return false;
      if (!q) return true;
      return (
        s.label.toLowerCase().includes(q) ||
        s.shortLabel.toLowerCase().includes(q) ||
        s.key.toLowerCase().includes(q)
      );
    });
  }, [services, search, statusFilter]);

  const openCreate = useCallback(() => {
    setEditingService(null);
    setIsEditorOpen(true);
  }, []);

  const openEdit = useCallback((service: ServiceCatalogItem) => {
    setEditingService(service);
    setIsEditorOpen(true);
  }, []);

  const closeEditor = useCallback(() => {
    setIsEditorOpen(false);
    setEditingService(null);
  }, []);

  const handleToggleActive = useCallback(
    (service: ServiceCatalogItem) => {
      updateMutation.mutate({ id: service.id, isActive: !service.isActive });
    },
    [updateMutation]
  );

  const handleDelete = useCallback(
    (service: ServiceCatalogItem) => {
      if (!window.confirm(`Delete "${service.label}"?`)) return;
      deleteMutation.mutate(service.id);
    },
    [deleteMutation]
  );

  return {
    activeOrgId,
    canViewServices,
    canCreateServices,
    canEditServices,
    canDeleteServices,
    services: filteredServices,
    counts,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    isLoading,
    isFetching,
    toast,
    isEditorOpen,
    editingService,
    isSaving: createMutation.isPending || updateMutation.isPending,
    deletingId: deleteMutation.isPending ? deleteMutation.variables : undefined,
    openCreate,
    openEdit,
    closeEditor,
    handleCreate: (payload: CreateServiceInput) => createMutation.mutate(payload),
    handleUpdate: (payload: UpdateServiceInput) => updateMutation.mutate(payload),
    handleToggleActive,
    handleDelete,
    refetch: () => void refetch(),
  };
}
