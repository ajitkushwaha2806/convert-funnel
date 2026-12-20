"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  DEFAULT_COLUMNS,
  SERVICES_CONFIG,
} from "../constants/lead-table.constants";
import { AssignableMember, MemberAvatar, ServiceSolidIcon } from "./lead-table-cell-renderers";
import { ServiceType } from "@/types/lead";
import {
  Check,
  ChevronDown,
  Download,
  FileCode,
  FileSpreadsheet,
  FilterX,
  Layers,
  RefreshCw,
  Search,
  SlidersHorizontal,
  UserCheck,
  X,
} from "lucide-react";

interface LeadTableToolbarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  serviceFilter: ServiceType | "all";
  onServiceChange: (service: ServiceType | "all") => void;
  visibleColumnIds: Set<string>;
  onToggleColumn: (columnId: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  isLoading: boolean;
  onRefresh: () => void;
  selectedCount: number;
  onClearSelection: () => void;
  onExport?: (target: "selected" | "current" | "all", format: "csv" | "json") => void;
  assignableMembers?: AssignableMember[];
  onBulkAssign?: (member: AssignableMember) => void;
}

export function LeadTableActionButtons({
  visibleColumnIds,
  onToggleColumn,
  isLoading,
  onRefresh,
  selectedCount = 0,
  onExport,
}: {
  visibleColumnIds: Set<string>;
  onToggleColumn: (id: string) => void;
  isLoading: boolean;
  onRefresh: () => void;
  selectedCount?: number;
  onExport?: (scope: "selected" | "current" | "all", format: "csv" | "json") => void;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {/* Refresh */}
      <HoverTooltip label="Refresh leads">
        <Button
          variant="outline"
          size="icon"
          onClick={onRefresh}
          disabled={isLoading}
          className="h-8 w-8 rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
          aria-label="Refresh leads"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-primary" : "text-slate-600 dark:text-zinc-300"}`}
          />
        </Button>
      </HoverTooltip>

      {/* Export / Download Leads Dropdown */}
      <DropdownMenu>
        <HoverTooltip label="Export leads">
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
              aria-label="Export leads"
            >
              <Download className="h-3.5 w-3.5 text-primary" />
            </Button>
          </DropdownMenuTrigger>
        </HoverTooltip>
        <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-xl rounded-md">
          <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-slate-400 font-bold px-2 py-1">
            Download Leads
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {selectedCount > 0 && (
            <>
              <DropdownMenuItem
                onClick={() => onExport?.("selected", "csv")}
                className="flex items-center gap-2.5 text-xs py-2 px-2.5 font-semibold text-primary bg-primary/10 hover:bg-primary/15 cursor-pointer rounded-md"
              >
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                <span>Export Selected ({selectedCount}) to CSV</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onExport?.("selected", "json")}
                className="flex items-center gap-2.5 text-xs py-2 px-2.5 cursor-pointer rounded-md"
              >
                <FileCode className="h-4 w-4 text-slate-500" />
                <span>Export Selected ({selectedCount}) to JSON</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
            </>
          )}
          <DropdownMenuItem
            onClick={() => onExport?.("current", "csv")}
            className="flex items-center gap-2.5 text-xs py-2 px-2.5 font-semibold cursor-pointer rounded-md"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            <span>Export Current Page (CSV)</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onExport?.("all", "csv")}
            className="flex items-center gap-2.5 text-xs py-2 px-2.5 font-semibold cursor-pointer rounded-md"
          >
            <Download className="h-4 w-4 text-primary" />
            <span>Export All Filtered Leads (CSV)</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => onExport?.("all", "json")}
            className="flex items-center gap-2.5 text-xs py-2 px-2.5 cursor-pointer rounded-md text-slate-600 dark:text-zinc-300"
          >
            <FileCode className="h-4 w-4 text-slate-400" />
            <span>Export All Leads (JSON)</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Column Visibility */}
      <DropdownMenu>
        <HoverTooltip label="Toggle columns">
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8 rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
              aria-label="Toggle columns"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-600 dark:text-zinc-300" />
            </Button>
          </DropdownMenuTrigger>
        </HoverTooltip>
        <DropdownMenuContent align="end" className="w-48 rounded-md">
          <DropdownMenuLabel>Toggle Columns</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {DEFAULT_COLUMNS.filter(
            (c) => c.id !== "select" && c.id !== "actions"
          ).map((column) => (
            <DropdownMenuCheckboxItem
              key={column.id}
              checked={visibleColumnIds.has(column.id)}
              onCheckedChange={() => onToggleColumn(column.id)}
            >
              {column.label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export function LeadTableSearchAndService({
  searchInput,
  onSearchChange,
  serviceFilter,
  onServiceChange,
  hasActiveFilters,
  onResetFilters,
}: {
  searchInput: string;
  onSearchChange: (val: string) => void;
  serviceFilter: ServiceType | "all";
  onServiceChange: (val: ServiceType | "all") => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}) {
  return (
    <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0 sm:min-w-[260px]">
      {/* Search Input */}
      <div className="relative flex-1 min-w-[180px] sm:max-w-xs">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          placeholder="Search restaurant, owner, phone, city..."
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 pr-7 h-8 text-xs border-slate-200/90 dark:border-zinc-700 rounded-md focus-visible:ring-primary/20 focus-visible:border-primary bg-white dark:bg-zinc-900"
        />
        {searchInput && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Service Filter (Icon-only + Tooltip) */}
      <DropdownMenu>
        <HoverTooltip
          label={
            serviceFilter === "all"
              ? "All Services"
              : SERVICES_CONFIG[serviceFilter]?.label || "Filter by service"
          }
        >
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Filter by service"
              className={`h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
                serviceFilter === "all"
                  ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800"
                  : `${SERVICES_CONFIG[serviceFilter]?.color} border`
              }`}
            >
              {serviceFilter === "all" ? (
                <Layers className="h-3.5 w-3.5 text-primary" />
              ) : (
                <ServiceSolidIcon service={serviceFilter} className="h-3.5 w-3.5 shrink-0" />
              )}
            </Button>
          </DropdownMenuTrigger>
        </HoverTooltip>
        <DropdownMenuContent
          align="start"
          className="w-[260px] p-1.5 shadow-xl rounded-md border-slate-200 dark:border-zinc-800"
        >
          <DropdownMenuItem
            onClick={() => onServiceChange("all")}
            className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs font-semibold ${
              serviceFilter === "all" ? "bg-primary/10 text-primary" : ""
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20 shadow-2xs">
                <Layers className="h-3.5 w-3.5" />
              </span>
              <span className="font-bold whitespace-nowrap">All Services</span>
            </div>
            {serviceFilter === "all" && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {Object.entries(SERVICES_CONFIG).map(([key, config]) => {
            const isSelected = serviceFilter === key;
            return (
              <DropdownMenuItem
                key={key}
                onClick={() => onServiceChange(key as ServiceType)}
                className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs ${
                  isSelected ? "bg-primary/10 text-primary font-semibold" : ""
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-2xs ${config.color}`}
                  >
                    <ServiceSolidIcon
                      service={key as ServiceType}
                      className="h-3.5 w-3.5 shrink-0"
                    />
                  </span>
                  <span className="font-semibold whitespace-nowrap">{config.label}</span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Reset Filters button */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onResetFilters}
          className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 cursor-pointer rounded-md"
        >
          <FilterX className="h-3.5 w-3.5" />
          Clear
        </Button>
      )}
    </div>
  );
}

export function LeadTableToolbar({
  selectedCount,
  onClearSelection,
  onExport,
  assignableMembers = [],
  onBulkAssign,
}: LeadTableToolbarProps) {
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkAssignQuery, setBulkAssignQuery] = useState("");
  const bq = bulkAssignQuery.trim().toLowerCase();
  const filteredBulkMembers = bq
    ? assignableMembers.filter(
        (m) => m.name.toLowerCase().includes(bq) || m.email.toLowerCase().includes(bq)
      )
    : assignableMembers;

  if (selectedCount === 0) return null;

  return (
    <div className="p-2.5 sm:px-3.5 bg-white dark:bg-zinc-900 border-b border-slate-200/80 dark:border-zinc-800">
      {/* Bulk action bar (visible when rows selected) */}
      {selectedCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-primary/5 border border-primary/20 px-3.5 py-2 rounded-md transition-all">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
              {selectedCount} restaurant lead{selectedCount > 1 ? "s" : ""} selected
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearSelection}
              className="h-6 px-2 text-[11px] text-primary hover:text-primary hover:bg-primary/10 cursor-pointer"
            >
              Deselect All
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {onBulkAssign && (
              <Popover
                open={bulkAssignOpen}
                onOpenChange={(next) => {
                  setBulkAssignOpen(next);
                  if (!next) setBulkAssignQuery("");
                }}
              >
                <PopoverTrigger asChild>
                  <Button
                    size="sm"
                    className="h-7 text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold cursor-pointer rounded-md"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Assign</span>
                    <ChevronDown className="h-3 w-3 opacity-80" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-60 p-0 rounded-md shadow-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                >
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-zinc-800 space-y-1.5">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      Assign {selectedCount} selected to
                    </div>
                    <div className="relative">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                      <input
                        type="text"
                        value={bulkAssignQuery}
                        onChange={(e) => setBulkAssignQuery(e.target.value)}
                        placeholder="Search member..."
                        autoFocus
                        className="w-full h-7 pl-8 pr-2 text-xs rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary/50 focus:bg-white dark:focus:bg-zinc-900"
                      />
                    </div>
                  </div>
                  <div className="max-h-60 overflow-y-auto p-1 space-y-0.5">
                    {!bq && (
                      <button
                        type="button"
                        onClick={() => {
                          onBulkAssign({
                            id: "",
                            name: "Unassigned",
                            email: "",
                            avatar: "",
                            initials: "--",
                          });
                          setBulkAssignOpen(false);
                        }}
                        className="w-full text-left text-xs py-1.5 px-2 rounded-md text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800/60 cursor-pointer"
                      >
                        Unassigned
                      </button>
                    )}
                    {filteredBulkMembers.length === 0 ? (
                      <div className="py-4 text-center text-[11px] text-slate-400">
                        No members found
                      </div>
                    ) : (
                      filteredBulkMembers.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            onBulkAssign(m);
                            setBulkAssignOpen(false);
                          }}
                          className="w-full text-left text-xs py-1.5 px-2 rounded-md hover:bg-slate-50 dark:hover:bg-zinc-800/60 cursor-pointer flex items-center gap-2"
                        >
                          <MemberAvatar
                            name={m.name}
                            initials={m.initials}
                            avatar={m.avatar}
                            size="sm"
                          />
                          <span className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                            {m.name}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </PopoverContent>
              </Popover>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => onExport?.("selected", "csv")}
              className="h-7 text-xs gap-1.5 border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer rounded-md"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Selected (CSV)
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
