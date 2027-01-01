"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { MySalesService } from "@/services/my-sales.service";
import { useOrganisation } from "@/contexts/organisation-context";
import { useCallback, useEffect, useMemo, useState } from "react";
import { paginateItems } from "@/components/pages/members/members.helper";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MY_SALES_CACHE, MY_SALES_COPY, MY_SALES_QUERY_KEYS } from "./my-sales.constants";
import type { MySalesToastMessage, ToggleWorkDoneInput, UpdateSalePaymentInput } from "./my-sales.types";
import type { CustomerLifecycleStatus, MySalesAnalyticsData, MySalesCustomerItem, ServiceType } from "@/components/pages/leads/leads.types";
import { derivePaymentStatus, filterMySalesCustomers, recomputeMySalesSummary } from "./my-sales.helper";

const EMPTY_SUMMARY: MySalesAnalyticsData["summary"] = {
  totalLeads: 0,
  convertedCount: 0,
  conversionRate: 0,
  inDiscussionCount: 0,
  notConnectedCount: 0,
  notInterestedCount: 0,
  totalSales: 0,
  totalReceived: 0,
  totalPending: 0,
  avgDealSize: 0,
};

export function useMySalesPage() {
  const queryClient = useQueryClient();
  const { activeOrg, activeOrgId } = useOrganisation();
  const canEditLeads = hasPermission(activeOrg, PERMISSIONS.LEADS_EDIT);

  const [timeRange, setTimeRange] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState<ServiceType | "all">("all");
  const [selectedCustomerStatus, setSelectedCustomerStatus] = useState<
    CustomerLifecycleStatus | "all"
  >("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [editingCustomer, setEditingCustomer] = useState<MySalesCustomerItem | null>(null);
  const [toast, setToast] = useState<MySalesToastMessage | null>(null);

  const queryKey = MY_SALES_QUERY_KEYS.byOrgAndRange(activeOrgId, timeRange);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), MY_SALES_CACHE.TOAST_TIMEOUT_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey,
    staleTime: MY_SALES_CACHE.STALE_TIME_MS,
    queryFn: () =>
      MySalesService.getMySales({
        organisationId: activeOrgId,
        timeRange,
      }),
  });

  const paymentMutation = useMutation({
    mutationFn: (payload: UpdateSalePaymentInput) =>
      MySalesService.updatePaymentAndStatus(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<MySalesAnalyticsData>(queryKey);
      if (prev) {
        const nextCustomers = prev.convertedCustomers.map((c) => {
          if (c.id !== payload.id) return c;
          const dealAmount = Math.max(0, Number(payload.dealAmount) || 0);
          const receivedAmount = Math.max(0, Number(payload.receivedAmount) || 0);
          const pendingAmount = Math.max(0, dealAmount - receivedAmount);
          return {
            ...c,
            dealAmount,
            receivedAmount,
            pendingAmount,
            paymentDueDate: payload.paymentDueDate || undefined,
            ...(payload.convertedAt ? { convertedAt: payload.convertedAt } : {}),
            ...(payload.completedServices !== undefined
              ? { completedServices: payload.completedServices }
              : {}),
            ...(payload.customerStatus !== undefined
              ? { customerStatus: payload.customerStatus }
              : {}),
            ...(payload.customerStatusNote !== undefined
              ? { customerStatusNote: payload.customerStatusNote }
              : {}),
            paymentStatus: derivePaymentStatus(dealAmount, receivedAmount),
            workDone: payload.workDone,
          };
        });
        queryClient.setQueryData<MySalesAnalyticsData>(queryKey, {
          ...prev,
          convertedCustomers: nextCustomers,
          summary: recomputeMySalesSummary(prev.summary, nextCustomers),
        });
      }
      return { prev };
    },
    onSuccess: () => {
      setEditingCustomer(null);
      showToast("success", MY_SALES_COPY.TOAST_PAYMENT_UPDATED);
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
      showToast("error", err.message || MY_SALES_COPY.TOAST_UPDATE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: MY_SALES_QUERY_KEYS.all });
    },
  });

  const workDoneMutation = useMutation({
    mutationFn: (payload: ToggleWorkDoneInput) =>
      MySalesService.toggleWorkDone(payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData<MySalesAnalyticsData>(queryKey);
      if (prev) {
        queryClient.setQueryData<MySalesAnalyticsData>(queryKey, {
          ...prev,
          convertedCustomers: prev.convertedCustomers.map((c) => {
            if (c.id !== payload.id) return c;
            const currentLifecycle = c.customerStatus || "active";
            const nextLifecycle = payload.workDone
              ? "completed"
              : currentLifecycle === "completed"
              ? "active"
              : currentLifecycle;
            return {
              ...c,
              workDone: payload.workDone,
              completedServices: payload.workDone ? [...c.services] : [],
              customerStatus: nextLifecycle,
            };
          }),
        });
      }
      return { prev };
    },
    onSuccess: (_res, payload) => {
      showToast(
        "success",
        payload.workDone ? MY_SALES_COPY.TOAST_WORK_DONE : MY_SALES_COPY.TOAST_WORK_REOPENED
      );
    },
    onError: (err: Error, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
      showToast("error", err.message || MY_SALES_COPY.TOAST_UPDATE_ERROR);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: MY_SALES_QUERY_KEYS.all });
    },
  });

  const summary = data?.summary ?? EMPTY_SUMMARY;
  const serviceBreakdown = useMemo(
    () => data?.serviceBreakdown ?? [],
    [data?.serviceBreakdown]
  );
  const convertedCustomers = useMemo(
    () => data?.convertedCustomers ?? [],
    [data?.convertedCustomers]
  );

  const statusCounts = useMemo(() => {
    const counts: Record<CustomerLifecycleStatus | "all", number> = {
      all: convertedCustomers.length,
      active: 0,
      completed: 0,
      inactive: 0,
      not_responding: 0,
      dropped_off: 0,
    };
    for (const c of convertedCustomers) {
      const s = c.customerStatus || "active";
      counts[s] = (counts[s] || 0) + 1;
    }
    return counts;
  }, [convertedCustomers]);

  const filteredCustomers = useMemo(
    () =>
      filterMySalesCustomers(
        convertedCustomers,
        search,
        selectedService,
        selectedCustomerStatus
      ),
    [convertedCustomers, search, selectedService, selectedCustomerStatus]
  );

  const { pagedItems, pagination } = useMemo(
    () => paginateItems(filteredCustomers, page, pageSize),
    [filteredCustomers, page, pageSize]
  );

  const handleTimeRangeChange = useCallback((next: string) => {
    setTimeRange(next);
    setSelectedService("all");
    setPage(1);
  }, []);

  const handleServiceSelect = useCallback((service: ServiceType | "all") => {
    setSelectedService(service);
    setPage(1);
  }, []);

  const handleCustomerStatusSelect = useCallback(
    (status: CustomerLifecycleStatus | "all") => {
      setSelectedCustomerStatus(status);
      setPage(1);
    },
    []
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
  }, []);

  const handlePageSizeChange = useCallback((nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setSearch("");
    setSelectedService("all");
    setSelectedCustomerStatus("all");
    setPage(1);
  }, []);

  const handleSavePayment = useCallback(
    (payload: UpdateSalePaymentInput) => {
      paymentMutation.mutate(payload);
    },
    [paymentMutation]
  );

  const handleToggleWorkDone = useCallback(
    (item: MySalesCustomerItem) => {
      workDoneMutation.mutate({
        id: item.id,
        organisationId: activeOrgId,
        workDone: !item.workDone,
      });
    },
    [activeOrgId, workDoneMutation]
  );

  const hasLocalFilters = Boolean(
    search.trim() || selectedService !== "all" || selectedCustomerStatus !== "all"
  );

  return {
    activeOrgId,
    canEditLeads,
    timeRange,
    search,
    selectedService,
    selectedCustomerStatus,
    statusCounts,
    hasLocalFilters,
    summary,
    serviceBreakdown,
    availableDates: data?.availableDates,
    pagedItems,
    pagination,
    isLoading,
    isFetching,
    error,
    toast,
    editingCustomer,
    setEditingCustomer,
    isSavingPayment: paymentMutation.isPending,
    togglingWorkDoneId: workDoneMutation.isPending ? workDoneMutation.variables?.id : undefined,
    handleTimeRangeChange,
    handleServiceSelect,
    handleCustomerStatusSelect,
    handleSearchChange,
    handlePageSizeChange,
    setPage,
    resetFilters,
    handleSavePayment,
    handleToggleWorkDone,
    refetch: () => void refetch(),
  };
}
