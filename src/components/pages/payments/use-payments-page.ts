"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { useRealtime } from "@/contexts/realtime-context";
import { PaymentsService } from "@/services/payments.service";
import { buildPaymentTabs } from "./payments.helper";
import type { PaymentLinkItem } from "./payments.types";
import { useOrganisation } from "@/contexts/organisation-context";
import { IntegrationsService } from "@/services/integrations.service";
import { useCallback, useEffect, useMemo, useState } from "react";
import { INTEGRATIONS_CACHE, INTEGRATIONS_QUERY_KEYS } from "@/components/pages/integrations";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DEFAULT_PAYMENT_PAGINATION, DEFAULT_PAYMENT_SUMMARY, PAYMENTS_QUERY_KEYS, PAYMENTS_TIMERS } from "./payments.constants";

export function usePaymentsPage() {
  const queryClient = useQueryClient();
  const { subscribe } = useRealtime();
  const { activeOrgId, activeOrg } = useOrganisation();
  const canViewPayments = hasPermission(activeOrg, PERMISSIONS.PAYMENTS_VIEW);

  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState("today");
  const [selectedEmployees, setSelectedEmployees] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [copiedId, setCopiedId] = useState("");
  const [resendingId, setResendingId] = useState("");
  const [resentId, setResentId] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, PAYMENTS_TIMERS.SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [search]);

  const { data: employees = [] } = useQuery({
    queryKey: INTEGRATIONS_QUERY_KEYS.members(activeOrgId),
    enabled: Boolean(activeOrgId && canViewPayments),
    staleTime: INTEGRATIONS_CACHE.STALE_TIME_MS,
    gcTime: INTEGRATIONS_CACHE.GC_TIME_MS,
    queryFn: () => IntegrationsService.getActiveMembers(activeOrgId!),
  });

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: PAYMENTS_QUERY_KEYS.list(
      activeOrgId,
      statusFilter,
      debouncedSearch,
      selectedDate,
      selectedEmployees,
      page,
      pageSize
    ),
    enabled: Boolean(activeOrgId && canViewPayments),
    placeholderData: keepPreviousData,
    queryFn: () =>
      PaymentsService.getPaymentLinks({
        organisationId: activeOrgId!,
        status: statusFilter,
        search: debouncedSearch,
        date: selectedDate,
        employees: selectedEmployees,
        page,
        pageSize,
      }),
  });

  useEffect(() => {
    return subscribe("PAYMENT_RECEIVED", () => {
      void queryClient.invalidateQueries({
        queryKey: PAYMENTS_QUERY_KEYS.lists(),
      });
    });
  }, [subscribe, queryClient]);

  const resendMutation = useMutation({
    mutationFn: async (item: PaymentLinkItem) => {
      if (!activeOrgId || item.paymentLinkAmount < 1) return;
      setResendingId(item.id);
      await PaymentsService.resendPaymentLink({
        leadId: item.id,
        organisationId: activeOrgId,
        amount: item.paymentLinkAmount,
        dealAmount: item.dealAmount,
        notifyCustomer: true,
      });
      return item.id;
    },
    onSuccess: (leadId) => {
      if (leadId) {
        setResentId(leadId);
        setTimeout(() => setResentId(""), PAYMENTS_TIMERS.RESENT_FEEDBACK_MS);
      }
      void queryClient.invalidateQueries({
        queryKey: PAYMENTS_QUERY_KEYS.lists(),
      });
    },
    onSettled: () => {
      setResendingId("");
    },
  });

  const handleCopy = useCallback(async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(""), PAYMENTS_TIMERS.COPY_FEEDBACK_MS);
    } catch {
      // Clipboard unavailable
    }
  }, []);

  const handleResend = useCallback(
    (item: PaymentLinkItem) => {
      resendMutation.mutate(item);
    },
    [resendMutation]
  );

  const summary = data?.summary ?? DEFAULT_PAYMENT_SUMMARY;
  const items = data?.items ?? [];
  const pagination = data?.pagination ?? DEFAULT_PAYMENT_PAGINATION;

  const handleStatusChange = useCallback((nextStatus: string) => {
    setStatusFilter(nextStatus);
    setPage(1);
  }, []);

  const handleDateChange = useCallback((nextDate: string) => {
    setSelectedDate(nextDate);
    setPage(1);
  }, []);

  const handleEmployeesChange = useCallback((nextEmployees: string[]) => {
    setSelectedEmployees(nextEmployees);
    setPage(1);
  }, []);

  const handlePageSizeChange = useCallback((nextSize: number) => {
    setPageSize(nextSize);
    setPage(1);
  }, []);

  const paymentTabs = useMemo(() => buildPaymentTabs(summary), [summary]);
  const hasActiveFilters = Boolean(
    statusFilter !== "all" ||
      selectedDate !== "all" ||
      selectedEmployees.length > 0 ||
      search.trim()
  );

  const resetFilters = useCallback(() => {
    setStatusFilter("all");
    setSelectedDate("all");
    setSelectedEmployees([]);
    setSearch("");
    setDebouncedSearch("");
    setPage(1);
  }, []);

  return {
    canViewPayments,
    summary,
    items,
    employees,
    pagination,
    paymentTabs,
    hasActiveFilters,
    resetFilters,
    statusFilter,
    setStatusFilter: handleStatusChange,
    selectedDate,
    setSelectedDate: handleDateChange,
    selectedEmployees,
    setSelectedEmployees: handleEmployeesChange,
    search,
    setSearch,
    setPage,
    setPageSize: handlePageSizeChange,
    isLoading,
    isRefreshing: isFetching,
    copiedId,
    resendingId,
    resentId,
    refetch: () => void refetch(),
    handleCopy,
    handleResend,
  };
}
