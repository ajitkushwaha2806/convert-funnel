"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { GlobalLoader } from "@/components/global";
import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { useOrganisation } from "@/contexts/organisation-context";
import { MemberAvatar } from "@/components/pages/leads/components/lead-table-cell-renderers";
import { Button } from "@/components/ui/button";
import { DatePicker } from "@/components/ui/custom-date-picker";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Award,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Crown,
  IndianRupee,
  Layers,
  Loader2,
  PhoneCall,
  RefreshCw,
  Search,
  TrendingUp,
  User,
  Users,
} from "lucide-react";

interface MemberReportRow {
  memberId: string;
  name: string;
  email: string;
  avatar?: string;
  initials: string;
  assignedLeadsCount: number;
  totalCalls: number;
  pickedUpCalls: number;
  notConnectedCalls: number;
  callAgainCount?: number;
  inDiscussionCount: number;
  notInterestedCount?: number;
  invalidNumberCount?: number;
  conversionsCount: number;
  totalDealAmount: number;
  totalCollectedAmount: number;
  connectRatePct: number;
  conversionRatePct: number;
  avgCallDurationSec: number;
}

interface SourceReportRow {
  source: string;
  totalLeads: number;
  callsMade: number;
  connectedCount: number;
  conversionsCount: number;
  totalDealAmount: number;
  totalCollectedAmount: number;
  conversionRatePct: number;
}

interface DailyPoint {
  date: string;
  label: string;
  calls: number;
  connected: number;
  conversions: number;
}

interface AttemptBuckets {
  a1: number;
  a2: number;
  a3: number;
  a4Plus: number;
}

interface StatusBuckets {
  new: number;
  not_connected: number;
  call_again: number;
  in_discussion: number;
  converted: number;
  not_interested: number;
  invalid_number: number;
}

interface GodownReportRow {
  id: string;
  name: string;
  priority: number;
  isActive: boolean;
  totalInGodown: number;
  newlyAdded: number;
  previouslyAdded: number;
  todayStatusCounts?: StatusBuckets;
  waitingCount: number;
  cooldownHoldCount: number;
  notConnectedTotal: number;
  notConnectedByAttempt: AttemptBuckets;
  dispositionChangesTotal: number;
  dispositionByAttempt: ({
    disposition: string;
    label: string;
    total: number;
  } & AttemptBuckets)[];
}

interface AgentAllocationRow {
  memberId: string;
  name: string;
  email: string;
  avatar?: string;
  initials: string;
  gotTodayLeads: number;
  gotPreviousLeads: number;
  statusCounts: StatusBuckets;
}

interface ReportingResponse {
  summary: {
    totalCalls: number;
    pickedUpCalls: number;
    notConnectedCalls: number;
    connectRatePct: number;
    totalConversions: number;
    conversionRatePct: number;
    totalDealValue: number;
    totalCollected: number;
    avgCallDurationSec: number;
    dispositionCounts?: {
      notConnected: number;
      callAgain: number;
      inDiscussion: number;
      notInterested: number;
      converted: number;
      invalidNumber: number;
    };
  };
  topCaller: MemberReportRow | null;
  topConverter: MemberReportRow | null;
  dailySeries: DailyPoint[];
  members: MemberReportRow[];
  sources: SourceReportRow[];
  godowns?: GodownReportRow[];
  agentLeadAllocation?: AgentAllocationRow[];
  allGodowns?: { id: string; name: string; priority: number }[];
  allMembers?: { memberId: string; name: string; email: string; avatar?: string; initials: string }[];
  allSources?: string[];
}

const formatINR = (val: number) =>
  `₹${Math.round(val || 0).toLocaleString("en-IN")}`;

const formatDuration = (sec: number) => {
  if (!sec || sec <= 0) return "0s";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
};

