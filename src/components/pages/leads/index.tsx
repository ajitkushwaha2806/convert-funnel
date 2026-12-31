"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import { useRealtime } from "@/contexts/realtime-context";
import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEFAULT_COLUMNS, QUICK_STATUS_TABS, SERVICES_CONFIG, formatINR } from "./constants/lead-table.constants";
import { SOURCE_LABELS } from "@/constants/lead.constants";
import { CalendarDays, Check, CheckCircle2, ListFilter, MessagesSquare, PhoneCall, RotateCcw, Search, Users } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { MemberMultiSelector } from "@/components/ui/member-multi-selector";
import { MobileLeadCard } from "./components/mobile-lead-card";
import { useLeadTable } from "./hooks/use-lead-table";
import { LeadTableHeaderCell } from "./components/lead-table-header-cell";
import {
  AssignableMember,
  LeadActionsCell,
  LeadAssignCell,
  LeadContactCell,
  LeadDateCell,
  LeadDealAmountCell,
  LeadDueDateCell,
  LeadReassignWarningBanner,
  LeadPaymentCell,
  LeadRemarkCell,
  LeadServicesCell,
  LeadSourceCell,
  LeadStatusCell,
  MemberAvatar,
  StatusSolidIcon,
} from "./components/lead-table-cell-renderers";
import { LeadTableActionButtons, LeadTableSearchAndService, LeadTableToolbar } from "./components/lead-table-toolbar";
import { LeadTablePagination } from "./components/lead-table-pagination";
import { ImportLeadsSheet } from "./components/import-leads-sheet";
import { AssignNextModal } from "./components/assign-next-modal";
import { LeadTableEmpty } from "./components/lead-table-empty";
import { LeadTableLoading } from "./components/lead-table-loading";
import { ConvertedModal } from "./components/converted-modal";
import { NotInterestedModal } from "./components/not-interested-modal";
import { NotConnectedModal } from "./components/not-connected-modal";
import { InDiscussionModal } from "./components/in-discussion-modal";
import { CallAgainModal } from "./components/call-again-modal";
import { triggerLeadCall } from "@/lib/dial-lead";
import { convertLeadsToCSV, downloadFile } from "@/helpers/export.helper";
import { LeadHistoryModal } from "./components/lead-history-modal";
import { EditLeadModal } from "./components/edit-lead-modal";
import { LeadDetailSheet } from "./components/lead-detail-sheet";
import { DateStripBar } from "@/components/global";
import { Lead, LeadApiResponse, LeadSource, LeadStatus, ServiceType } from "@/components/pages/leads/leads.types";
import { useOrganisation } from "@/contexts/organisation-context";

interface LeadTableProps {
  onLeadAction?: (action: string, lead: Lead) => void;
  refreshTrigger?: number;
  onSummaryChange?: (summary: LeadApiResponse["summary"]) => void;
  onAddLead?: () => void;
}

