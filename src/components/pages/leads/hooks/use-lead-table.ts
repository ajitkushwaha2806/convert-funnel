"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { apiGet } from "@/lib/api-client";
import {
  AssignmentFilter,
  Lead,
  LeadApiResponse,
  LeadSource,
  LeadStatus,
  PaginationMeta,
  ServiceType,
  SortOrder,
} from "@/components/pages/leads/leads.types";
import {
  DEFAULT_COLUMNS,
  DEFAULT_PAGINATION,
  DEFAULT_SORT,
} from "../constants/lead-table.constants";

export function useLeadTable(organisationId?: string) {
  const [page, setPage] = useState<number>(DEFAULT_PAGINATION.page);
  const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGINATION.pageSize);
  const [searchInput, setSearchInput] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>(DEFAULT_SORT.sortBy);
  const [sortOrder, setSortOrder] = useState<SortOrder>(DEFAULT_SORT.sortOrder);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "all">("all");
  const [serviceFilters, setServiceFilters] = useState<ServiceType[]>([]);
  const [sourceFilter, setSourceFilter] = useState<LeadSource | "all">("all");
  const [assignmentFilter, setAssignmentFilter] = useState<AssignmentFilter>("all");
  const [assignedUserFilters, setAssignedUserFilters] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [duplicatesOnly, setDuplicatesOnly] = useState<boolean>(false);
  const [godownFilter, setGodownFilter] = useState<string>("all");
  const [fetchTrigger, setFetchTrigger] = useState<number>(0);

  const [data, setData] = useState<Lead[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    pageSize: 10,
    totalCount: 0,
    totalPages: 1,
    hasNextPage: false,
    hasPreviousPage: false,
  });
  const [summary, setSummary] = useState<LeadApiResponse["summary"] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [visibleColumnIds, setVisibleColumnIds] = useState<Set<string>>(
    () => new Set(DEFAULT_COLUMNS.filter((c) => c.defaultVisible !== false).map((c) => c.id))
  );

  const abortControllerRef = useRef<AbortController | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1); // Reset to page 1 on new search
    }, 300);

    return () => clearTimeout(handler);
  }, [searchInput]);

  // Fetch leads when query parameters change (wait until active organisation is loaded)
  useEffect(() => {
    if (!organisationId) {
      setIsLoading(true);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;
    setIsLoading(true);

    const queryParams: Record<string, string> = {
      page: String(page),
      pageSize: String(pageSize),
      sortBy,
      sortOrder,
    };

    if (organisationId) queryParams.organisationId = organisationId;
    if (debouncedSearch) queryParams.search = debouncedSearch;
    if (statusFilter !== "all") queryParams.status = statusFilter;
    if (serviceFilters.length > 0) queryParams.service = serviceFilters.join(",");
    if (sourceFilter !== "all") queryParams.source = sourceFilter;
    if (assignmentFilter !== "all") queryParams.assignment = assignmentFilter;
    if (assignedUserFilters.length > 0) {
      queryParams.assignedUser = assignedUserFilters.join(",");
    }
    if (selectedDate) queryParams.selectedDate = selectedDate;
    if (duplicatesOnly) queryParams.duplicates = "true";
    if (godownFilter && godownFilter !== "all") queryParams.godownId = godownFilter;

    const queryString = new URLSearchParams(queryParams).toString();

    async function loadData() {
      try {
        const result = await apiGet<LeadApiResponse>(`/api/leads?${queryString}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setData(result.leads || []);
        setPagination(result.pagination);
        setSummary(result.summary);
        setError(null);
      } catch (err: unknown) {
        const isCanceled =
          controller.signal.aborted ||
          (err instanceof Error && (err.name === "AbortError" || err.name === "CanceledError"));
        if (!isCanceled && err instanceof Error) {
          setError(err.message || "An unexpected error occurred");
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadData();

    return () => {
      controller.abort();
    };
  }, [
    page,
    pageSize,
    debouncedSearch,
    sortBy,
    sortOrder,
    statusFilter,
    serviceFilters,
    sourceFilter,
    assignmentFilter,
    assignedUserFilters,
    selectedDate,
    duplicatesOnly,
    godownFilter,
    fetchTrigger,
    organisationId,
  ]);

  const toggleSort = useCallback((columnKey: string) => {
    setIsLoading(true);
    setSortBy((currentSortBy) => {
      if (currentSortBy === columnKey) {
        setSortOrder((currentOrder) => (currentOrder === "asc" ? "desc" : "asc"));
        return currentSortBy;
      } else {
        setSortOrder("asc");
        return columnKey;
      }
    });
    setPage(1);
  }, []);

  const toggleRowSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleSelectAllCurrentPage = useCallback(() => {
    const currentPageIds = data.map((d) => d.id);
    const allSelected =
      currentPageIds.length > 0 &&
      currentPageIds.every((id) => selectedIds.has(id));

    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allSelected) {
        currentPageIds.forEach((id) => next.delete(id));
      } else {
        currentPageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  }, [data, selectedIds]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
  }, []);

  const toggleColumnVisibility = useCallback((columnId: string) => {
    setVisibleColumnIds((prev) => {
      const next = new Set(prev);
      if (next.has(columnId)) {
        if (next.size > 2) next.delete(columnId);
      } else {
        next.add(columnId);
      }
      return next;
    });
  }, []);

  const resetFilters = useCallback(() => {
    setIsLoading(true);
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setServiceFilters([]);
    setSourceFilter("all");
    setAssignmentFilter("all");
    setAssignedUserFilters([]);
    setSelectedDate("all");
    setDuplicatesOnly(false);
    setGodownFilter("all");
    setSortBy(DEFAULT_SORT.sortBy);
    setSortOrder(DEFAULT_SORT.sortOrder);
    setPage(1);
  }, []);

  const hasActiveFilters = useMemo(() => {
    return (
      searchInput !== "" ||
      statusFilter !== "all" ||
      serviceFilters.length > 0 ||
      sourceFilter !== "all" ||
      assignmentFilter !== "all" ||
      assignedUserFilters.length > 0 ||
      selectedDate !== "all" ||
      duplicatesOnly ||
      godownFilter !== "all"
    );
  }, [searchInput, statusFilter, serviceFilters, sourceFilter, assignmentFilter, assignedUserFilters, selectedDate, duplicatesOnly, godownFilter]);

  const allCurrentPageSelected = useMemo(() => {
    return (
      data.length > 0 && data.every((item) => selectedIds.has(item.id))
    );
  }, [data, selectedIds]);

  const someCurrentPageSelected = useMemo(() => {
    return (
      data.length > 0 &&
      data.some((item) => selectedIds.has(item.id)) &&
      !allCurrentPageSelected
    );
  }, [data, selectedIds, allCurrentPageSelected]);

  const handlePageChange = useCallback((newPage: number) => {
    setIsLoading(true);
    setPage(newPage);
  }, []);

  const handlePageSizeChange = useCallback((newPageSize: number) => {
    setIsLoading(true);
    setPageSize(newPageSize);
    setPage(1);
  }, []);

  const handleStatusFilterChange = useCallback((newStatus: LeadStatus | "all") => {
    setIsLoading(true);
    setStatusFilter(newStatus);
    setPage(1);
  }, []);

  const handleServiceFiltersChange = useCallback((newServices: ServiceType[]) => {
    setIsLoading(true);
    setServiceFilters(newServices);
    setPage(1);
  }, []);

  const handleSourceFilterChange = useCallback((newSource: LeadSource | "all") => {
    setIsLoading(true);
    setSourceFilter(newSource);
    setPage(1);
  }, []);

  const handleAssignmentFilterChange = useCallback((newAssignment: AssignmentFilter) => {
    setIsLoading(true);
    setAssignmentFilter(newAssignment);
    setPage(1);
  }, []);

  const handleAssignedUserFiltersChange = useCallback((newEmails: string[]) => {
    setIsLoading(true);
    setAssignedUserFilters(newEmails);
    setPage(1);
  }, []);

  // Update a single lead (optimistic + API)
  const updateLead = useCallback(async (id: string, updates: Partial<Lead>): Promise<Lead | null> => {
    let previousLead: Lead | undefined;

    // 1. Optimistic update
    setData((prev) => {
      previousLead = prev.find((item) => item.id === id);
      return prev.map((item) => (item.id === id ? { ...item, ...updates } : item));
    });

    // 2. Persist to API
    try {
      const response = await fetch("/api/leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, updates }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Server responded with ${response.status}`);
      }

      const updatedLead: Lead = await response.json();
      setData((prev) =>
        prev.map((item) => (item.id === id ? updatedLead : item))
      );

      // Refresh summary and active dates on server update
      setFetchTrigger((v) => v + 1);
      return updatedLead;
    } catch (err: unknown) {
      console.error("Failed to update lead on server:", err);
      // Revert optimistic update on failure
      if (previousLead) {
        setData((prev) =>
          prev.map((item) => (item.id === id ? previousLead! : item))
        );
      }
      return null;
    }
  }, []);

  // Delete a single lead (optimistic + API)
  const deleteLead = useCallback(async (id: string) => {
    // 1. Optimistic removal
    setData((prev) => prev.filter((item) => item.id !== id));

    // 2. Persist to API
    try {
      const response = await fetch(`/api/leads?id=${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete lead from server");
      }

      setFetchTrigger((v) => v + 1);
    } catch (err: unknown) {
      console.error("Failed to delete lead on server:", err);
    }
  }, []);

  const refetch = useCallback(() => {
    setIsLoading(true);
    setFetchTrigger((v) => v + 1);
  }, []);

  return {
    // Data & status
    data,
    pagination,
    summary,
    isLoading,
    error,
    // Search
    searchInput,
    setSearchInput,
    // Sorting
    sortBy,
    sortOrder,
    toggleSort,
    // Filters
    statusFilter,
    setStatusFilter: handleStatusFilterChange,
    serviceFilters,
    setServiceFilters: handleServiceFiltersChange,
    sourceFilter,
    setSourceFilter: handleSourceFilterChange,
    assignmentFilter,
    setAssignmentFilter: handleAssignmentFilterChange,
    assignedUserFilters,
    setAssignedUserFilters: handleAssignedUserFiltersChange,
    selectedDate,
    setSelectedDate: (d: string) => {
      setIsLoading(true);
      setSelectedDate(d);
      setPage(1);
    },
    duplicatesOnly,
    setDuplicatesOnly: (v: boolean) => {
      setIsLoading(true);
      setDuplicatesOnly(v);
      setPage(1);
    },
    godownFilter,
    setGodownFilter: (g: string) => {
      setIsLoading(true);
      setGodownFilter(g);
      setPage(1);
    },
    hasActiveFilters,
    resetFilters,
    // Pagination
    page,
    setPage: handlePageChange,
    pageSize,
    setPageSize: handlePageSizeChange,
    // Selection
    selectedIds,
    toggleRowSelection,
    toggleSelectAllCurrentPage,
    clearSelection,
    allCurrentPageSelected,
    someCurrentPageSelected,
    // Columns
    visibleColumnIds,
    toggleColumnVisibility,
    // Actions & updates
    updateLead,
    deleteLead,
    refetch,
  };
}
