"use client";

import { useEffect, useMemo, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { DEFAULT_COLUMNS, QUICK_STATUS_TABS } from "./constants/lead-table.constants";
import { useLeadTable } from "./hooks/use-lead-table";
import { LeadTableHeaderCell } from "./components/lead-table-header-cell";
import {
  LeadActionsCell,
  LeadContactCell,
  LeadDateCell,
  LeadDealAmountCell,
  LeadDueDateCell,
  LeadPaymentCell,
  LeadServicesCell,
  LeadStatusCell,
  StatusSolidIcon,
} from "./components/lead-table-cell-renderers";
import { LeadTableToolbar } from "./components/lead-table-toolbar";
import { LeadTablePagination } from "./components/lead-table-pagination";
import { LeadTableEmpty } from "./components/lead-table-empty";
import { LeadTableLoading } from "./components/lead-table-loading";
import { ConvertedModal } from "./components/converted-modal";
import { NotInterestedModal } from "./components/not-interested-modal";
import { NotConnectedModal } from "./components/not-connected-modal";
import { LowBudgetModal } from "./components/low-budget-modal";
import { TrustIssueModal } from "./components/trust-issue-modal";
import { convertLeadsToCSV, downloadFile } from "@/helpers/export.helper";
import { LeadHistoryModal } from "./components/lead-history-modal";
import { EditLeadModal } from "./components/edit-lead-modal";
import { LeadDetailSheet } from "./components/lead-detail-sheet";
import { DateStripBar } from "./components/date-strip-bar";
import { Lead, LeadApiResponse, LeadStatus } from "@/types/lead";

interface LeadTableProps {
  onLeadAction?: (action: string, lead: Lead) => void;
  refreshTrigger?: number;
  onSummaryChange?: (summary: LeadApiResponse["summary"]) => void;
  onAddLead?: () => void;
}

export function LeadTable({ onLeadAction, refreshTrigger, onSummaryChange, onAddLead }: LeadTableProps) {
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
    serviceFilter,
    setServiceFilter,
    selectedDate,
    setSelectedDate,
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
  } = useLeadTable();

  // Modals state
  const [activeModalLead, setActiveModalLead] = useState<Lead | null>(null);
  const [isConvertedModalOpen, setIsConvertedModalOpen] = useState(false);
  const [isNotInterestedModalOpen, setIsNotInterestedModalOpen] = useState(false);
  const [isNotConnectedModalOpen, setIsNotConnectedModalOpen] = useState(false);
  const [isLowBudgetModalOpen, setIsLowBudgetModalOpen] = useState(false);
  const [isTrustIssueModalOpen, setIsTrustIssueModalOpen] = useState(false);
  const [activeHistoryLead, setActiveHistoryLead] = useState<Lead | null>(null);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [activeEditLead, setActiveEditLead] = useState<Lead | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [activeDetailLead, setActiveDetailLead] = useState<Lead | null>(null);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState(false);

  useEffect(() => {
    if (refreshTrigger) {
      refetch();
    }
  }, [refreshTrigger, refetch]);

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

  // Filter columns based on visibility preferences
  const activeColumns = useMemo(() => {
    return DEFAULT_COLUMNS.filter((col) => {
      if (col.id === "select" || col.id === "actions") return true;
      return visibleColumnIds.has(col.id);
    });
  }, [visibleColumnIds]);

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
    } else if (newStatus === "low_budget") {
      setActiveModalLead(lead);
      setIsLowBudgetModalOpen(true);
    } else if (newStatus === "trust_issue") {
      setActiveModalLead(lead);
      setIsTrustIssueModalOpen(true);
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
    } else if (action === "low_budget") {
      setActiveModalLead(lead);
      setIsLowBudgetModalOpen(true);
    } else if (action === "trust_issue") {
      setActiveModalLead(lead);
      setIsTrustIssueModalOpen(true);
    } else if (action === "toggle_work_done") {
      const nextWorkDone = !lead.workDone;
      updateLead(lead.id, { workDone: nextWorkDone }).then((updated) => {
        if (updated && activeDetailLead?.id === lead.id) {
          setActiveDetailLead(updated);
        }
        onLeadAction?.(action, (updated || { ...lead, workDone: nextWorkDone }) as Lead);
      });
    } else if (action === "history") {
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

  const handleConfirmNotConnected = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("not_connected", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleConfirmLowBudget = async (updates: Partial<Lead>) => {
    if (activeModalLead) {
      const updated = await updateLead(activeModalLead.id, updates);
      if (updated && activeDetailLead?.id === activeModalLead.id) {
        setActiveDetailLead(updated);
      }
      onLeadAction?.("status_change", (updated || { ...activeModalLead, ...updates }) as Lead);
    }
  };

  const handleConfirmTrustIssue = async (updates: Partial<Lead>) => {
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
        if (serviceFilter !== "all") queryParams.service = serviceFilter;
        if (selectedDate) queryParams.selectedDate = selectedDate;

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

  return (
    <>
      <div className="flex flex-col w-full rounded-2xl border border-slate-200/80 bg-white text-slate-900 shadow-xs overflow-hidden dark:bg-slate-900 dark:border-slate-800">
        {/* Toolbar (Search & Primary Filters) on top */}
        <LeadTableToolbar
          searchInput={searchInput}
          onSearchChange={setSearchInput}
          serviceFilter={serviceFilter}
          onServiceChange={setServiceFilter}
          visibleColumnIds={visibleColumnIds}
          onToggleColumn={toggleColumnVisibility}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={resetFilters}
          isLoading={isLoading}
          onRefresh={refetch}
          selectedCount={selectedIds.size}
          onClearSelection={clearSelection}
          onExport={handleExport}
        />

        {/* Combined Single Row Below Search: Status Tabs + Date Filters */}
        <div className="flex items-center gap-2 overflow-x-auto p-2 sm:p-2.5 border-b border-slate-200/80 bg-slate-50/50 dark:bg-slate-900/40 text-xs scrollbar-none touch-pan-x overscroll-x-contain">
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
                    if (tab.value !== "all" && selectedDate === "today") {
                      setSelectedDate("all");
                    }
                    setPage(1);
                  }}
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                    isActive
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-xs shadow-indigo-600/25"
                      : "bg-white text-slate-700 border-slate-200/90 hover:text-indigo-600 hover:border-slate-300 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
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
                          : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Divider between Status Tabs and Date Filters */}
          <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 mx-1 shrink-0" />

          {/* Horizontal Date Filter Strip */}
          <DateStripBar
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            availableDates={summary?.availableDates}
            embedded
          />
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

        {/* Table Container */}
        <div className="relative w-full overflow-x-auto">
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
                        className="w-12 text-right px-3 text-xs uppercase tracking-wider text-muted-foreground"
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
              ) : data.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell
                    colSpan={activeColumns.length}
                    className="h-64 text-center p-0"
                  >
                    <LeadTableEmpty
                      hasFilters={hasActiveFilters}
                      onReset={resetFilters}
                      onAddLead={onAddLead}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                data.map((lead) => {
                  const isSelected = selectedIds.has(lead.id);

                  return (
                    <TableRow
                      key={lead.id}
                      data-state={isSelected ? "selected" : undefined}
                      className="transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/50 cursor-pointer"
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
                                <LeadContactCell lead={lead} />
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
                                  onChangeStatus={handleStatusChangeRequest}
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
                          case "actions":
                            return (
                              <TableCell
                                key="actions"
                                className="text-right px-3"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <LeadActionsCell
                                  lead={lead}
                                  onAction={handleLeadAction}
                                />
                              </TableCell>
                            );
                          default:
                            return null;
                        }
                      })}
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination Footer */}
        <LeadTablePagination
          pagination={pagination}
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
          isLoading={isLoading}
        />
      </div>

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

      {/* Low Budget Lead Modal */}
      <LowBudgetModal
        lead={activeModalLead}
        isOpen={isLowBudgetModalOpen}
        onClose={() => {
          setIsLowBudgetModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmLowBudget}
      />

      {/* Trust Issue / Advance Refusal Modal */}
      <TrustIssueModal
        lead={activeModalLead}
        isOpen={isTrustIssueModalOpen}
        onClose={() => {
          setIsTrustIssueModalOpen(false);
          setActiveModalLead(null);
        }}
        onConfirm={handleConfirmTrustIssue}
      />

      {/* Lead Transaction & Transition History Modal */}
      <LeadHistoryModal
        lead={activeHistoryLead}
        isOpen={isHistoryModalOpen}
        onClose={() => {
          setIsHistoryModalOpen(false);
          setActiveHistoryLead(null);
        }}
      />

      {/* Complete Lead Detail & Conversation Talk Sheet */}
      <LeadDetailSheet
        lead={activeDetailLead}
        isOpen={isDetailSheetOpen}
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
        onOpenLowBudgetModal={(l) => {
          setIsLowBudgetModalOpen(true);
          setActiveModalLead(l);
        }}
        onOpenTrustIssueModal={(l) => {
          setIsTrustIssueModalOpen(true);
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
    </>
  );
}