export function LeadTable({ onLeadAction, refreshTrigger, onSummaryChange, onAddLead }: LeadTableProps) {
  const { activeOrgId, activeOrg } = useOrganisation();
  const { subscribe } = useRealtime();
  const isAdmin = hasPermission(activeOrg, PERMISSIONS.LEADS_VIEW_ALL);
  const canAssignLeads = hasPermission(activeOrg, PERMISSIONS.LEADS_ASSIGN);
  const canEditLeads = hasPermission(activeOrg, PERMISSIONS.LEADS_EDIT);
  const {
    data,
    pagination,
    summary,
    isLoading,
    error,
    searchInput,
    setSearchInput,
    sortBy,
    sortOrder,
    toggleSort,
    statusFilter,
    setStatusFilter,
    serviceFilters,
    setServiceFilters,
    sourceFilter,
    setSourceFilter,
    assignmentFilter,
    setAssignmentFilter,
    assignedUserFilters,
    setAssignedUserFilters,
    selectedDate,
    setSelectedDate,
    duplicatesOnly,
    setDuplicatesOnly,
    godownFilter,
    setGodownFilter,
    hasActiveFilters,
    resetFilters,
    setPage,
    pageSize,
    setPageSize,
    selectedIds,
    toggleRowSelection,
    toggleSelectAllCurrentPage,
    clearSelection,
    allCurrentPageSelected,
    someCurrentPageSelected,
    visibleColumnIds,
    toggleColumnVisibility,
    updateLead,
    deleteLead,
    refetch,
  } = useLeadTable(activeOrgId);

  // Modals state
  const [activeModalLead, setActiveModalLead] = useState<Lead | null>(null);
  const [isConvertedModalOpen, setIsConvertedModalOpen] = useState(false);
  const [isNotInterestedModalOpen, setIsNotInterestedModalOpen] = useState(false);
  const [isNotConnectedModalOpen, setIsNotConnectedModalOpen] = useState(false);
  const [isCallAgainModalOpen, setIsCallAgainModalOpen] = useState(false);
  const [isInDiscussionModalOpen, setIsInDiscussionModalOpen] = useState(false);
  const [activeHistoryLead, setActiveHistoryLead] = useState<Lead | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [expandedMobileLeadId, setExpandedMobileLeadId] = useState<string | null>(null);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const [mobileMemberQuery, setMobileMemberQuery] = useState("");
  const [isAssignNextOpen, setIsAssignNextOpen] = useState(false);
  const [activeEditLead, setActiveEditLead] = useState<Lead | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeDetailLead, setActiveDetailLead] = useState<Lead | null>(null);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);
  const [isImportSheetOpen, setIsImportSheetOpen] = useState(false);

  const handleDialLead = (lead: Lead) => {
    void triggerLeadCall({
      leadId: lead.id,
      phone: lead.phone,
      restaurantName: lead.restaurantName || lead.name,
      organisationId: activeOrgId || lead.organisationId,
    });
  };

  useEffect(() => {
    if (refreshTrigger) {
      refetch();
    }
  }, [refreshTrigger, refetch]);

  useEffect(() => {
    const unsub = subscribe("LEAD_CALL_UPDATED", () => refetch());
    const onCallCompleted = () => refetch();
    window.addEventListener("leadio:call-completed", onCallCompleted);
    return () => {
      unsub();
      window.removeEventListener("leadio:call-completed", onCallCompleted);
    };
  }, [subscribe, refetch]);

  useEffect(() => {
    if (summary) {
      onSummaryChange?.(summary);
    }
  }, [summary, onSummaryChange]);

  const handleRowClick = (lead: Lead) => {
    setActiveDetailLead(lead);
    setIsDetailSheetOpen(true);
  };

  const handleUpdateLeadFromSheet = async (id: string, updates: Partial<Lead>) => {
    const updated = await updateLead(id, updates);
    if (updated) {
      setActiveDetailLead(updated);
      onLeadAction?.("step_update", updated);
    } else {
      setActiveDetailLead((prev) => (prev && prev.id === id ? { ...prev, ...updates } : prev));
      onLeadAction?.("step_update", { id, ...updates } as Lead);
    }
  };

  const activeColumns = useMemo(() => {
    return DEFAULT_COLUMNS.filter((col) => {
      if ((col.id === "source" || col.id === "createdAt") && !isAdmin) {
        return false;
      }
      if (col.id === "assignedTo" && !isAdmin && !canAssignLeads) {
        return false;
      }
      if (col.id === "select" || col.id === "actions") return true;
      return visibleColumnIds.has(col.id);
    });
  }, [visibleColumnIds, isAdmin, canAssignLeads]);

  const [assignableMembers, setAssignableMembers] = useState<AssignableMember[]>([]);

  useEffect(() => {
    if (!activeOrgId) {
      setAssignableMembers([]);
      return;
    }
    let cancelled = false;
    fetch(`/api/organisations/members?organisationId=${encodeURIComponent(activeOrgId)}&assignable=true`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.members) return;
        const active = (json.members as Array<{ id: string; name: string; email: string; avatar?: string; status: string }>)
          .filter((m) => m.status === "Active")
          .map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            avatar: m.avatar || "",
            initials: m.name
              .split(" ")
              .map((p) => p[0])
              .join("")
              .toUpperCase()
              .slice(0, 2) || "M",
          }));
        setAssignableMembers(active);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [activeOrgId, isAdmin]);

  const handleAssignLead = async (lead: Lead, member: AssignableMember) => {
    await updateLead(lead.id, { assignedTo: member });
  };

  const handleBulkAssign = async (members: AssignableMember[]) => {
    if (selectedIds.size === 0 || members.length === 0) return;
    try {
      const res = await fetch("/api/leads/batch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          assignees: members,
        }),
      });
      if (res.ok) {
        clearSelection();
        refetch();
      }
    } catch (err) {
      console.error("Bulk assign error:", err);
    }
  };

  const handleBulkBlank = async () => {
    if (selectedIds.size === 0) return;
    try {
      const res = await fetch("/api/leads/batch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: Array.from(selectedIds),
          action: "blank",
        }),
      });
      if (res.ok) {
        clearSelection();
        refetch();
      }
    } catch (err) {
      console.error("Bulk blank error:", err);
    }
  };

  const handleStatusChangeRequest = (newStatus: LeadStatus, lead: Lead) => {
    if (newStatus === "converted") {
      setActiveModalLead(lead);
      setIsConvertedModalOpen(true);
    } else if (newStatus === "not_interested") {
      setActiveModalLead(lead);
      setIsNotInterestedModalOpen(true);
    } else if (newStatus === "not_connected") {
      setActiveModalLead(lead);
      setIsNotConnectedModalOpen(true);
    } else if (newStatus === "call_again") {
      setActiveModalLead(lead);
      setIsCallAgainModalOpen(true);
    } else if (newStatus === "in_discussion") {
      setActiveModalLead(lead);
      setIsInDiscussionModalOpen(true);
    } else {
      updateLead(lead.id, { status: newStatus });
      onLeadAction?.("status_change", { ...lead, status: newStatus });
    }
  };

  const handleLeadAction = (action: string, lead: Lead) => {
    if (action === "edit") {
      setActiveEditLead(lead);
      setIsEditModalOpen(true);
      onLeadAction?.(action, lead);
    } else if (action === "view") {
      setActiveDetailLead(lead);
      setIsDetailSheetOpen(true);
      onLeadAction?.(action, lead);
    } else if (action === "delete") {
      deleteLead(lead.id);
      onLeadAction?.(action, lead);
    } else if (action === "convert") {
      setActiveModalLead(lead);
      setIsConvertedModalOpen(true);
    } else if (action === "not_interested") {
      setActiveModalLead(lead);
      setIsNotInterestedModalOpen(true);
    } else if (action === "not_connected") {
      setActiveModalLead(lead);
      setIsNotConnectedModalOpen(true);
    } else if (action === "call_again") {
      setActiveModalLead(lead);
      setIsCallAgainModalOpen(true);
    } else if (action === "in_discussion") {
      setActiveModalLead(lead);
      setIsInDiscussionModalOpen(true);
    } else if (action === "blank") {
      fetch("/api/leads/batch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ids: [lead.id],
          action: "blank",
        }),
      })
        .then((res) => {
          if (res.ok) refetch();
        })
        .catch((err) => console.error("Blank lead error:", err));
    } else if (action === "toggle_work_done") {
      const nextWorkDone = !lead.workDone;
      updateLead(lead.id, { workDone: nextWorkDone }).then((updated) => {
        if (updated && activeDetailLead?.id === lead.id) {
          setActiveDetailLead(updated);
        }
        onLeadAction?.(action, (updated || { ...lead, workDone: nextWorkDone }) as Lead);
      });
    } else if (action === "history") {
      if (!isAdmin) return;
      setActiveHistoryLead(lead);
      setIsHistoryModalOpen(true);
      onLeadAction?.(action, lead);
    } else {
      onLeadAction?.(action, lead);
    }
  };

  const handleConfirmConverted = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("converted", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleConfirmNotInterested = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("not_interested", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleConfirmCallAgain = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("status_change", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleConfirmNotConnected = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("not_connected", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleConfirmInDiscussion = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("status_change", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleSaveLeadEdit = async (updates: Partial<Lead>) => {
    if (activeEditLead) {
      const updated = await updateLead(activeEditLead.id, updates);
      if (updated) {
        setActiveEditLead(updated);
        if (activeDetailLead?.id === activeEditLead.id) {
          setActiveDetailLead(updated);
        }
      }
      onLeadAction?.("edit", (updated || { ...activeEditLead, ...updates }) as Lead);
    }
  };

  const handleExport = async (target: "selected" | "current" | "all", format: "csv" | "json") => {
    try {
      let exportLeads: Lead[] = [];

      if (target === "selected") {
        exportLeads = data.filter((lead) => selectedIds.has(lead.id));
      } else if (target === "current") {
        exportLeads = data;
      } else if (target === "all") {
        // Fetch all matching leads from backend (up to 10000 records)
        const queryParams: Record<string, string> = {
          export: "true",
          pageSize: "10000",
          page: "1",
          sortBy,
          sortOrder,
        };
        if (searchInput) queryParams.search = searchInput;
        if (statusFilter !== "all") queryParams.status = statusFilter;
        if (serviceFilters.length > 0) queryParams.service = serviceFilters.join(",");
        if (sourceFilter !== "all") queryParams.source = sourceFilter;
        if (assignmentFilter !== "all") queryParams.assignment = assignmentFilter;
        if (assignedUserFilters.length > 0) {
          queryParams.assignedUser = assignedUserFilters.join(",");
        }
        if (selectedDate) queryParams.selectedDate = selectedDate;
        if (activeOrgId) queryParams.organisationId = activeOrgId;

        const qs = new URLSearchParams(queryParams).toString();
        const res = await fetch(`/api/leads?${qs}`);
        if (res.ok) {
          const json = await res.json();
          exportLeads = json.leads || data;
        } else {
          exportLeads = data;
        }
      }

      if (exportLeads.length === 0) {
        exportLeads = data;
      }

      const dateStr = new Date().toISOString().slice(0, 10);
      const filename = `leadio-${target}-leads-${dateStr}.${format}`;

      if (format === "csv") {
        const csvContent = convertLeadsToCSV(exportLeads);
        downloadFile(csvContent, filename, "csv");
      } else {
        const jsonContent = JSON.stringify(exportLeads, null, 2);
        downloadFile(jsonContent, filename, "json");
      }
    } catch (err) {
      console.error("Export leads error:", err);
    }
  };

  const totalLeadsCount = summary?.totalCount ?? 0;
  const newLeadsCount = summary?.statusCounts?.new ?? 0;
  const notConnectedCount = summary?.statusCounts?.not_connected ?? 0;
  const inDiscussionCount = summary?.statusCounts?.in_discussion ?? 0;
  const convertedCount = summary?.statusCounts?.converted ?? 0;
  const notInterestedCount = summary?.statusCounts?.not_interested ?? 0;
  const callsDoneCount = Math.max(0, totalLeadsCount - newLeadsCount);
  const connectedCount = inDiscussionCount + convertedCount + notInterestedCount;
  const showCardSkeleton = isLoading && !summary;

  const todayObj = new Date();
  const yestObj = new Date(todayObj);
  yestObj.setDate(yestObj.getDate() - 1);
  const weekStartObj = new Date(todayObj);
  weekStartObj.setDate(weekStartObj.getDate() - 6);
  const toIso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  const yesterdayIso = toIso(yestObj);
  const thisWeekRange = `${toIso(weekStartObj)}..${toIso(todayObj)}`;

  return (
    <>
      {/* Mobile Search, Segmented Date Strip & KPI/Call Card (< md) */}
      <div className="flex md:hidden flex-col gap-2.5 mb-3">
        {/* Search + Filter */}
        <div className="flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Name, phone or city"
              className="w-full h-11 py-2.5 px-3.5 rounded-md border border-slate-200/90 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-900 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-primary focus:ring-2 focus:ring-primary/15"
            />
          </div>
          <button
            type="button"
            onClick={() => setIsMobileFilterOpen(true)}
            aria-label="Open filters"
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md border transition-colors cursor-pointer ${
              hasActiveFilters
                ? "border-primary bg-primary/10 text-primary"
                : "border-slate-200/90 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-900 text-slate-700 dark:text-zinc-200"
            }`}
          >
            <ListFilter className="h-4 w-4" />
            {hasActiveFilters && (
              <span className="absolute top-2 right-2 size-1.5 rounded-full bg-primary" />
            )}
          </button>
        </div>

        {/* Segmented Date Strip: Today | Yesterday | This week | Calendar */}
        <div className="grid grid-cols-[1fr_1fr_1fr_auto] items-center gap-1 p-1 rounded-md border border-slate-200/70 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-900/80">
          {[
            { label: "Today", value: "today" },
            { label: "Yesterday", value: yesterdayIso },
            { label: "This week", value: thisWeekRange },
          ].map((item) => {
            const isActive = selectedDate === item.value;
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setSelectedDate(item.value);
                  setPage(1);
                }}
                className={`h-9 rounded-sm text-xs transition-all cursor-pointer ${
                  isActive
                    ? "bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-primary font-bold shadow-2xs"
                    : "text-slate-600 dark:text-zinc-400 font-medium hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pl-1 border-l border-slate-200/70 dark:border-zinc-800">
            <DateStripBar
              selectedDate={selectedDate}
              onSelectDate={(d) => {
                setSelectedDate(d);
                setPage(1);
              }}
              availableDates={summary?.availableDates}
              embedded
              iconOnly
            />
          </div>
        </div>

        {/* 4-Column KPI Summary + Full-Width Start Calling Card */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/75 dark:bg-zinc-900/70 p-3.5 space-y-3.5">
          <div className="grid grid-cols-4 gap-1 text-center">
            <div className="flex flex-col items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary/10 text-primary">
                <Users className="h-4 w-4" />
              </span>
              <span className="mt-1.5 text-lg font-bold text-slate-900 dark:text-zinc-100 tabular-nums leading-none">
                {showCardSkeleton ? "–" : totalLeadsCount}
              </span>
              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Leads
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400">
                <PhoneCall className="h-4 w-4" />
              </span>
              <span className="mt-1.5 text-lg font-bold text-slate-900 dark:text-zinc-100 tabular-nums leading-none">
                {showCardSkeleton ? "–" : callsDoneCount}
              </span>
              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Calls done
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400">
                <MessagesSquare className="h-4 w-4" />
              </span>
              <span className="mt-1.5 text-lg font-bold text-slate-900 dark:text-zinc-100 tabular-nums leading-none">
                {showCardSkeleton ? "–" : connectedCount}
              </span>
              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Connected
              </span>
            </div>

            <div className="flex flex-col items-center">
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                <Check className="h-4 w-4" />
              </span>
              <span className="mt-1.5 text-lg font-bold text-slate-900 dark:text-zinc-100 tabular-nums leading-none">
                {showCardSkeleton ? "–" : convertedCount}
              </span>
              <span className="mt-1 text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                Converted
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Filters Bottom Sheet */}
      <Sheet
        open={isMobileFilterOpen}
        onOpenChange={(next) => {
          setIsMobileFilterOpen(next);
          if (!next) setMobileMemberQuery("");
        }}
      >
        <SheetContent
          side="right"
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="!inset-0 !w-full !max-w-none h-dvh p-0 rounded-none border-0 flex flex-col bg-white dark:bg-zinc-950"
        >
          <SheetHeader className="px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 text-left shrink-0">
            <div className="flex items-center gap-2.5 pr-8">
              <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary/10 text-primary">
                <ListFilter className="h-4 w-4" />
              </div>
              <SheetTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">
                Filters
              </SheetTitle>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 focus:outline-none">
            {/* Services (Multi-select) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Services
                </span>
                {serviceFilters.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setServiceFilters([])}
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    Clear ({serviceFilters.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SERVICES_CONFIG) as ServiceType[]).map((svcKey) => {
                  const cfg = SERVICES_CONFIG[svcKey];
                  const isActive = serviceFilters.includes(svcKey);
                  return (
                    <button
                      key={svcKey}
                      type="button"
                      onClick={() => {
                        setServiceFilters(
                          isActive
                            ? serviceFilters.filter((s) => s !== svcKey)
                            : [...serviceFilters, svcKey]
                        );
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                        isActive
                          ? "border-primary bg-primary/10 text-primary font-semibold"
                          : "border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-50"
                      }`}
                    >
                      {isActive && <Check className="h-3 w-3 shrink-0" />}
                      <span>{cfg.short || cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Source */}
            <div className="space-y-2.5">
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 block">
                Source
              </span>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(SOURCE_LABELS) as LeadSource[]).map((srcKey) => {
                  const isActive = sourceFilter === srcKey;
                  return (
                    <button
                      key={srcKey}
                      type="button"
                      onClick={() => setSourceFilter(isActive ? "all" : srcKey)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium transition-colors cursor-pointer focus:outline-none ${
                        isActive
                          ? "border-primary bg-primary/10 text-primary font-semibold"
                          : "border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-50"
                      }`}
                    >
                      {isActive && <Check className="h-3 w-3 shrink-0" />}
                      <span>{SOURCE_LABELS[srcKey]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Assignment Status (Admin only) */}
            {(isAdmin || canAssignLeads) && (
              <div className="space-y-2.5">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 block">
                  Assignment
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/90 dark:bg-zinc-950/50">
                  {[
                    { key: "all" as const, label: "All" },
                    { key: "assigned" as const, label: "Assigned" },
                    { key: "unassigned" as const, label: "Unassigned" },
                  ].map((opt) => {
                    const isActive = assignmentFilter === opt.key;
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAssignmentFilter(opt.key)}
                        className={`h-8 rounded-sm text-xs transition-all cursor-pointer focus:outline-none ${
                          isActive
                            ? "bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-primary font-bold shadow-2xs"
                            : "text-slate-600 dark:text-zinc-400 font-medium"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Team Members Multi-Select (Admin only) */}
            {(isAdmin || canAssignLeads) && assignableMembers.length > 0 && (
              <MemberMultiSelector
                label="Team Members"
                members={assignableMembers.map((m) => ({
                  id: m.email,
                  name: m.name,
                  email: m.email,
                  avatar: m.avatar,
                  initials: m.initials,
                }))}
                selectedIds={assignedUserFilters}
                onChange={setAssignedUserFilters}
                maxHeightClassName="max-h-64"
              />
            )}

            {/* Quick Utility Actions: Refresh | Import | Export | Assign N */}
            <div className="grid grid-cols-3 pt-3 border-t border-slate-100 dark:border-zinc-800 text-center">
              <button
                type="button"
                onClick={() => {
                  refetch();
                  setIsMobileFilterOpen(false);
                }}
                className="py-2 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Refresh
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileFilterOpen(false);
                  setIsImportSheetOpen(true);
                }}
                className="py-2 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Import
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMobileFilterOpen(false);
                  handleExport("current", "csv");
                }}
                className="py-2 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                Export
              </button>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setIsMobileFilterOpen(false);
                  setIsAssignNextOpen(true);
                }}
                className="w-full h-10 rounded-md border border-primary/30 bg-primary/5 text-primary text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Users className="h-3.5 w-3.5" />
                <span>Assign Next N Unassigned Leads</span>
              </button>
            )}
          </div>

          {/* Bottom Footer: Clear all | Apply filters (50% each) */}
          <div className="px-4 py-4 border-t border-slate-100 dark:border-zinc-800 grid grid-cols-2 gap-3 bg-white dark:bg-zinc-900 shrink-0">
            <button
              type="button"
              onClick={() => {
                resetFilters();
                setMobileMemberQuery("");
                setIsMobileFilterOpen(false);
              }}
              className="h-12 py-3 px-4 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-800 dark:text-zinc-200 hover:bg-slate-50 flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
              <span>Clear all</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMobileFilterOpen(false)}
              className="h-12 py-3 px-4 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold shadow-2xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>Apply filters</span>
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Desktop Top Filter Header (>= md) */}
      <div className="hidden md:flex flex-col lg:flex-row lg:items-center justify-between gap-2 px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <LeadTableSearchAndService
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          serviceFilters={serviceFilters}
          onServicesChange={setServiceFilters}
          sourceFilter={sourceFilter}
          onSourceChange={setSourceFilter}
          assignmentFilter={assignmentFilter}
          onAssignmentChange={isAdmin || canAssignLeads ? setAssignmentFilter : undefined}
          assignableMembers={assignableMembers}
          assignedUserFilters={assignedUserFilters}
          duplicatesOnly={duplicatesOnly}
          onDuplicatesChange={setDuplicatesOnly}
          godowns={isAdmin ? summary?.godowns || [] : []}
          godownFilter={godownFilter}
          onGodownChange={isAdmin ? setGodownFilter : undefined}
          onAssignedUsersChange={
            isAdmin || canAssignLeads ? setAssignedUserFilters : undefined
          }
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
        />
        <div className="flex items-center justify-between lg:justify-end gap-1.5 w-full lg:w-auto pt-2 lg:pt-0 border-t lg:border-t-0 border-slate-100 dark:border-zinc-800 overflow-x-auto scrollbar-none shrink-0">
          <LeadTableActionButtons
            visibleColumnIds={visibleColumnIds}
            onToggleColumn={toggleColumnVisibility}
            isLoading={isLoading}
            onRefresh={refetch}
            selectedCount={selectedIds.size}
            isAdmin={isAdmin}
            canAssign={canAssignLeads}
            onExport={handleExport}
            onImport={() => setIsImportSheetOpen(true)}
            onOpenAssignNext={
              canAssignLeads ? () => setIsAssignNextOpen(true) : undefined
            }
          />
          <DateStripBar
            selectedDate={selectedDate}
            onSelectDate={(d) => {
              setSelectedDate(d);
              setPage(1);
            }}
            availableDates={summary?.availableDates}
            embedded
          />
        </div>
      </div>

      {/* Summary KPI Cards (Desktop >= md) */}
      <div className="hidden md:grid grid-cols-2 lg:grid-cols-4 gap-2.5 p-3 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
        <div className="rounded-sm border border-primary/20 bg-primary/[0.04] dark:bg-primary/10 dark:border-primary/25 p-3.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Total Leads
            </span>
            <div className="mt-1.5 text-2xl font-extrabold text-slate-900 dark:text-zinc-100 tabular-nums leading-none">
              {showCardSkeleton ? (
                <div className="h-7 w-12 rounded-sm bg-primary/15 animate-pulse" />
              ) : (
                totalLeadsCount
              )}
            </div>
          </div>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary/15 text-primary">
            <Users className="size-4" />
          </div>
        </div>

        <div className="rounded-sm border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/60 dark:bg-sky-950/25 p-3.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Calls Done
            </span>
            <div className="mt-1.5 text-2xl font-extrabold text-sky-700 dark:text-sky-300 tabular-nums leading-none">
              {showCardSkeleton ? (
                <div className="h-7 w-12 rounded-sm bg-sky-200/60 dark:bg-sky-900/40 animate-pulse" />
              ) : (
                callsDoneCount
              )}
            </div>
          </div>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-sky-100/90 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300">
            <PhoneCall className="size-4" />
          </div>
        </div>

        <div className="rounded-sm border border-purple-200/80 dark:border-purple-800/60 bg-purple-50/60 dark:bg-purple-950/25 p-3.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Connected
            </span>
            <div className="mt-1.5 text-2xl font-extrabold text-purple-700 dark:text-purple-300 tabular-nums leading-none">
              {showCardSkeleton ? (
                <div className="h-7 w-12 rounded-sm bg-purple-200/60 dark:bg-purple-900/40 animate-pulse" />
              ) : (
                connectedCount
              )}
            </div>
          </div>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-purple-100/90 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300">
            <MessagesSquare className="size-4" />
          </div>
        </div>

        <div className="rounded-sm border border-emerald-200/80 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-3.5 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              Converted
            </span>
            <div className="mt-1.5 text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums leading-none">
              {showCardSkeleton ? (
                <div className="h-7 w-12 rounded-sm bg-emerald-200/60 dark:bg-emerald-900/40 animate-pulse" />
              ) : (
                convertedCount
              )}
            </div>
          </div>
          <div className="flex size-8 shrink-0 items-center justify-center rounded-sm bg-emerald-100/90 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
            <CheckCircle2 className="size-4" />
          </div>
        </div>
      </div>

      <div className="flex flex-col w-full bg-white text-slate-900 overflow-hidden dark:bg-zinc-950">
        {/* Toolbar (Search & Primary Filters) on top */}
        <LeadTableToolbar
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          serviceFilters={serviceFilters}
          onServicesChange={setServiceFilters}
          visibleColumnIds={visibleColumnIds}
          onToggleColumn={toggleColumnVisibility}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
          isLoading={isLoading}
          onRefresh={refetch}
          selectedCount={selectedIds.size}
          onClearSelection={clearSelection}
          onExport={isAdmin ? handleExport : undefined}
          assignableMembers={assignableMembers}
          onBulkAssign={canAssignLeads ? handleBulkAssign : undefined}
          onBulkBlank={isAdmin ? handleBulkBlank : undefined}
          isAdmin={isAdmin}
          canAssign={canAssignLeads}
        />

        {/* Combined Single Row Below Search: Status Tabs + Date Filters */}
        <div className="flex items-center gap-2 overflow-x-auto p-2 sm:p-2.5 border-b border-slate-200/80 bg-slate-50/50 dark:bg-zinc-900/40 text-xs scrollbar-none touch-pan-x overscroll-x-contain">
          {/* Quick Status Tabs */}
          <div className="flex items-center gap-1.5 shrink-0">
            {QUICK_STATUS_TABS.map((tab) => {
              const isActive = statusFilter === tab.value;
              const count =
                tab.value === "all"
                  ? summary?.totalCount
                  : summary?.statusCounts[tab.value as LeadStatus];

              return (
                <button
                  key={tab.value}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.value);
                    setPage(1);
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                    isActive
                      ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                      : "bg-white text-slate-700 border-slate-200/90 hover:text-primary hover:border-slate-300 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {tab.value !== "all" && (
                    <StatusSolidIcon status={tab.value as LeadStatus} />
                  )}
                  <span>{tab.label}</span>
                  {count !== undefined && (
                    <span
                      className={`text-[11px] px-1.5 py-0.5 rounded-md font-bold tabular-nums ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Error state banner */}
        {error && (
          <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 flex items-center justify-between border-b border-destructive/20">
            <span>Failed to load leads: {error}</span>
            <button
              type="button"
              onClick={refetch}
              className="underline font-semibold text-xs ml-4 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Mobile App Card List (< md) */}
        <div className="md:hidden">
          {isLoading ? (
            <div className="p-2.5 space-y-2.5 bg-slate-50/40 dark:bg-zinc-950/40">
              {Array.from({ length: Math.min(pageSize, 5) }).map((_, i) => (
                <div
                  key={`mob-skel-${i}`}
                  className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2.5 animate-pulse"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1.5 flex-1">
                      <div className="h-4 w-36 rounded bg-slate-200/80 dark:bg-zinc-800" />
                      <div className="h-3 w-44 rounded bg-slate-200/60 dark:bg-zinc-800/80" />
                    </div>
                    <div className="h-7 w-7 rounded-md bg-slate-200/70 dark:bg-zinc-800" />
                  </div>
                  <div className="flex gap-1.5">
                    <div className="h-5 w-24 rounded-md bg-slate-200/70 dark:bg-zinc-800" />
                    <div className="h-5 w-20 rounded-md bg-slate-200/60 dark:bg-zinc-800" />
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800">
                    <div className="h-7 w-28 rounded-md bg-slate-200/80 dark:bg-zinc-800" />
                    <div className="h-7 w-28 rounded-md bg-slate-200/70 dark:bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : data.length === 0 ? (
            <LeadTableEmpty
              hasFilters={hasActiveFilters}
              onReset={resetFilters}
              onAddLead={onAddLead}
            />
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-950">
              {data.map((lead, idx) => {
                const isExpanded =
                  expandedMobileLeadId !== null
                    ? expandedMobileLeadId === lead.id
                    : idx === 0;
                return (
                  <MobileLeadCard
                    key={lead.id}
                    lead={lead}
                    isExpanded={isExpanded}
                    onToggleExpand={() =>
                      setExpandedMobileLeadId((prev) =>
                        (prev ?? data[0]?.id) === lead.id ? "" : lead.id
                      )
                    }
                    isAdmin={isAdmin}
                    canAssign={canAssignLeads}
                    canEdit={canEditLeads}
                    assignableMembers={assignableMembers}
                    onDialLead={handleDialLead}
                    onUpdateLead={updateLead}
                    onStatusChangeRequest={handleStatusChangeRequest}
                    onAssignLead={handleAssignLead}
                    onLeadAction={handleLeadAction}
                    onOpenDetail={handleRowClick}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Desktop Table Container (>= md) */}
        <div className="hidden md:block relative w-full overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                {activeColumns.map((col) => {
                  if (col.id === "select") {
                    return (
                      <TableHead key="select" className="w-10 px-3">
                        <Checkbox
                          checked={
                            allCurrentPageSelected
                              ? true
                              : someCurrentPageSelected
                              ? "indeterminate"
                              : false
                          }
                          onCheckedChange={toggleSelectAllCurrentPage}
                          aria-label="Select all current page"
                        />
                      </TableHead>
                    );
                  }

                  if (col.id === "actions") {
                    return (
                      <TableHead
                        key="actions"
                        className="w-28 text-right px-3.5 text-xs font-medium text-slate-500"
                      >
                        Actions
                      </TableHead>
                    );
                  }

                  return (
                    <TableHead key={col.id} className="px-3">
                      <LeadTableHeaderCell
                        column={col}
                        currentSortBy={sortBy}
                        currentSortOrder={sortOrder}
                        onSort={toggleSort}
                      />
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                <LeadTableLoading
                  rowCount={pageSize}
                  columnCount={activeColumns.length}
                />
              ) : (
                data.map((lead) => {
                  const isSelected = selectedIds.has(lead.id);

                  const rowStatusClass =
                    lead.status === "converted"
                      ? "bg-emerald-50/60 hover:bg-emerald-50/90 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/35"
                      : lead.status === "not_interested"
                      ? "bg-rose-50/60 hover:bg-rose-50/90 dark:bg-rose-950/20 dark:hover:bg-rose-950/35"
                      : "";

                  const hasReassignBanner =
                    lead.status === "in_discussion" &&
                    Boolean(lead.followUpReassignAt) &&
                    Boolean(lead.paymentDueDate);

                  return (
                    <Fragment key={lead.id}>
                    <TableRow
                      data-state={isSelected ? "selected" : undefined}
                      className={`cursor-pointer ${rowStatusClass} ${hasReassignBanner ? "border-b-0" : ""}`}
                      onClick={() => handleRowClick(lead)}
                    >
                      {activeColumns.map((col) => {
                        switch (col.id) {
                          case "select":
                            return (
                              <TableCell
                                key="select"
                                className="w-10 px-3 pt-4"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Checkbox
                                  checked={isSelected}
                                  onCheckedChange={() =>
                                    toggleRowSelection(lead.id)
                                  }
                                  aria-label={`Select ${lead.name}`}
                                />
                              </TableCell>
                            );
                          case "name":
                            return (
                              <TableCell key="name">
                                <LeadContactCell lead={lead} onDial={handleDialLead} />
                              </TableCell>
                            );
                          case "services":
                            return (
                              <TableCell
                                key="services"
                                className="whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <LeadServicesCell services={lead.services} />
                              </TableCell>
                            );
                          case "status":
                            return (
                              <TableCell
                                key="status"
                                className="whitespace-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <LeadStatusCell
                                  lead={lead}
                                  isAdmin={isAdmin}
                                  canEdit={canEditLeads}
                                  onChangeStatus={handleStatusChangeRequest}
                                  onLogTalk={handleUpdateLeadFromSheet}
                                />
                              </TableCell>
                            );
                          case "remark":
                            return (
                              <TableCell
                                key="remark"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <LeadRemarkCell
                                  lead={lead}
                                  onLogTalk={handleUpdateLeadFromSheet}
                                />
                              </TableCell>
                            );
                          case "dealAmount":
                            return (
                              <TableCell key="dealAmount">
                                <LeadDealAmountCell lead={lead} />
                              </TableCell>
                            );
                          case "payment":
                            return (
                              <TableCell key="payment">
                                <LeadPaymentCell
                                  lead={lead}
                                  onToggleWorkDone={(l) => handleLeadAction("toggle_work_done", l)}
                                />
                              </TableCell>
                            );
                          case "paymentDueDate":
                            return (
                              <TableCell key="paymentDueDate">
                                <LeadDueDateCell lead={lead} />
                              </TableCell>
                            );
                          case "createdAt":
                            return (
                              <TableCell key="createdAt">
                                <LeadDateCell date={lead.createdAt} />
                              </TableCell>
                            );
                          case "source":
                            return (
                              <TableCell key="source">
                                <LeadSourceCell
                                  source={lead.source}
                                  adSource={lead.adSource}
                                  sourceAccount={lead.sourceAccount}
                                  godownName={isAdmin ? lead.godownName : undefined}
                                />
                              </TableCell>
                            );
                          case "assignedTo":
                            return (
                              <TableCell
                                key="assignedTo"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <LeadAssignCell
                                  lead={lead}
                                  members={assignableMembers}
                                  onAssign={handleAssignLead}
                                />
                              </TableCell>
                            );
                          case "actions":
                            return (
                              <TableCell
                                key="actions"
                                className="text-right px-3"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <LeadActionsCell
                                  lead={lead}
                                  isAdmin={isAdmin}
                                  onDial={handleDialLead}
                                  onAction={handleLeadAction}
                                />
                              </TableCell>
                            );
                          default:
                            return null;
                        }
                      })}
                    </TableRow>
                    {hasReassignBanner && (
                      <TableRow
                        className="hover:bg-transparent cursor-pointer"
                        onClick={() => handleRowClick(lead)}
                      >
                        <TableCell
                          colSpan={activeColumns.length}
                          className="p-0 border-t border-t-amber-200/50 dark:border-t-amber-800/30 border-b-2 border-b-slate-200/80 dark:border-b-zinc-800"
                        >
                          <LeadReassignWarningBanner lead={lead} />
                        </TableCell>
                      </TableRow>
                    )}
                    </Fragment>
                  );
                })
              )}
            </TableBody>
          </Table>

          {!isLoading && data.length === 0 && (
            <LeadTableEmpty
              hasFilters={hasActiveFilters}
              onReset={resetFilters}
              onAddLead={onAddLead}
            />
          )}
        </div>

        {/* Pagination Footer */}
        <LeadTablePagination
          pagination={pagination}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          isLoading={isLoading}
        />
      </div>

      {/* Assign Next N Unassigned Leads Modal */}
      {isAdmin && (
        <AssignNextModal
          open={isAssignNextOpen}
          onOpenChange={setIsAssignNextOpen}
          members={assignableMembers}
          filters={{
            organisationId: activeOrgId || undefined,
            search: searchInput,
            status: statusFilter,
            service: serviceFilters.length > 0 ? serviceFilters.join(",") : "all",
            source: sourceFilter,
            selectedDate,
          }}
          onAssigned={() => {
            refetch();
          }}
        />
      )}

      {/* Converted Modal */}
      <ConvertedModal
        lead={activeModalLead}
        isOpen={isConvertedModalOpen}
        onClose={() => {
          setIsConvertedModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmConverted}
      />

      {/* Not Interested Modal */}
      <NotInterestedModal
        lead={activeModalLead}
        isOpen={isNotInterestedModalOpen}
        onClose={() => {
          setIsNotInterestedModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmNotInterested}
      />

      {/* Not Connected Modal */}
      <NotConnectedModal
        lead={activeModalLead}
        isOpen={isNotConnectedModalOpen}
        onClose={() => {
          setIsNotConnectedModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmNotConnected}
      />

      {/* In Discussion Modal */}
      <InDiscussionModal
        lead={activeModalLead}
        isOpen={isInDiscussionModalOpen}
        onClose={() => {
          setIsInDiscussionModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmInDiscussion}
      />

      {/* Call Again Modal */}
      <CallAgainModal
        lead={activeModalLead}
        isOpen={isCallAgainModalOpen}
        onClose={() => {
          setIsCallAgainModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmCallAgain}
      />

      {/* Lead Transaction & Transition History Modal (Admin only) */}
      {isAdmin && (
        <LeadHistoryModal
          lead={activeHistoryLead}
          isOpen={isHistoryModalOpen}
          onClose={() => {
            setIsHistoryModalOpen(false);
            setActiveHistoryLead(null);
          }}
        />
      )}

      {/* Complete Lead Detail & Conversation Talk Sheet */}
      <LeadDetailSheet
        lead={activeDetailLead}
        isOpen={isDetailSheetOpen}
        members={assignableMembers}
        onClose={() => {
          setIsDetailSheetOpen(false);
          setActiveDetailLead(null);
        }}
        onUpdateLead={handleUpdateLeadFromSheet}
        onOpenConvertModal={(l) => {
          setIsConvertedModalOpen(true);
          setActiveModalLead(l);
        }}
        onOpenNotConnectedModal={(l) => {
          setIsNotConnectedModalOpen(true);
          setActiveModalLead(l);
        }}
        onOpenInDiscussionModal={(l) => {
          setIsInDiscussionModalOpen(true);
          setActiveModalLead(l);
        }}
        onOpenEditModal={(l) => {
          setActiveEditLead(l);
          setIsEditModalOpen(true);
        }}
      />

      {/* Comprehensive Edit Lead Details & Payment Popover Modal */}
      <EditLeadModal
        lead={activeEditLead}
        isOpen={isEditModalOpen}
        onClose={() => {
          setIsEditModalOpen(false);
          setActiveEditLead(null);
        }}
        onSave={handleSaveLeadEdit}
      />

      {/* Bulk CSV Lead Import Sheet */}
      <ImportLeadsSheet
        open={isImportSheetOpen}
        onOpenChange={setIsImportSheetOpen}
        assignableMembers={assignableMembers}
        isAdmin={isAdmin}
        onSuccess={refetch}
      />
    </>
  );
}