function toDateInputValue(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export default function AdminReportingPage() {
  const { activeOrgId, activeOrg } = useOrganisation();
  const isAdmin = hasPermission(activeOrg, PERMISSIONS.REPORTING_VIEW);

  const [preset, setPreset] = useState<"today" | "yesterday" | "7d" | "30d" | "custom">("today");
  const [fromDate, setFromDate] = useState(() => toDateInputValue(new Date()));
  const [toDate, setToDate] = useState(() => toDateInputValue(new Date()));
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [selectedGodownIds, setSelectedGodownIds] = useState<string[]>([]);
  const [leadCohort, setLeadCohort] = useState<"all" | "today_new" | "past">("all");
  const [memberSearch, setMemberSearch] = useState("");
  const [sortField, setSortField] = useState<"calls" | "conversions" | "revenue">("calls");

  const [report, setReport] = useState<ReportingResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const applyPreset = (p: "today" | "yesterday" | "7d" | "30d") => {
    setPreset(p);
    const now = new Date();
    const endStr = toDateInputValue(now);
    if (p === "today") {
      setFromDate(endStr);
      setToDate(endStr);
    } else if (p === "yesterday") {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      const yStr = toDateInputValue(y);
      setFromDate(yStr);
      setToDate(yStr);
    } else if (p === "7d") {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      setFromDate(toDateInputValue(s));
      setToDate(endStr);
    } else {
      const s = new Date(now);
      s.setDate(s.getDate() - 29);
      setFromDate(toDateInputValue(s));
      setToDate(endStr);
    }
  };

  const loadReport = useCallback(async () => {
    if (!activeOrgId || !isAdmin) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        organisationId: activeOrgId,
        from: fromDate,
        to: toDate,
        memberIds: selectedMemberIds.length > 0 ? selectedMemberIds.join(",") : "all",
        sources: selectedSources.length > 0 ? selectedSources.join(",") : "all",
        godownIds: selectedGodownIds.length > 0 ? selectedGodownIds.join(",") : "all",
        leadCohort,
      });
      const res = await fetch(`/api/analytics/reporting?${params.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data: ReportingResponse = await res.json();
        setReport(data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId, isAdmin, fromDate, toDate, selectedMemberIds, selectedSources, selectedGodownIds, leadCohort]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const sortedMembers = useMemo(() => {
    const list = [...(report?.members || [])];
    if (sortField === "conversions") {
      list.sort(
        (a, b) =>
          b.conversionsCount - a.conversionsCount || b.totalCalls - a.totalCalls
      );
    } else if (sortField === "revenue") {
      list.sort(
        (a, b) =>
          b.totalDealAmount - a.totalDealAmount ||
          b.conversionsCount - a.conversionsCount
      );
    } else {
      list.sort(
        (a, b) =>
          b.totalCalls - a.totalCalls || b.conversionsCount - a.conversionsCount
      );
    }
    return list;
  }, [report?.members, sortField]);

  const maxDailyCalls = useMemo(() => {
    const vals = (report?.dailySeries || []).map((d) =>
      Math.max(d.calls, d.connected, d.conversions)
    );
    return Math.max(1, ...vals);
  }, [report?.dailySeries]);

  const maxMemberCalls = useMemo(() => {
    return Math.max(1, ...(report?.members || []).map((m) => m.totalCalls));
  }, [report?.members]);

  return (
    <WorkspaceShell>
      <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 overflow-hidden">
        {/* Filter & Date Range Bar */}
        <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-zinc-950">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "today", label: "Today" },
                { id: "yesterday", label: "Yesterday" },
                { id: "7d", label: "7 Days" },
                { id: "30d", label: "30 Days" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p.id)}
                className={`h-8 px-3 rounded-md text-xs font-semibold border transition-colors cursor-pointer ${
                  preset === p.id
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-800 hover:border-primary/40"
                }`}
              >
                {p.label}
              </button>
            ))}

            <div className="flex flex-wrap items-center gap-1.5">
              <DatePicker
                value={fromDate}
                onChange={(val) => {
                  setPreset("custom");
                  setFromDate(val);
                }}
                placeholder="From date"
                className="h-8 text-xs w-[150px]"
                showPresets={false}
              />
              <span className="text-slate-300 text-xs">→</span>
              <DatePicker
                value={toDate}
                onChange={(val) => {
                  setPreset("custom");
                  setToDate(val);
                }}
                placeholder="To date"
                className="h-8 text-xs w-[150px]"
                showPresets={false}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Multi-select Members Filter */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={`h-8 px-2.5 gap-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    selectedMemberIds.length > 0
                      ? "bg-primary/10 text-primary border-primary/30"
                      : "bg-white dark:bg-zinc-900 border-slate-200/80 text-slate-700"
                  }`}
                >
                  <User className="h-3.5 w-3.5 text-primary shrink-0" />
                  <span>
                    {selectedMemberIds.length === 0
                      ? "All Members"
                      : selectedMemberIds.length === 1
                      ? (report?.allMembers || report?.members || []).find(
                          (m) => m.memberId === selectedMemberIds[0]
                        )?.name.split(" ")[0] || "1 member"
                      : `${selectedMemberIds.length} members`}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[255px] p-2 shadow-xl rounded-md border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
              >
                <div className="relative mb-2">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search member..."
                    className="w-full h-8 pl-8 pr-2.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                  {(report?.allMembers || report?.members || [])
                    .filter((m) => {
                      const q = memberSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        m.name.toLowerCase().includes(q) ||
                        m.email.toLowerCase().includes(q)
                      );
                    })
                    .map((m) => {
                      const checked = selectedMemberIds.includes(m.memberId);
                      return (
                        <button
                          key={m.memberId}
                          type="button"
                          onClick={() =>
                            setSelectedMemberIds((prev) =>
                              prev.includes(m.memberId)
                                ? prev.filter((x) => x !== m.memberId)
                                : [...prev, m.memberId]
                            )
                          }
                          className={`w-full flex items-center justify-between gap-2 px-2 py-2 text-left text-xs rounded-sm cursor-pointer ${
                            checked ? "bg-primary/5 font-semibold" : "hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <MemberAvatar
                              name={m.name}
                              initials={m.initials}
                              avatar={m.avatar}
                              size="sm"
                            />
                            <span className="truncate">{m.name}</span>
                          </div>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                              checked
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-slate-300"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                </div>
                {selectedMemberIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedMemberIds([])}
                    className="mt-1.5 w-full py-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer border-t border-slate-100"
                  >
                    Clear selection ({selectedMemberIds.length})
                  </button>
                )}
              </PopoverContent>
            </Popover>

            {/* Lead Cohort Toggle: All Leads / Today New Leads / Past Leads */}
            <div className="inline-flex items-center rounded-md border border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-900 p-0.5 shadow-2xs">
              {(
                [
                  { id: "all", label: "All Leads" },
                  { id: "today_new", label: "Today New Leads" },
                  { id: "past", label: "Past Leads" },
                ] as const
              ).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setLeadCohort(c.id)}
                  className={`h-7 px-2.5 rounded-sm text-xs font-semibold transition-colors cursor-pointer ${
                    leadCohort === c.id
                      ? "bg-primary text-primary-foreground shadow-2xs"
                      : "text-slate-600 dark:text-zinc-300 hover:text-slate-900"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Multi-select Godowns Filter */}
            {(report?.allGodowns?.length || 0) > 0 && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className={`h-8 px-2.5 gap-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                      selectedGodownIds.length > 0
                        ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                        : "bg-white dark:bg-zinc-900 border-slate-200/80 text-slate-700"
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                    <span className="max-w-[140px] truncate">
                      {selectedGodownIds.length === 0
                        ? "All Godowns"
                        : selectedGodownIds.length === 1
                        ? report?.allGodowns?.find((g) => g.id === selectedGodownIds[0])?.name ||
                          "1 godown"
                        : `${selectedGodownIds.length} godowns`}
                    </span>
                    <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-[240px] p-2 shadow-xl rounded-md border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                >
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                    {(report?.allGodowns || []).map((g) => {
                      const checked = selectedGodownIds.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            setSelectedGodownIds((prev) =>
                              prev.includes(g.id)
                                ? prev.filter((x) => x !== g.id)
                                : [...prev, g.id]
                            )
                          }
                          className={`w-full flex items-center justify-between gap-2 px-2 py-2 text-left text-xs rounded-sm cursor-pointer ${
                            checked ? "bg-indigo-50/70 font-semibold" : "hover:bg-slate-50"
                          }`}
                        >
                          <span className="truncate">
                            P{g.priority} · {g.name}
                          </span>
                          <span
                            className={`h-4 w-4 rounded-sm border flex items-center justify-center shrink-0 ${
                              checked
                                ? "bg-indigo-600 border-indigo-600 text-white"
                                : "border-slate-300"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  {selectedGodownIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedGodownIds([])}
                      className="mt-1.5 w-full py-1 text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer border-t border-slate-100"
                    >
                      Clear selection ({selectedGodownIds.length})
                    </button>
                  )}
                </PopoverContent>
              </Popover>
            )}

            {/* Multi-select Sources Filter */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className={`h-8 px-2.5 gap-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    selectedSources.length > 0
                      ? "bg-purple-50 text-purple-700 border-purple-200"
                      : "bg-white dark:bg-zinc-900 border-slate-200/80 text-slate-700"
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-purple-600 shrink-0" />
                  <span>
                    {selectedSources.length === 0
                      ? "All Sources"
                      : selectedSources.length === 1
                      ? selectedSources[0].replace("_", " ").toUpperCase()
                      : `${selectedSources.length} sources`}
                  </span>
                  <ChevronDown className="h-3 w-3 opacity-60 shrink-0" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[210px] p-2 shadow-xl rounded-md border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
              >
                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                  {(report?.allSources || report?.sources.map((s) => s.source) || []).map(
                    (src) => {
                      const checked = selectedSources.includes(src);
                      return (
                        <button
                          key={src}
                          type="button"
                          onClick={() =>
                            setSelectedSources((prev) =>
                              prev.includes(src)
                                ? prev.filter((x) => x !== src)
                                : [...prev, src]
                            )
                          }
                          className={`w-full flex items-center justify-between gap-2 px-2 py-2 text-left text-xs rounded-sm cursor-pointer ${
                            checked ? "bg-purple-50/70 font-semibold" : "hover:bg-slate-50"
                          }`}
                        >
                          <span className="capitalize truncate">
                            {src.replace("_", " ")}
                          </span>
                          <span
                            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                              checked
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-slate-300"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                        </button>
                      );
                    }
                  )}
                </div>
                {selectedSources.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedSources([])}
                    className="mt-1.5 w-full py-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer border-t border-slate-100"
                  >
                    Clear ({selectedSources.length})
                  </button>
                )}
              </PopoverContent>
            </Popover>

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={loadReport}
              disabled={isLoading}
              className="h-8 w-8 rounded-md bg-white dark:bg-zinc-900 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {/* 4 Summary KPI Cards */}
        <div className="p-3 grid grid-cols-2 lg:grid-cols-4 gap-2.5 bg-white dark:bg-zinc-950">
          <div className="rounded-sm border border-sky-200/80 bg-sky-50/50 dark:bg-sky-950/25 dark:border-sky-800/60 p-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">Total Calls</div>
              <div className="text-2xl font-extrabold text-sky-700 dark:text-sky-300 tabular-nums mt-1 leading-none">
                {report?.summary.totalCalls ?? 0}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-1">
                {report?.summary.connectRatePct ?? 0}% connected
              </div>
            </div>
            <span className="flex size-8 items-center justify-center rounded-sm bg-sky-100/90 text-sky-700 dark:bg-sky-900/50 dark:text-sky-300 shrink-0">
              <PhoneCall className="size-4" />
            </span>
          </div>

          <div className="rounded-sm border border-purple-200/80 bg-purple-50/50 dark:bg-purple-950/25 dark:border-purple-800/60 p-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">Picked Up</div>
              <div className="text-2xl font-extrabold text-purple-700 dark:text-purple-300 tabular-nums mt-1 leading-none">
                {report?.summary.pickedUpCalls ?? 0}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-1">
                Avg {formatDuration(report?.summary.avgCallDurationSec ?? 0)}
              </div>
            </div>
            <span className="flex size-8 items-center justify-center rounded-sm bg-purple-100/90 text-purple-700 dark:bg-purple-900/50 dark:text-purple-300 shrink-0">
              <TrendingUp className="size-4" />
            </span>
          </div>

          <div className="rounded-sm border border-emerald-200/80 bg-emerald-50/50 dark:bg-emerald-950/25 dark:border-emerald-800/60 p-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">Conversions</div>
              <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums mt-1 leading-none">
                {report?.summary.totalConversions ?? 0}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-1">
                {report?.summary.conversionRatePct ?? 0}% of calls
              </div>
            </div>
            <span className="flex size-8 items-center justify-center rounded-sm bg-emerald-100/90 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300 shrink-0">
              <CheckCircle2 className="size-4" />
            </span>
          </div>

          <div className="rounded-sm border border-primary/20 bg-primary/[0.04] dark:bg-primary/10 dark:border-primary/25 p-3 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">Deal Revenue</div>
              <div className="text-2xl font-extrabold text-primary tabular-nums mt-1 leading-none">
                {formatINR(report?.summary.totalDealValue ?? 0)}
              </div>
              <div className="text-[10.5px] text-slate-500 mt-1">
                {formatINR(report?.summary.totalCollected ?? 0)} collected
              </div>
            </div>
            <span className="flex size-8 items-center justify-center rounded-sm bg-primary/15 text-primary shrink-0">
              <IndianRupee className="size-4" />
            </span>
          </div>
        </div>

        {/* Top Performers Spotlight */}
        {(report?.topCaller || report?.topConverter) && (
          <div className="px-3 pb-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 border-b border-slate-100 dark:border-zinc-800">
            {report?.topCaller && (
              <div className="rounded-sm bg-amber-50/50 dark:bg-amber-950/20 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-600">
                    <Crown className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-amber-700">
                      Top Caller
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                      <MemberAvatar
                        name={report.topCaller.name}
                        initials={report.topCaller.initials}
                        avatar={report.topCaller.avatar}
                        size="sm"
                      />
                      <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {report.topCaller.name}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-amber-700 tabular-nums">
                    {report.topCaller.totalCalls} calls
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    {report.topCaller.connectRatePct}% connected
                  </div>
                </div>
              </div>
            )}

            {report?.topConverter && (
              <div className="rounded-md border border-emerald-200/80 bg-emerald-50/40 dark:bg-zinc-900 px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-600">
                    <Award className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                      Top Closer
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                      <MemberAvatar
                        name={report.topConverter.name}
                        initials={report.topConverter.initials}
                        avatar={report.topConverter.avatar}
                        size="sm"
                      />
                      <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {report.topConverter.name}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-base font-extrabold text-emerald-700 tabular-nums">
                    {report.topConverter.conversionsCount} deals
                  </div>
                  <div className="text-[10.5px] text-slate-500">
                    {formatINR(report.topConverter.totalDealAmount)}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <GlobalLoader variant="section" label="Calculating report..." />
        ) : (
          <>
            {/* Charts Row: Daily Trend + Member Comparison */}
            <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-slate-100 dark:divide-zinc-800 border-b border-slate-100 dark:border-zinc-800">
              {/* Daily Calls vs Conversions Bar Chart */}
              <div className="p-3.5 space-y-3 bg-white dark:bg-zinc-950">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-sky-100 text-sky-600">
                      <BarChart3 className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      Daily Calls &amp; Conversions
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-[10.5px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-sky-600">
                      <span className="h-2 w-2 rounded-xs bg-sky-500" /> Calls
                    </span>
                    <span className="inline-flex items-center gap-1 text-purple-600">
                      <span className="h-2 w-2 rounded-xs bg-purple-500" /> Connected
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <span className="h-2 w-2 rounded-xs bg-emerald-500" /> Converted
                    </span>
                  </div>
                </div>

                <div className="h-44 flex items-end gap-1.5 pt-4 overflow-x-auto">
                  {(report?.dailySeries || []).map((pt) => {
                    const callH = Math.round((pt.calls / maxDailyCalls) * 100);
                    const connH = Math.round((pt.connected / maxDailyCalls) * 100);
                    const convH = Math.round((pt.conversions / maxDailyCalls) * 100);
                    return (
                      <div
                        key={pt.date}
                        title={`${pt.label}: ${pt.calls} calls, ${pt.connected} connected, ${pt.conversions} converted`}
                        className="flex-1 min-w-[26px] h-full flex flex-col items-center justify-end gap-1 group"
                      >
                        <div className="w-full flex-1 flex items-end justify-center gap-0.5 px-0.5">
                          <div
                            className="w-2.5 rounded-t-xs bg-sky-500/90 group-hover:bg-sky-600 transition-all"
                            style={{ height: `${Math.max(pt.calls > 0 ? 6 : 2, callH)}%` }}
                          />
                          <div
                            className="w-2.5 rounded-t-xs bg-purple-500/90 group-hover:bg-purple-600 transition-all"
                            style={{ height: `${Math.max(pt.connected > 0 ? 6 : 2, connH)}%` }}
                          />
                          <div
                            className="w-2.5 rounded-t-xs bg-emerald-500/90 group-hover:bg-emerald-600 transition-all"
                            style={{ height: `${Math.max(pt.conversions > 0 ? 6 : 2, convH)}%` }}
                          />
                        </div>
                        <span className="text-[9.5px] font-medium text-slate-400 truncate max-w-full">
                          {pt.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Member Calls vs Conversions Horizontal Graph */}
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-primary/15 text-primary">
                      <Users className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      Member Call &amp; Conversion Graph
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    {(["calls", "conversions", "revenue"] as const).map((f) => (
                      <button
                        key={f}
                        type="button"
                        onClick={() => setSortField(f)}
                        className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold capitalize border cursor-pointer ${
                          sortField === f
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
                  {sortedMembers.map((m) => {
                    const callPct = Math.round((m.totalCalls / maxMemberCalls) * 100);
                    const convPct = Math.round(
                      (m.conversionsCount / maxMemberCalls) * 100
                    );
                    return (
                      <div key={m.memberId} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                            {m.name}
                          </span>
                          <span className="text-[11px] font-semibold tabular-nums text-slate-500">
                            <strong className="text-sky-600">{m.totalCalls}</strong> calls ·{" "}
                            <strong className="text-emerald-600">
                              {m.conversionsCount}
                            </strong>{" "}
                            conv
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden flex">
                          <div
                            className="h-full bg-sky-500 transition-all"
                            style={{ width: `${callPct}%` }}
                          />
                          {convPct > 0 && (
                            <div
                              className="h-full bg-emerald-500 transition-all"
                              style={{ width: `${Math.min(100 - callPct, convPct)}%` }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Disposition-wise Call Distribution */}
            {report?.summary?.dispositionCounts && (
              <div className="px-3.5 py-3 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-950 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Disposition-wise Call Distribution
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    Total Calls Done: <strong className="text-slate-900 dark:text-zinc-100">{report.summary.totalCalls}</strong>
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {[
                    {
                      label: "Not Connected",
                      val: report.summary.dispositionCounts.notConnected,
                      cls: "bg-purple-50/70 text-purple-800 dark:bg-purple-950/30 dark:text-purple-300",
                    },
                    {
                      label: "Call Again",
                      val: report.summary.dispositionCounts.callAgain,
                      cls: "bg-amber-50/70 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300",
                    },
                    {
                      label: "In Discussion",
                      val: report.summary.dispositionCounts.inDiscussion,
                      cls: "bg-indigo-50/70 text-indigo-800 dark:bg-indigo-950/30 dark:text-indigo-300",
                    },
                    {
                      label: "Not Interested",
                      val: report.summary.dispositionCounts.notInterested,
                      cls: "bg-rose-50/70 text-rose-800 dark:bg-rose-950/30 dark:text-rose-300",
                    },
                    {
                      label: "Converted",
                      val: report.summary.dispositionCounts.converted,
                      cls: "bg-emerald-50/70 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300",
                    },
                    {
                      label: "Invalid",
                      val: report.summary.dispositionCounts.invalidNumber,
                      cls: "bg-slate-100/80 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300",
                    },
                  ].map((d) => {
                    const pct =
                      report.summary.totalCalls > 0
                        ? Math.round((d.val / report.summary.totalCalls) * 100)
                        : 0;
                    return (
                      <div
                        key={d.label}
                        className={`rounded-sm px-2.5 py-2 flex items-center justify-between gap-2 ${d.cls}`}
                      >
                        <div className="min-w-0">
                          <div className="text-[10.5px] font-semibold truncate">{d.label}</div>
                          <div className="text-[10px] opacity-75 tabular-nums">{pct}%</div>
                        </div>
                        <span className="text-sm font-extrabold tabular-nums">{d.val}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Member-wise Report Table */}
            <div className="bg-white dark:bg-zinc-950 overflow-hidden">
              <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/40 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Member Performance Breakdown
                </span>
                <span className="text-[11px] font-semibold text-primary">
                  {sortedMembers.length} members
                </span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Member</TableHead>
                      <TableHead>Assigned</TableHead>
                      <TableHead>Calls Done</TableHead>
                      <TableHead>Connected</TableHead>
                      <TableHead>Not Connected</TableHead>
                      <TableHead>Call Again</TableHead>
                      <TableHead>In Discussion</TableHead>
                      <TableHead>Not Interested</TableHead>
                      <TableHead>Converted</TableHead>
                      <TableHead>Invalid</TableHead>
                      <TableHead>Connect %</TableHead>
                      <TableHead>Deal Value</TableHead>
                      <TableHead>Avg Talk</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedMembers.map((m) => (
                      <TableRow key={m.memberId}>
                        <TableCell className="py-2 align-middle">
                          <div className="flex items-center gap-2.5">
                            <MemberAvatar
                              name={m.name}
                              initials={m.initials}
                              avatar={m.avatar}
                              size="md"
                            />
                            <div className="min-w-0 leading-tight">
                              <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                                {m.name}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {m.email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-2 align-middle">
                          <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold tabular-nums">
                            {m.assignedLeadsCount}
                          </span>
                        </TableCell>
                        <TableCell className="py-2 align-middle">
                          <span className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold tabular-nums">
                            {m.totalCalls}
                          </span>
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold text-purple-700 tabular-nums">
                          {m.pickedUpCalls}
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold text-slate-500 tabular-nums">
                          {m.notConnectedCalls}
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold text-amber-700 tabular-nums">
                          {m.callAgainCount ?? 0}
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold text-indigo-700 tabular-nums">
                          {m.inDiscussionCount}
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold text-rose-600 tabular-nums">
                          {m.notInterestedCount ?? 0}
                        </TableCell>
                        <TableCell className="py-2 align-middle">
                          <span className="px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold tabular-nums">
                            {m.conversionsCount}
                          </span>
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold text-slate-400 tabular-nums">
                          {m.invalidNumberCount ?? 0}
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-semibold tabular-nums">
                          {m.connectRatePct}%
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {formatINR(m.totalDealAmount)}
                        </TableCell>
                        <TableCell className="py-2 align-middle text-xs text-slate-500 tabular-nums">
                          {formatDuration(m.avgCallDurationSec)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>

            {/* Godown-wise Today Leads & Status Breakdown + Agent Allocation */}
            {(report?.godowns?.length || 0) > 0 && (
              <div className="space-y-3">
                <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-amber-50/50 dark:bg-zinc-900 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-amber-100 text-amber-700">
                        <Layers className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                        Godown-wise Leads Added Today &amp; Current Status
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-amber-700">
                      {report?.godowns?.length} godowns
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead>Godown</TableHead>
                          <TableHead className="text-right">Total</TableHead>
                          <TableHead className="text-right">Added Today</TableHead>
                          <TableHead className="text-right">Previous</TableHead>
                          <TableHead className="text-right">Waiting</TableHead>
                          <TableHead className="text-right">Hold</TableHead>
                          <TableHead className="text-right text-sky-700">Today: New</TableHead>
                          <TableHead className="text-right text-purple-700">Today: Not Conn</TableHead>
                          <TableHead className="text-right text-amber-700">Today: Call Again</TableHead>
                          <TableHead className="text-right text-indigo-700">Today: In Disc</TableHead>
                          <TableHead className="text-right text-emerald-700">Today: Conv</TableHead>
                          <TableHead className="text-right text-rose-600">Today: Not Int</TableHead>
                          <TableHead className="text-right text-slate-500">Today: Invalid</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(report?.godowns || []).map((g) => {
                          const ts = g.todayStatusCounts;
                          return (
                            <TableRow key={g.id}>
                              <TableCell className="py-2 align-middle">
                                <div className="flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold tabular-nums">
                                    P{g.priority}
                                  </span>
                                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-100">
                                    {g.name}
                                  </span>
                                </div>
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-bold tabular-nums">
                                {g.totalInGodown}
                              </TableCell>
                              <TableCell className="py-2 text-right">
                                <span className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold tabular-nums">
                                  +{g.newlyAdded}
                                </span>
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-medium text-slate-500 tabular-nums">
                                {g.previouslyAdded}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-bold text-emerald-700 tabular-nums">
                                {g.waitingCount}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-amber-700 tabular-nums">
                                {g.cooldownHoldCount}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-sky-700 tabular-nums">
                                {ts?.new ?? 0}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-purple-700 tabular-nums">
                                {ts?.not_connected ?? 0}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-amber-700 tabular-nums">
                                {ts?.call_again ?? 0}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-indigo-700 tabular-nums">
                                {ts?.in_discussion ?? 0}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-bold text-emerald-700 tabular-nums">
                                {ts?.converted ?? 0}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-rose-600 tabular-nums">
                                {ts?.not_interested ?? 0}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-slate-400 tabular-nums">
                                {ts?.invalid_number ?? 0}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {/* Agent-wise Lead Allocation: Today vs Previous Leads */}
                <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
                  <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-indigo-50/50 dark:bg-zinc-900 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-indigo-100 text-indigo-700">
                        <Users className="h-3.5 w-3.5" />
                      </span>
                      <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                        Agent-wise Lead Allocation (Today Added vs Previous Leads)
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-indigo-700">
                      {report?.agentLeadAllocation?.length ?? 0} agents
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="hover:bg-transparent">
                          <TableHead>Agent</TableHead>
                          <TableHead className="text-right">Got Today Leads</TableHead>
                          <TableHead className="text-right">Got Previous Leads</TableHead>
                          <TableHead className="text-right">Total Received</TableHead>
                          <TableHead className="text-right">New</TableHead>
                          <TableHead className="text-right">Not Conn</TableHead>
                          <TableHead className="text-right">Call Again</TableHead>
                          <TableHead className="text-right">In Disc</TableHead>
                          <TableHead className="text-right">Converted</TableHead>
                          <TableHead className="text-right">Not Int</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(report?.agentLeadAllocation?.length || 0) === 0 ? (
                          <TableRow>
                            <TableCell colSpan={10} className="text-center py-6 text-xs text-slate-400">
                              No agent lead allocations in this date range
                            </TableCell>
                          </TableRow>
                        ) : (
                          (report?.agentLeadAllocation || []).map((a) => (
                            <TableRow key={a.memberId}>
                              <TableCell className="py-2 align-middle">
                                <div className="flex items-center gap-2">
                                  <MemberAvatar
                                    name={a.name}
                                    initials={a.initials}
                                    avatar={a.avatar}
                                    size="sm"
                                  />
                                  <div className="min-w-0 leading-tight">
                                    <div className="text-xs font-bold text-slate-800 dark:text-zinc-100 truncate">
                                      {a.name}
                                    </div>
                                    <div className="text-[10px] text-slate-400 truncate">
                                      {a.email}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell className="py-2 text-right">
                                <span className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200 text-xs font-bold tabular-nums">
                                  {a.gotTodayLeads}
                                </span>
                              </TableCell>
                              <TableCell className="py-2 text-right">
                                <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold tabular-nums">
                                  {a.gotPreviousLeads}
                                </span>
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-extrabold text-slate-900 dark:text-zinc-100 tabular-nums">
                                {a.gotTodayLeads + a.gotPreviousLeads}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-sky-700 tabular-nums">
                                {a.statusCounts.new}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-purple-700 tabular-nums">
                                {a.statusCounts.not_connected}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-amber-700 tabular-nums">
                                {a.statusCounts.call_again}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-indigo-700 tabular-nums">
                                {a.statusCounts.in_discussion}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-bold text-emerald-700 tabular-nums">
                                {a.statusCounts.converted}
                              </TableCell>
                              <TableCell className="py-2 text-right text-xs font-semibold text-rose-600 tabular-nums">
                                {a.statusCounts.not_interested}
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
