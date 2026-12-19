"use client";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { AssignableMember, ServiceSolidIcon } from "./lead-table-cell-renderers";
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

export function LeadTableToolbar({
  searchInput,
  onSearchChange,
  serviceFilter,
  onServiceChange,
  visibleColumnIds,
  onToggleColumn,
  hasActiveFilters,
  onResetFilters,
  isLoading,
  onRefresh,
  selectedCount,
  onClearSelection,
  onExport,
  assignableMembers = [],
  onBulkAssign,
}: LeadTableToolbarProps) {
  return (
    <div className="flex flex-col gap-3 p-3 sm:p-4 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800">
      {/* Top row: search & primary filters */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-1 flex-wrap items-center gap-2 w-full sm:w-auto sm:min-w-[260px]">
          {/* Search Input */}
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search restaurant, owner, phone, city..."
              value={searchInput}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 pr-8 h-9 text-xs border-slate-200/90 rounded-md focus-visible:ring-indigo-500/20 focus-visible:border-indigo-500 bg-white dark:bg-slate-900"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Service Filter (Food-tech services) */}
          <div className="w-auto min-w-[160px] max-w-[260px]">
            <Select
              value={serviceFilter}
              onValueChange={(val) => onServiceChange(val as ServiceType | "all")}
            >
              <SelectTrigger
                className={`h-9 text-xs rounded-md font-semibold transition-all cursor-pointer shadow-2xs ${
                  serviceFilter === "all"
                    ? "border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200"
                    : `${SERVICES_CONFIG[serviceFilter]?.color} border font-bold shadow-xs`
                }`}
              >
                {serviceFilter === "all" ? (
                  <div className="flex items-center gap-2 truncate">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
                      <Layers className="h-3 w-3" />
                    </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      All Services
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 truncate">
                    <ServiceSolidIcon service={serviceFilter} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">
                      {SERVICES_CONFIG[serviceFilter]?.label}
                    </span>
                  </div>
                )}
              </SelectTrigger>
              <SelectContent
                align="start"
                className="w-[260px] p-1.5 shadow-xl rounded-md border-slate-200 dark:border-slate-800"
              >
                <SelectItem
                  value="all"
                  className={`py-2 px-2.5 cursor-pointer rounded-md text-xs font-semibold ${
                    serviceFilter === "all"
                      ? "bg-indigo-50/80 text-indigo-900 font-bold dark:bg-indigo-950/50 dark:text-indigo-300"
                      : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20 shadow-2xs">
                        <Layers className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-slate-900 dark:text-slate-100 font-bold whitespace-nowrap">
                        All Services
                      </span>
                    </div>
                    {serviceFilter === "all" && (
                      <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />
                    )}
                  </div>
                </SelectItem>
                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
                {Object.entries(SERVICES_CONFIG).map(([key, config]) => {
                  const isSelected = serviceFilter === key;
                  return (
                    <SelectItem
                      key={key}
                      value={key}
                      className={`py-2 px-2.5 cursor-pointer rounded-md text-xs ${
                        isSelected
                          ? "bg-indigo-50/80 text-indigo-900 font-bold dark:bg-indigo-950/50 dark:text-indigo-300"
                          : "hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-2xs ${config.color}`}
                          >
                            <ServiceSolidIcon
                              service={key as ServiceType}
                              className="h-3.5 w-3.5 shrink-0"
                            />
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                            {config.label}
                          </span>
                        </div>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />
                        )}
                      </div>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          {/* Reset Filters button */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-9 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
            >
              <FilterX className="h-3.5 w-3.5" />
              Clear
            </Button>
          )}
        </div>

        {/* Right side tools */}
        <div className="flex items-center gap-2">
          {/* Refresh */}
          <Button
            variant="outline"
            size="icon"
            onClick={onRefresh}
            disabled={isLoading}
            className="h-9 w-9 cursor-pointer"
            title="Refresh lead list"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? "animate-spin text-primary" : "text-muted-foreground"}`}
            />
          </Button>

          {/* Export / Download Leads Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs gap-1.5 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold shadow-2xs dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 cursor-pointer"
                title="Download / Export leads data"
              >
                <Download className="h-3.5 w-3.5 text-primary" />
                <span>Export</span>
                <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 p-1.5 shadow-xl">
              <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-slate-400 font-bold px-2 py-1">
                Download Leads
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {selectedCount > 0 && (
                <>
                  <DropdownMenuItem
                    onClick={() => onExport?.("selected", "csv")}
                    className="flex items-center gap-2.5 text-xs py-2 px-2.5 font-semibold text-indigo-900 bg-indigo-50/70 hover:bg-indigo-100 cursor-pointer rounded-md dark:bg-indigo-950/40 dark:text-indigo-200"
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
                className="flex items-center gap-2.5 text-xs py-2 px-2.5 cursor-pointer rounded-md text-slate-600"
              >
                <FileCode className="h-4 w-4 text-slate-400" />
                <span>Export All Leads (JSON)</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Column Visibility */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 text-xs gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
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
      </div>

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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    size="sm"
                    className="h-7 text-xs gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold cursor-pointer rounded-md"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>Assign</span>
                    <ChevronDown className="h-3 w-3 opacity-80" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 p-1">
                  <DropdownMenuLabel className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
                    Assign {selectedCount} selected to
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() =>
                      onBulkAssign({
                        id: "",
                        name: "Unassigned",
                        email: "",
                        initials: "--",
                      })
                    }
                    className="text-xs py-1.5 px-2 text-slate-500 cursor-pointer"
                  >
                    Unassigned
                  </DropdownMenuItem>
                  {assignableMembers.map((m) => (
                    <DropdownMenuItem
                      key={m.id}
                      onClick={() => onBulkAssign(m)}
                      className="text-xs py-1.5 px-2 cursor-pointer flex items-center gap-2"
                    >
                      <span className="flex size-5 shrink-0 items-center justify-center rounded bg-primary/10 text-[10px] font-bold text-primary">
                        {m.initials}
                      </span>
                      <span className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                        {m.name}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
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
