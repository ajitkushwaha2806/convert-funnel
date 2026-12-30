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
  SOURCE_LABELS,
} from "../constants/lead-table.constants";
import { AssignableMember, MemberAvatar, ServiceSolidIcon } from "./lead-table-cell-renderers";
import { AssignmentFilter, LeadSource, ServiceType } from "@/types/lead";
import {
  Check,
  ChevronDown,
  Copy,
  Database,
  Download,
  FileCode,
  FileSpreadsheet,
  FilterX,
  Globe,
  Layers,
  Megaphone,
  MessageCircle,
  PhoneCall,
  Radio,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Tag,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";

const SOURCE_FILTER_META: Record<
  LeadSource,
  { color: string; icon: typeof Globe }
> = {
  whatsapp: {
    color: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    icon: MessageCircle,
  },
  instagram: {
    color: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
    icon: Megaphone,
  },
  website: {
    color: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800",
    icon: Globe,
  },
  other: {
    color: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700",
    icon: Tag,
  },
};

interface LeadTableToolbarProps {
  searchInput: string;
  onSearchChange: (value: string) => void;
  serviceFilters: ServiceType[];
  onServicesChange: (services: ServiceType[]) => void;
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
  onBulkAssign?: (members: AssignableMember[]) => void;
  onBulkBlank?: () => void;
  isAdmin?: boolean;
}

export function LeadTableActionButtons({
  visibleColumnIds,
  onToggleColumn,
  isLoading,
  onRefresh,
  selectedCount = 0,
  isAdmin = true,
  onExport,
  onImport,
  onOpenAssignNext,
}: {
  visibleColumnIds: Set<string>;
  onToggleColumn: (id: string) => void;
  isLoading: boolean;
  onRefresh: () => void;
  selectedCount?: number;
  isAdmin?: boolean;
  onExport?: (scope: "selected" | "current" | "all", format: "csv" | "json") => void;
  onImport?: () => void;
  onOpenAssignNext?: () => void;
}) {
  return (
    <div className="flex items-center gap-1.5 shrink-0">
      {/* Assign Next N Unassigned Leads (Admin only) */}
      {isAdmin && onOpenAssignNext && (
        <HoverTooltip label="Assign next N unassigned leads">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onOpenAssignNext}
            className="h-8 w-8 rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-primary/5 hover:border-primary/40 cursor-pointer"
            aria-label="Assign Next N Leads"
          >
            <UserPlus className="h-3.5 w-3.5 text-primary" />
          </Button>
        </HoverTooltip>
      )}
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

      {/* Import Leads (CSV) */}
      {onImport && (
        <HoverTooltip label="Import leads (CSV)">
          <Button
            variant="outline"
            size="icon"
            onClick={onImport}
            className="h-8 w-8 rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 cursor-pointer"
            aria-label="Import leads (CSV)"
          >
            <Upload className="h-3.5 w-3.5 text-primary" />
          </Button>
        </HoverTooltip>
      )}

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
          {DEFAULT_COLUMNS.filter((c) => {
            if (c.id === "select" || c.id === "actions") return false;
            if (!isAdmin && (c.id === "createdAt" || c.id === "source" || c.id === "assignedTo")) {
              return false;
            }
            return true;
          }).map((column) => (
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
  serviceFilters,
  onServicesChange,
  sourceFilter,
  onSourceChange,
  assignmentFilter = "all",
  onAssignmentChange,
  assignableMembers = [],
  assignedUserFilters = [],
  onAssignedUsersChange,
  duplicatesOnly = false,
  onDuplicatesChange,
  godowns = [],
  godownFilter = "all",
  onGodownChange,
  hasActiveFilters,
  onResetFilters,
}: {
  searchInput: string;
  onSearchChange: (val: string) => void;
  serviceFilters: ServiceType[];
  onServicesChange: (val: ServiceType[]) => void;
  sourceFilter: LeadSource | "all";
  onSourceChange: (val: LeadSource | "all") => void;
  assignmentFilter?: AssignmentFilter;
  onAssignmentChange?: (val: AssignmentFilter) => void;
  assignableMembers?: AssignableMember[];
  assignedUserFilters?: string[];
  onAssignedUsersChange?: (emails: string[]) => void;
  duplicatesOnly?: boolean;
  onDuplicatesChange?: (val: boolean) => void;
  godowns?: { id: string; name: string }[];
  godownFilter?: string;
  onGodownChange?: (val: string) => void;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}) {
  const [servicePopoverOpen, setServicePopoverOpen] = useState(false);
  const toggleService = (svc: ServiceType) => {
    if (serviceFilters.includes(svc)) {
      onServicesChange(serviceFilters.filter((s) => s !== svc));
    } else {
      onServicesChange([...serviceFilters, svc]);
    }
  };
  const [userPopoverOpen, setUserPopoverOpen] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState("");
  const selectedMembers = assignableMembers.filter((m) =>
    assignedUserFilters.some((e) => e.toLowerCase() === m.email.toLowerCase())
  );
  const toggleUserEmail = (email: string) => {
    if (!onAssignedUsersChange) return;
    const exists = assignedUserFilters.some(
      (e) => e.toLowerCase() === email.toLowerCase()
    );
    if (exists) {
      onAssignedUsersChange(
        assignedUserFilters.filter((e) => e.toLowerCase() !== email.toLowerCase())
      );
    } else {
      onAssignedUsersChange([...assignedUserFilters, email]);
    }
  };
  const uq = userSearchQuery.trim().toLowerCase();
  const filteredMembers = uq
    ? assignableMembers.filter(
        (m) =>
          m.name.toLowerCase().includes(uq) || m.email.toLowerCase().includes(uq)
      )
    : assignableMembers;
  const ActiveSourceIcon =
    sourceFilter !== "all" ? SOURCE_FILTER_META[sourceFilter]?.icon || Radio : Radio;
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto lg:flex-1 min-w-0">
      {/* Search Input */}
      <div className="relative w-full sm:flex-1 sm:min-w-[160px] sm:max-w-[215px]">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
        <Input
          placeholder="Search restaurant, owner, phone, city..."
          value={searchInput}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-8 pr-7 h-9 sm:h-8 text-xs border-slate-200/90 dark:border-zinc-700/80 rounded-md focus-visible:ring-2 focus-visible:ring-primary/15 focus-visible:border-primary bg-slate-50/70 dark:bg-zinc-950/50 focus:bg-white dark:focus:bg-zinc-900 transition-colors shadow-2xs"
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

      <div className="hidden sm:block h-4 w-px bg-slate-200/90 dark:bg-zinc-800 shrink-0" />

      {/* Horizontal scrollable filter pills on mobile, inline on desktop */}
      <div className="flex items-center gap-1.5 overflow-x-auto sm:overflow-visible scrollbar-none touch-pan-x pb-0.5 sm:pb-0 w-full sm:w-auto">

      {/* Service Filter (Multi-select Popover + Tooltip) */}
      <Popover open={servicePopoverOpen} onOpenChange={setServicePopoverOpen}>
        <HoverTooltip
          label={
            serviceFilters.length === 0
              ? "All Services"
              : serviceFilters
                  .map((s) => SERVICES_CONFIG[s]?.label || s)
                  .join(", ")
          }
        >
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Filter by service"
              className={`relative h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
                serviceFilters.length === 0
                  ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                  : serviceFilters.length === 1
                  ? `${SERVICES_CONFIG[serviceFilters[0]]?.color} border`
                  : "bg-primary/10 text-primary border-primary/30 border"
              }`}
            >
              {serviceFilters.length === 1 ? (
                <ServiceSolidIcon
                  service={serviceFilters[0]}
                  className="h-3.5 w-3.5 shrink-0"
                />
              ) : (
                <Layers
                  className={`h-3.5 w-3.5 shrink-0 ${
                    serviceFilters.length === 0 ? "text-primary" : ""
                  }`}
                />
              )}
              {serviceFilters.length > 1 && (
                <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                  {serviceFilters.length}
                </span>
              )}
            </Button>
          </PopoverTrigger>
        </HoverTooltip>
        <PopoverContent
          align="start"
          className="w-[275px] p-2 shadow-xl rounded-md border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
        >
          <div className="flex items-center justify-between px-1.5 pb-1.5 mb-1 border-b border-slate-100 dark:border-zinc-800">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Filter Services
            </span>
            {serviceFilters.length > 0 && (
              <button
                type="button"
                onClick={() => onServicesChange([])}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                Clear ({serviceFilters.length})
              </button>
            )}
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onServicesChange([]);
                setServicePopoverOpen(false);
              }}
              className={`w-full flex items-center justify-between py-1.5 px-2 cursor-pointer rounded-md text-xs transition-colors ${
                serviceFilters.length === 0
                  ? "bg-primary/10 text-primary font-bold"
                  : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20 shadow-2xs">
                  <Layers className="h-3.5 w-3.5" />
                </span>
                <span className="whitespace-nowrap">All Services</span>
              </div>
              {serviceFilters.length === 0 && (
                <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />
              )}
            </button>
            <div className="my-1 h-px bg-slate-100 dark:bg-zinc-800" />
            {Object.entries(SERVICES_CONFIG).map(([key, config]) => {
              const svcKey = key as ServiceType;
              const isSelected = serviceFilters.includes(svcKey);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleService(svcKey)}
                  className={`w-full flex items-center justify-between gap-2 py-1.5 px-2 cursor-pointer rounded-md text-xs transition-colors ${
                    isSelected
                      ? "bg-primary/10 text-primary font-semibold"
                      : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-2xs ${config.color}`}
                    >
                      <ServiceSolidIcon
                        service={svcKey}
                        className="h-3.5 w-3.5 shrink-0"
                      />
                    </span>
                    <span className="font-semibold truncate">{config.label}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </PopoverContent>
      </Popover>

      {/* Source Filter (Uniform Button + Tooltip) */}
      <DropdownMenu>
        <HoverTooltip
          label={
            sourceFilter === "all"
              ? "All Sources"
              : SOURCE_LABELS[sourceFilter] || "Filter by source"
          }
        >
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Filter by source"
              className={`h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
                sourceFilter === "all"
                  ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                  : `${SOURCE_FILTER_META[sourceFilter]?.color} border`
              }`}
            >
              <ActiveSourceIcon
                className={`h-3.5 w-3.5 shrink-0 ${
                  sourceFilter === "all" ? "text-primary" : ""
                }`}
              />
            </Button>
          </DropdownMenuTrigger>
        </HoverTooltip>
        <DropdownMenuContent
          align="start"
          className="w-[240px] p-1.5 shadow-xl rounded-md border-slate-200 dark:border-zinc-800"
        >
          <DropdownMenuItem
            onClick={() => onSourceChange("all")}
            className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs font-semibold ${
              sourceFilter === "all" ? "bg-primary/10 text-primary" : ""
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20 shadow-2xs">
                <Radio className="h-3.5 w-3.5" />
              </span>
              <span className="font-bold whitespace-nowrap">All Sources</span>
            </div>
            {sourceFilter === "all" && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {(Object.keys(SOURCE_LABELS) as LeadSource[]).map((key) => {
            const isSelected = sourceFilter === key;
            const meta = SOURCE_FILTER_META[key];
            const Icon = meta.icon;
            return (
              <DropdownMenuItem
                key={key}
                onClick={() => onSourceChange(key)}
                className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs ${
                  isSelected ? "bg-primary/10 text-primary font-semibold" : ""
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-2xs ${meta.color}`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                  </span>
                  <span className="font-semibold whitespace-nowrap">{SOURCE_LABELS[key]}</span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Assignment Filter (Admin only, Uniform Button + Tooltip) */}
      {onAssignmentChange && (
        <DropdownMenu>
          <HoverTooltip
            label={
              assignmentFilter === "all"
                ? "All Assignments"
                : assignmentFilter === "assigned"
                ? "Assigned Leads"
                : "Unassigned Leads"
            }
          >
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Filter by assignment"
                className={`h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
                  assignmentFilter === "all"
                    ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                    : assignmentFilter === "assigned"
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 border"
                    : "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 border"
                }`}
              >
                {assignmentFilter === "assigned" ? (
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                ) : assignmentFilter === "unassigned" ? (
                  <UserX className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Users className="h-3.5 w-3.5 text-primary shrink-0" />
                )}
              </Button>
            </DropdownMenuTrigger>
          </HoverTooltip>
          <DropdownMenuContent
            align="start"
            className="w-[210px] p-1.5 shadow-xl rounded-md border-slate-200 dark:border-zinc-800"
          >
            <DropdownMenuItem
              onClick={() => onAssignmentChange("all")}
              className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs font-semibold ${
                assignmentFilter === "all" ? "bg-primary/10 text-primary" : ""
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20 shadow-2xs">
                  <Users className="h-3.5 w-3.5" />
                </span>
                <span className="font-bold whitespace-nowrap">All Leads</span>
              </div>
              {assignmentFilter === "all" && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onAssignmentChange("assigned")}
              className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs ${
                assignmentFilter === "assigned" ? "bg-primary/10 text-primary font-semibold" : ""
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-2xs bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                  <UserCheck className="h-3.5 w-3.5" />
                </span>
                <span className="font-semibold whitespace-nowrap">Assigned</span>
              </div>
              {assignmentFilter === "assigned" && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onAssignmentChange("unassigned")}
              className={`flex items-center justify-between py-2 px-2.5 cursor-pointer rounded-md text-xs ${
                assignmentFilter === "unassigned" ? "bg-primary/10 text-primary font-semibold" : ""
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border shadow-2xs bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                  <UserX className="h-3.5 w-3.5" />
                </span>
                <span className="font-semibold whitespace-nowrap">Unassigned</span>
              </div>
              {assignmentFilter === "unassigned" && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* User Filter (Admin only, Multi-select + Searchable Popover) */}
      {onAssignedUsersChange && (
        <Popover
          open={userPopoverOpen}
          onOpenChange={(next) => {
            setUserPopoverOpen(next);
            if (!next) setUserSearchQuery("");
          }}
        >
          <HoverTooltip
            label={
              selectedMembers.length === 0
                ? "Filter by user"
                : selectedMembers.map((m) => m.name).join(", ")
            }
          >
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Filter by user"
                className={`relative h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
                  assignedUserFilters.length === 0
                    ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                    : "bg-primary/10 text-primary border-primary/30 border"
                }`}
              >
                {selectedMembers.length === 1 ? (
                  <MemberAvatar
                    name={selectedMembers[0].name}
                    initials={selectedMembers[0].initials}
                    avatar={selectedMembers[0].avatar}
                    size="xs"
                  />
                ) : (
                  <User className="h-3.5 w-3.5 text-primary shrink-0" />
                )}
                {assignedUserFilters.length > 1 && (
                  <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                    {assignedUserFilters.length}
                  </span>
                )}
              </Button>
            </PopoverTrigger>
          </HoverTooltip>
          <PopoverContent
            align="start"
            className="w-[265px] p-2 shadow-xl rounded-md border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
          >
            <div className="relative mb-2">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                placeholder="Search team member..."
                value={userSearchQuery}
                onChange={(e) => setUserSearchQuery(e.target.value)}
                className="pl-8 pr-7 h-7 text-xs rounded-md border-slate-200/90 dark:border-zinc-700"
              />
              {userSearchQuery && (
                <button
                  type="button"
                  onClick={() => setUserSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>
            <div className="max-h-[240px] overflow-y-auto space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  onAssignedUsersChange([]);
                  setUserPopoverOpen(false);
                }}
                className={`w-full flex items-center justify-between py-1.5 px-2 rounded-md text-xs cursor-pointer transition-colors ${
                  assignedUserFilters.length === 0
                    ? "bg-primary/10 text-primary font-bold"
                    : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold"
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                  <span>All Users</span>
                </div>
                {assignedUserFilters.length === 0 && (
                  <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />
                )}
              </button>
              <div className="my-1 h-px bg-slate-100 dark:bg-zinc-800" />
              {filteredMembers.length === 0 ? (
                <div className="py-4 text-center text-[11px] text-muted-foreground">
                  No members found
                </div>
              ) : (
                filteredMembers.map((member) => {
                  const isSelected = assignedUserFilters.some(
                    (e) => e.toLowerCase() === member.email.toLowerCase()
                  );
                  return (
                    <button
                      key={member.id || member.email}
                      type="button"
                      onClick={() => toggleUserEmail(member.email)}
                      className={`w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-md text-xs cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-primary/10 text-primary font-semibold"
                          : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                        </span>
                        <MemberAvatar
                          name={member.name}
                          initials={member.initials}
                          avatar={member.avatar}
                          size="sm"
                        />
                        <div className="min-w-0 text-left">
                          <div className="truncate font-semibold leading-tight">
                            {member.name}
                          </div>
                          <div className="truncate text-[10px] text-muted-foreground">
                            {member.email}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </PopoverContent>
        </Popover>
      )}

      {/* Godown Filter (Admin only, icon button matching toolbar filters) */}
      {onGodownChange && godowns.length > 0 && (
        <DropdownMenu>
          <HoverTooltip
            label={
              godownFilter === "all"
                ? "Filter by Godown"
                : `Godown: ${godowns.find((g) => g.id === godownFilter)?.name || "Selected"}`
            }
          >
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Filter by Godown"
                className={`relative h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
                  godownFilter === "all"
                    ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                    : "bg-indigo-50 text-indigo-700 border-indigo-300 border"
                }`}
              >
                <Database className="h-3.5 w-3.5" />
                {godownFilter !== "all" && (
                  <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-indigo-600 ring-2 ring-white dark:ring-zinc-900" />
                )}
              </Button>
            </DropdownMenuTrigger>
          </HoverTooltip>
          <DropdownMenuContent align="start" className="w-60 p-1">
            <DropdownMenuLabel className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
              Filter by Godown
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onGodownChange("all")}
              className={`flex items-center justify-between text-xs rounded-sm cursor-pointer ${
                godownFilter === "all" ? "bg-primary/10 text-primary font-semibold" : ""
              }`}
            >
              <span>All Godowns</span>
              {godownFilter === "all" && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
            </DropdownMenuItem>
            {godowns.map((g) => (
              <DropdownMenuItem
                key={g.id}
                onClick={() => onGodownChange(g.id)}
                className={`flex items-center justify-between text-xs rounded-sm cursor-pointer ${
                  godownFilter === g.id ? "bg-indigo-50 text-indigo-700 font-semibold" : ""
                }`}
              >
                <span className="truncate pr-2">{g.name}</span>
                {godownFilter === g.id && <Check className="h-3.5 w-3.5 text-indigo-600 stroke-[2.5] shrink-0" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      {/* Duplicate Leads Filter */}
      {onDuplicatesChange && (
        <HoverTooltip
          label={
            duplicatesOnly
              ? "Showing duplicate phone leads only (click to show all)"
              : "Filter duplicate phone leads"
          }
        >
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Filter duplicate phone leads"
            onClick={() => onDuplicatesChange(!duplicatesOnly)}
            className={`relative h-8 w-8 rounded-md transition-all cursor-pointer shadow-2xs shrink-0 ${
              duplicatesOnly
                ? "bg-rose-50 text-rose-700 border-rose-300 hover:bg-rose-100/70"
                : "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
            }`}
          >
            <Copy className="h-3.5 w-3.5" />
            {duplicatesOnly && (
              <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white dark:ring-zinc-900" />
            )}
          </Button>
        </HoverTooltip>
      )}

      {/* Reset Filters button */}
      {hasActiveFilters && (
        <Button
          variant="ghost"
          size="sm"
          onClick={onResetFilters}
          className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1 cursor-pointer rounded-md shrink-0"
        >
          <FilterX className="h-3.5 w-3.5" />
          Clear
        </Button>
      )}
      </div>
    </div>
  );
}

export function LeadTableToolbar({
  selectedCount,
  onClearSelection,
  onExport,
  assignableMembers = [],
  onBulkAssign,
  onBulkBlank,
  isAdmin = true,
}: LeadTableToolbarProps) {
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkAssignQuery, setBulkAssignQuery] = useState("");
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const bq = bulkAssignQuery.trim().toLowerCase();
  const filteredBulkMembers = bq
    ? assignableMembers.filter(
        (m) => m.name.toLowerCase().includes(bq) || m.email.toLowerCase().includes(bq)
      )
    : assignableMembers;
  const selectedBulkMembers = assignableMembers.filter((m) =>
    selectedBulkIds.includes(m.id)
  );
  const toggleBulkMember = (id: string) => {
    setSelectedBulkIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  if (selectedCount === 0 || !isAdmin) return null;

  return (
    <div className="p-2 sm:px-3.5 bg-white dark:bg-zinc-900 border-b border-slate-200/80 dark:border-zinc-800">
      {/* Bulk action bar (visible when rows selected) */}
      {selectedCount > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-primary/5 border border-primary/20 px-3 py-2 rounded-md transition-all">
          <div className="flex items-center justify-between sm:justify-start gap-2 w-full sm:w-auto">
            <div className="flex items-center gap-1.5">
              <span className="inline-flex h-5 min-w-5 px-1.5 items-center justify-center rounded bg-primary text-primary-foreground text-[11px] font-bold tabular-nums">
                {selectedCount}
              </span>
              <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                lead{selectedCount > 1 ? "s" : ""} selected
              </span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearSelection}
              className="h-6 px-2 text-[11px] font-semibold text-primary hover:text-primary hover:bg-primary/10 cursor-pointer rounded-md"
            >
              Deselect
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 w-full sm:w-auto">
            {onBulkBlank && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onBulkBlank}
                className="h-7 px-2.5 text-xs gap-1.5 border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold cursor-pointer rounded-md"
              >
                <RotateCcw className="h-3.5 w-3.5 text-primary" />
                <span>Blank</span>
                <span className="hidden sm:inline">Leads</span>
              </Button>
            )}
            {onBulkAssign && (
              <Popover
                open={bulkAssignOpen}
                onOpenChange={(next) => {
                  setBulkAssignOpen(next);
                  if (!next) {
                    setBulkAssignQuery("");
                    setSelectedBulkIds([]);
                  }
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
                  className="w-64 p-0 rounded-md shadow-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                >
                  <div className="px-2.5 py-2 border-b border-slate-100 dark:border-zinc-800 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                        Assign {selectedCount} lead{selectedCount > 1 ? "s" : ""}
                      </span>
                      {selectedBulkMembers.length > 1 && (
                        <span className="text-[10px] font-semibold text-primary">
                          Round-robin ({selectedBulkMembers.length})
                        </span>
                      )}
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
                  <div className="max-h-56 overflow-y-auto p-1 space-y-0.5">
                    {!bq && (
                      <button
                        type="button"
                        onClick={() => {
                          onBulkAssign([
                            {
                              id: "",
                              name: "Unassigned",
                              email: "",
                              avatar: "",
                              initials: "--",
                            },
                          ]);
                          setBulkAssignOpen(false);
                          setSelectedBulkIds([]);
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
                      filteredBulkMembers.map((m) => {
                        const isChecked = selectedBulkIds.includes(m.id);
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => toggleBulkMember(m.id)}
                            className={`w-full text-left text-xs py-1.5 px-2 rounded-md cursor-pointer flex items-center gap-2 transition-colors ${
                              isChecked
                                ? "bg-primary/10 text-primary font-semibold"
                                : "hover:bg-slate-50 dark:hover:bg-zinc-800/60 text-slate-800 dark:text-zinc-200"
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-md border transition-colors ${
                                isChecked
                                  ? "bg-primary border-primary text-primary-foreground"
                                  : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                              }`}
                            >
                              {isChecked && <Check className="h-3 w-3 stroke-[3]" />}
                            </span>
                            <MemberAvatar
                              name={m.name}
                              initials={m.initials}
                              avatar={m.avatar}
                              size="sm"
                            />
                            <span className="truncate">{m.name}</span>
                          </button>
                        );
                      })
                    )}
                  </div>
                  {selectedBulkMembers.length > 0 && (
                    <div className="p-2 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedBulkIds([])}
                        className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        Clear
                      </button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          onBulkAssign(selectedBulkMembers);
                          setBulkAssignOpen(false);
                          setSelectedBulkIds([]);
                        }}
                        className="h-7 px-3 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
                      >
                        {selectedBulkMembers.length === 1
                          ? `Assign to ${selectedBulkMembers[0].name.split(" ")[0]}`
                          : `Assign (${selectedCount} → ${selectedBulkMembers.length})`}
                      </Button>
                    </div>
                  )}
                </PopoverContent>
              </Popover>
            )}
            {onExport && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onExport("selected", "csv")}
                className="h-7 px-2.5 text-xs gap-1.5 border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 font-semibold cursor-pointer rounded-md"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-primary" />
                <span>Export</span>
                <span className="hidden sm:inline">Selected (CSV)</span>
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
