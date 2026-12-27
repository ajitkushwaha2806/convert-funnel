"use client";

import { useCallback, useEffect, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import { useRealtime } from "@/contexts/realtime-context";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MemberAvatar } from "@/components/lead-table/components/lead-table-cell-renderers";
import { MemberMultiSelector } from "@/components/ui/member-multi-selector";
import {
  Activity,
  ArrowRight,
  Check,
  Clock,
  GitBranch,
  Globe,
  Layers,
  Loader2,
  Megaphone,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";

interface LeadSourceItem {
  id: string;
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  priority: number;
  notConnectedCooldownMinutes: number;
  waitingCount: number;
  cooldownCount: number;
  assignedCount: number;
}

interface LeadTeamItem {
  id: string;
  name: string;
  description: string;
  teamLeaderId: string;
  memberIds: string[];
  maxActiveLeads: number;
  allocationMode: "round_robin" | "weighted";
  priority: number;
  isActive: boolean;
}

interface RoutingRuleItem {
  id: string;
  sourceId: string;
  teamId: string;
  mode: "primary" | "priority" | "weighted";
  priority: number;
  weight: number;
  isActive: boolean;
}

interface EmployeeAccessItem {
  memberId: string;
  name: string;
  email: string;
  role: string;
  avatar?: string;
  teams: { id: string; name: string }[];
  allowedSourceIds: string[];
  maxActiveLeads: number;
  autoDistributionEnabled: boolean;
  availabilityStatus: "ONLINE" | "BUSY" | "OFFLINE";
}

type HubTab = "monitor" | "sources" | "teams" | "routing" | "employees";

interface OverviewData {
  summary: {
    totalWaitingGodown: number;
    totalCooldownHold?: number;
    assignedFreshCount: number;
    heldDiscussionCount: number;
    returnedCountTotal: number;
    onlineCount: number;
    busyCount: number;
    offlineCount: number;
  };
  employees: {
    memberId: string;
    name: string;
    email: string;
    avatar?: string;
    availabilityStatus: "ONLINE" | "BUSY" | "OFFLINE";
    maxActiveLeads: number;
    activeFreshCount: number;
    heldDiscussionCount: number;
    activeFreshLeads: { id: string; title: string; phone: string; source: string }[];
  }[];
  teams?: {
    id: string;
    name: string;
    isActive: boolean;
    maxActiveLeads: number;
    currentWorkload: number;
    onlineMembers: number;
    totalMembers: number;
  }[];
}

export function LeadDistributionHub() {
  const { activeOrgId, activeOrg } = useOrganisation();
  const { isConnected, subscribe } = useRealtime();
  const isAdmin = activeOrg?.role !== "Member";

  const [activeTab, setActiveTab] = useState<HubTab>("monitor");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [managerBusyId, setManagerBusyId] = useState<string>("");
  const [sources, setSources] = useState<LeadSourceItem[]>([]);
  const [teams, setTeams] = useState<LeadTeamItem[]>([]);
  const [rules, setRules] = useState<RoutingRuleItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeAccessItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Source Modal
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<LeadSourceItem | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [sourceCode, setSourceCode] = useState("");
  const [sourceDesc, setSourceDesc] = useState("");
  const [sourcePriority, setSourcePriority] = useState("1");
  const [sourceCooldownMinutes, setSourceCooldownMinutes] = useState("180");
  const [isSavingSource, setIsSavingSource] = useState(false);

  // Team Modal
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<LeadTeamItem | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamDesc, setTeamDesc] = useState("");
  const [teamCapacity, setTeamCapacity] = useState("20");
  const [teamMode, setTeamMode] = useState<"round_robin" | "weighted">("round_robin");
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [isSavingTeam, setIsSavingTeam] = useState(false);

  // Routing Modal (supports connecting multiple sources to a team with priority)
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleSourceIds, setRuleSourceIds] = useState<string[]>([]);
  const [ruleTeamId, setRuleTeamId] = useState("");
  const [ruleMode, setRuleMode] = useState<"primary" | "priority" | "weighted">("priority");
  const [rulePriority, setRulePriority] = useState("1");
  const [ruleWeight, setRuleWeight] = useState("100");
  const [isSavingRule, setIsSavingRule] = useState(false);
  const [ruleError, setRuleError] = useState("");

  // Employee Access Modal
  const [editingEmployee, setEditingEmployee] = useState<EmployeeAccessItem | null>(null);
  const [empSources, setEmpSources] = useState<string[]>([]);
  const [empCapacity, setEmpCapacity] = useState("1");
  const [empAutoEnabled, setEmpAutoEnabled] = useState(true);
  const [isSavingEmp, setIsSavingEmp] = useState(false);

  // Delete Confirmation Modal & Row Loading States
  const [deleteTarget, setDeleteTarget] = useState<{
    type: "source" | "team" | "rule";
    id: string;
    name: string;
    subtitle: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string>("");

  const loadAll = useCallback(async (silent = false) => {
    if (!activeOrgId || !isAdmin) {
      setIsLoading(false);
      return;
    }
    if (!silent) setIsLoading(true);
    setErrorMsg("");
    try {
      const q = `organisationId=${encodeURIComponent(activeOrgId)}`;
      const [sRes, tRes, rRes, eRes, oRes] = await Promise.all([
        fetch(`/api/lead-distribution/sources?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/teams?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/routing?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/employee-access?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/overview?${q}`, { cache: "no-store" }),
      ]);
      const [sData, tData, rData, eData, oData] = await Promise.all([
        sRes.json(),
        tRes.json(),
        rRes.json(),
        eRes.json(),
        oRes.json(),
      ]);
      if (!sRes.ok) throw new Error(sData?.error || "Failed to load sources");
      setSources(Array.isArray(sData?.sources) ? sData.sources : []);
      setTeams(Array.isArray(tData?.teams) ? tData.teams : []);
      setRules(Array.isArray(rData?.rules) ? rData.rules : []);
      setEmployees(Array.isArray(eData?.employees) ? eData.employees : []);
      if (oRes.ok && oData?.summary) setOverview(oData);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load configuration");
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId, isAdmin]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const events = [
      "EMPLOYEE_ONLINE",
      "EMPLOYEE_BUSY",
      "EMPLOYEE_OFFLINE",
      "LEAD_ASSIGNED",
      "LEAD_RETURNED",
      "LEAD_CONNECTED",
      "LEAD_CREATED",
    ] as const;
    const unsubs = events.map((ev) => subscribe(ev, () => loadAll(true)));
    return () => {
      for (const u of unsubs) u();
    };
  }, [subscribe, loadAll]);

  const getInitials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  // --- Source Handlers ---
  const openCreateSource = () => {
    setEditingSource(null);
    setSourceName("");
    setSourceCode("");
    setSourceDesc("");
    setSourcePriority(String(sources.length + 1));
    setSourceCooldownMinutes("180");
    setIsSourceModalOpen(true);
  };

  const openEditSource = (s: LeadSourceItem) => {
    setEditingSource(s);
    setSourceName(s.name);
    setSourceCode(s.code);
    setSourceDesc(s.description);
    setSourcePriority(String(s.priority));
    setSourceCooldownMinutes(
      String(
        typeof s.notConnectedCooldownMinutes === "number"
          ? s.notConnectedCooldownMinutes
          : 180
      )
    );
    setIsSourceModalOpen(true);
  };

  const handleSaveSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || !sourceName.trim()) return;
    setIsSavingSource(true);
    try {
      const res = await fetch("/api/lead-distribution/sources", {
        method: editingSource ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingSource ? { id: editingSource.id } : {}),
          organisationId: activeOrgId,
          name: sourceName.trim(),
          ...(editingSource ? {} : { code: sourceCode.trim() }),
          description: sourceDesc.trim(),
          priority: Number(sourcePriority) || 1,
          notConnectedCooldownMinutes: Math.max(0, Number(sourceCooldownMinutes) || 0),
        }),
      });
      if (res.ok) {
        setIsSourceModalOpen(false);
        await loadAll();
      }
    } finally {
      setIsSavingSource(false);
    }
  };

  const handleToggleSource = async (s: LeadSourceItem) => {
    if (!activeOrgId) return;
    setTogglingId(s.id);
    try {
      await fetch("/api/lead-distribution/sources", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: s.id,
          organisationId: activeOrgId,
          isActive: !s.isActive,
        }),
      });
      await loadAll();
    } finally {
      setTogglingId("");
    }
  };

  const handleDeleteSource = (s: LeadSourceItem) => {
    setDeleteTarget({
      type: "source",
      id: s.id,
      name: s.name,
      subtitle: "This will remove the source and its routing rules.",
    });
  };

  // --- Team Handlers ---
  const openCreateTeam = () => {
    setEditingTeam(null);
    setTeamName("");
    setTeamDesc("");
    setTeamCapacity("20");
    setTeamMode("round_robin");
    setTeamMembers([]);
    setIsTeamModalOpen(true);
  };

  const openEditTeam = (t: LeadTeamItem) => {
    setEditingTeam(t);
    setTeamName(t.name);
    setTeamDesc(t.description);
    setTeamCapacity(String(t.maxActiveLeads));
    setTeamMode(t.allocationMode);
    setTeamMembers(t.memberIds || []);
    setIsTeamModalOpen(true);
  };

  const handleSaveTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || !teamName.trim()) return;
    setIsSavingTeam(true);
    try {
      const res = await fetch("/api/lead-distribution/teams", {
        method: editingTeam ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingTeam ? { id: editingTeam.id } : {}),
          organisationId: activeOrgId,
          name: teamName.trim(),
          description: teamDesc.trim(),
          maxActiveLeads: Number(teamCapacity) || 20,
          allocationMode: teamMode,
          memberIds: teamMembers,
        }),
      });
      if (res.ok) {
        setIsTeamModalOpen(false);
        await loadAll();
      }
    } finally {
      setIsSavingTeam(false);
    }
  };

  const handleToggleTeam = async (t: LeadTeamItem) => {
    if (!activeOrgId) return;
    setTogglingId(t.id);
    try {
      await fetch("/api/lead-distribution/teams", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: t.id,
          organisationId: activeOrgId,
          isActive: !t.isActive,
        }),
      });
      await loadAll();
    } finally {
      setTogglingId("");
    }
  };

  const handleDeleteTeam = (t: LeadTeamItem) => {
    setDeleteTarget({
      type: "team",
      id: t.id,
      name: t.name,
      subtitle: "This will remove the team and its routing rules.",
    });
  };

  // --- Routing Handlers ---
  const openCreateRule = () => {
    setEditingRuleId(null);
    setRuleError("");
    setRuleSourceIds(sources[0]?.id ? [sources[0].id] : []);
    setRuleTeamId(teams[0]?.id || "");
    setRuleMode("priority");
    setRulePriority("1");
    setRuleWeight("100");
    setIsRuleModalOpen(true);
  };

  const openEditRule = (rule: RoutingRuleItem) => {
    setEditingRuleId(rule.id);
    setRuleError("");
    setRuleSourceIds([rule.sourceId]);
    setRuleTeamId(rule.teamId);
    setRuleMode(rule.mode);
    setRulePriority(String(rule.priority || 1));
    setRuleWeight(String(rule.weight || 100));
    setIsRuleModalOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || ruleSourceIds.length === 0 || !ruleTeamId) return;
    setIsSavingRule(true);
    setRuleError("");
    try {
      if (editingRuleId) {
        const res = await fetch("/api/lead-distribution/routing", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editingRuleId,
            organisationId: activeOrgId,
            teamId: ruleTeamId,
            mode: ruleMode,
            priority: ruleMode === "primary" ? 1 : Number(rulePriority) || 1,
            weight: ruleMode === "primary" ? 100 : Number(ruleWeight) || 100,
          }),
        });
        if (!res.ok) {
          const errJson = await res.json().catch(() => ({}));
          setRuleError(errJson.error || "Failed to update routing rule");
          await loadAll();
          return;
        }
        setIsRuleModalOpen(false);
        await loadAll();
        return;
      }

      const responses = await Promise.all(
        ruleSourceIds.map((srcId) =>
          fetch("/api/lead-distribution/routing", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              organisationId: activeOrgId,
              sourceId: srcId,
              teamId: ruleTeamId,
              mode: ruleMode,
              priority: ruleMode === "primary" ? 1 : Number(rulePriority) || 1,
              weight: ruleMode === "primary" ? 100 : Number(ruleWeight) || 100,
            }),
          })
        )
      );
      const failed = responses.find((r) => !r.ok);
      if (failed) {
        const errJson = await failed.json().catch(() => ({}));
        setRuleError(errJson.error || "Failed to save routing rule");
        await loadAll();
        return;
      }
      setIsRuleModalOpen(false);
      await loadAll();
    } finally {
      setIsSavingRule(false);
    }
  };

  const handleDeleteRule = (id: string, label: string) => {
    setDeleteTarget({
      type: "rule",
      id,
      name: label,
      subtitle: "Leads from this source will stop routing to this team.",
    });
  };

  const handleConfirmDelete = async () => {
    if (!activeOrgId || !deleteTarget) return;
    setIsDeleting(true);
    try {
      const endpoint =
        deleteTarget.type === "source"
          ? "/api/lead-distribution/sources"
          : deleteTarget.type === "team"
          ? "/api/lead-distribution/teams"
          : "/api/lead-distribution/routing";
      const res = await fetch(
        `${endpoint}?id=${encodeURIComponent(deleteTarget.id)}&organisationId=${encodeURIComponent(activeOrgId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setDeleteTarget(null);
        await loadAll();
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // --- Employee Access Handlers ---
  const openEditEmployee = (emp: EmployeeAccessItem) => {
    setEditingEmployee(emp);
    setEmpSources(emp.allowedSourceIds || []);
    setEmpCapacity(String(emp.maxActiveLeads || 1));
    setEmpAutoEnabled(emp.autoDistributionEnabled);
  };

  const handleSaveEmployee = async () => {
    if (!activeOrgId || !editingEmployee) return;
    setIsSavingEmp(true);
    try {
      const res = await fetch("/api/lead-distribution/employee-access", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId: activeOrgId,
          memberId: editingEmployee.memberId,
          allowedSourceIds: empSources,
          maxActiveLeads: Math.max(1, Number(empCapacity) || 1),
          autoDistributionEnabled: empAutoEnabled,
        }),
      });
      if (res.ok) {
        setEditingEmployee(null);
        await loadAll();
      }
    } finally {
      setIsSavingEmp(false);
    }
  };

  const handleManagerAction = async (
    payload: Record<string, string>,
    busyKey: string
  ) => {
    if (!activeOrgId) return;
    setManagerBusyId(busyKey);
    try {
      const res = await fetch("/api/lead-distribution/manager-action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId: activeOrgId, ...payload }),
      });
      if (res.ok) await loadAll();
    } finally {
      setManagerBusyId("");
    }
  };

  const sourceMap = new Map(sources.map((s) => [s.id, s]));
  const teamMap = new Map(teams.map((t) => [t.id, t]));
  const totalWaiting = sources.reduce((sum, s) => sum + (s.waitingCount || 0), 0);

  return (
    <div className="w-full space-y-3">
      {/* Compact KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-md border border-primary/20 bg-primary/[0.04] dark:bg-zinc-900 px-3 py-2.5 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Lead Godown</div>
            <div className="text-lg font-extrabold text-primary tabular-nums leading-tight mt-0.5">
              {totalWaiting}
            </div>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary/15 text-primary shrink-0">
            <Layers className="h-4 w-4" />
          </span>
        </div>

        <div className="rounded-md border border-sky-200/80 bg-sky-50/50 dark:bg-zinc-900 dark:border-zinc-800 px-3 py-2.5 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Teams</div>
            <div className="text-lg font-extrabold text-sky-700 dark:text-sky-400 tabular-nums leading-tight mt-0.5">
              {teams.length}
            </div>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-sky-100 text-sky-600 shrink-0">
            <Users className="h-4 w-4" />
          </span>
        </div>

        <div className="rounded-md border border-amber-200/80 bg-amber-50/50 dark:bg-zinc-900 dark:border-zinc-800 px-3 py-2.5 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Routing Rules</div>
            <div className="text-lg font-extrabold text-amber-700 dark:text-amber-400 tabular-nums leading-tight mt-0.5">
              {rules.length}
            </div>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-100 text-amber-600 shrink-0">
            <GitBranch className="h-4 w-4" />
          </span>
        </div>

        <div className="rounded-md border border-emerald-200/80 bg-emerald-50/50 dark:bg-zinc-900 dark:border-zinc-800 px-3 py-2.5 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-500">Employees Online</div>
            <div className="text-lg font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums leading-tight mt-0.5">
              {overview?.summary.onlineCount ?? 0}
              <span className="text-xs font-semibold text-slate-400">
                /{employees.length}
              </span>
            </div>
          </div>
          <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-100 text-emerald-600 shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </span>
        </div>
      </div>

      {/* Tabs + Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          {[
            {
              id: "monitor" as const,
              label: "Live Monitor",
              icon: Activity,
              iconBg: "bg-primary text-white",
              count: overview?.summary.onlineCount ?? 0,
            },
            {
              id: "sources" as const,
              label: "Sources",
              icon: Layers,
              iconBg: "bg-purple-500 text-white",
              count: sources.length,
            },
            {
              id: "teams" as const,
              label: "Teams",
              icon: Users,
              iconBg: "bg-sky-500 text-white",
              count: teams.length,
            },
            {
              id: "routing" as const,
              label: "Routing",
              icon: GitBranch,
              iconBg: "bg-amber-500 text-white",
              count: rules.length,
            },
            {
              id: "employees" as const,
              label: "Employee Access",
              icon: ShieldCheck,
              iconBg: "bg-emerald-500 text-white",
              count: employees.length,
            },
          ].map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                  isActive
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                    : "bg-white text-slate-700 border-slate-200/90 hover:text-primary hover:border-slate-300 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs shadow-xs ${
                    isActive ? "bg-white/20 text-white" : t.iconBg
                  }`}
                >
                  <Icon className="h-2.5 w-2.5 stroke-[2.5]" />
                </span>
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-sm text-[10.5px] font-bold tabular-nums leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-md border text-[11px] font-semibold ${
              isConnected
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-slate-200 text-slate-400"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isConnected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            {isConnected ? "Live" : "Offline"}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => loadAll(false)}
            disabled={isLoading}
            className="h-8 w-8 rounded-md bg-white dark:bg-zinc-900 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          {activeTab === "sources" && (
            <Button
              type="button"
              size="sm"
              onClick={openCreateSource}
              className="h-9 px-3.5 gap-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Source</span>
            </Button>
          )}
          {activeTab === "teams" && (
            <Button
              type="button"
              size="sm"
              onClick={openCreateTeam}
              className="h-9 px-3.5 gap-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Team</span>
            </Button>
          )}
          {activeTab === "routing" && (
            <Button
              type="button"
              size="sm"
              disabled={sources.length === 0 || teams.length === 0}
              onClick={openCreateRule}
              className="h-9 px-3.5 gap-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Rule</span>
            </Button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Tab Content */}
      {isLoading ? (
        <div className="rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 p-10 flex items-center justify-center gap-2 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading configuration...</span>
        </div>
      ) : activeTab === "monitor" ? (
        <div className="space-y-2.5">
          {/* Team-wise Live Workload Table */}
          {(overview?.teams?.length || 0) > 0 && (
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
              <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-sky-50/40 dark:bg-zinc-900 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-sky-100 text-sky-600">
                    <Users className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Team-wise Workload
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="px-2 py-0.5 rounded-sm bg-white border border-amber-200/80 text-[10.5px] font-semibold text-amber-700 tabular-nums">
                    Godown: {overview?.summary.totalWaitingGodown ?? 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-white border border-rose-200/80 text-[10.5px] font-semibold text-rose-700 tabular-nums">
                    Hold (Cooldown): {overview?.summary.totalCooldownHold ?? 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-white border border-emerald-200/80 text-[10.5px] font-semibold text-emerald-700 tabular-nums">
                    Active: {overview?.summary.assignedFreshCount ?? 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-white border border-violet-200/80 text-[10.5px] font-semibold text-violet-700 tabular-nums">
                    Discussion: {overview?.summary.heldDiscussionCount ?? 0}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-white border border-sky-200/70 text-[10.5px] font-semibold text-sky-700">
                    {overview?.teams?.length} {overview?.teams?.length === 1 ? "team" : "teams"}
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Team</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Online Members</TableHead>
                      <TableHead>Source Availability</TableHead>
                      <TableHead className="min-w-[160px]">Active Workload</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {overview?.teams?.map((tm) => {
                      const pct =
                        tm.maxActiveLeads > 0
                          ? Math.min(
                              100,
                              Math.round(
                                (tm.currentWorkload / tm.maxActiveLeads) * 100
                              )
                            )
                          : 0;
                      return (
                        <TableRow key={tm.id}>
                          <TableCell className="font-semibold text-xs text-slate-900 dark:text-zinc-100">
                            {tm.name}
                          </TableCell>
                          <TableCell>
                            <span
                              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold border ${
                                tm.isActive
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : "bg-slate-100 text-slate-500 border-slate-200"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  tm.isActive ? "bg-emerald-500" : "bg-slate-400"
                                }`}
                              />
                              {tm.isActive ? "Active" : "Paused"}
                            </span>
                          </TableCell>
                          <TableCell className="text-xs tabular-nums text-slate-600 dark:text-zinc-300">
                            <strong className="text-emerald-600">{tm.onlineMembers}</strong>
                            /{tm.totalMembers}
                          </TableCell>
                          <TableCell>
                            {(() => {
                              const teamRules = rules
                                .filter((r) => {
                                  if (r.teamId !== tm.id || r.isActive === false) return false;
                                  const s = sourceMap.get(r.sourceId);
                                  return Boolean(s && s.isActive);
                                })
                                .sort((a, b) => {
                                  const sA = sourceMap.get(a.sourceId)?.priority || 1;
                                  const sB = sourceMap.get(b.sourceId)?.priority || 1;
                                  return sA - sB || (a.priority || 1) - (b.priority || 1);
                                });

                              if (teamRules.length === 0) {
                                return (
                                  <span className="text-[11px] text-slate-400">
                                    No sources routed
                                  </span>
                                );
                              }

                              const evaluatedRules = teamRules.map((r) => {
                                const src = sourceMap.get(r.sourceId)!;
                                const blockingHigherRule = [...rules]
                                  .sort((a, b) => (a.priority || 1) - (b.priority || 1))
                                  .find((other) => {
                                    if (
                                      other.sourceId !== r.sourceId ||
                                      other.teamId === r.teamId ||
                                      other.isActive === false ||
                                      (other.priority || 1) >= (r.priority || 1)
                                    ) {
                                      return false;
                                    }
                                    const otherOverviewTeam = overview?.teams?.find(
                                      (ot) => ot.id === other.teamId
                                    );
                                    if (otherOverviewTeam) {
                                      return (
                                        otherOverviewTeam.isActive &&
                                        otherOverviewTeam.onlineMembers > 0
                                      );
                                    }
                                    const otherTeam = teamMap.get(other.teamId);
                                    if (!otherTeam || otherTeam.isActive === false) {
                                      return false;
                                    }
                                    return (otherTeam.memberIds || []).some((mId) =>
                                      employees.some(
                                        (e) =>
                                          e.memberId === mId &&
                                          e.availabilityStatus === "ONLINE" &&
                                          e.autoDistributionEnabled !== false
                                      )
                                    );
                                  });
                                return { r, src, blockingHigherRule };
                              });

                              const unblockedOnline =
                                tm.isActive && tm.onlineMembers > 0
                                  ? evaluatedRules.filter((item) => !item.blockingHigherRule)
                                  : [];
                              const activeTarget =
                                unblockedOnline.find((item) => (item.src.waitingCount || 0) > 0) ||
                                null;

                              return (
                                <div className="flex flex-wrap gap-1.5">
                                  {evaluatedRules.map(({ r, src, blockingHigherRule }) => {
                                    const isTeamActive = tm.isActive;
                                    const isOnline = tm.onlineMembers > 0;
                                    const hasLeads = (src.waitingCount || 0) > 0;
                                    const blockingTeamName = blockingHigherRule
                                      ? teamMap.get(blockingHigherRule.teamId)?.name ||
                                        "Higher Team"
                                      : "";

                                    const isCurrentActive =
                                      isTeamActive &&
                                      isOnline &&
                                      !blockingHigherRule &&
                                      activeTarget?.r.id === r.id;

                                    const isNoLeads =
                                      isTeamActive &&
                                      isOnline &&
                                      !blockingHigherRule &&
                                      !hasLeads;

                                    const isQueued =
                                      isTeamActive &&
                                      isOnline &&
                                      !blockingHigherRule &&
                                      hasLeads &&
                                      !isCurrentActive;

                                    const statusLabel = !isTeamActive
                                      ? "(Unavailable: Team paused)"
                                      : !isOnline
                                      ? "(Unavailable: Team offline)"
                                      : blockingHigherRule
                                      ? `(Unavailable: ${blockingTeamName} online)`
                                      : isNoLeads
                                      ? "(Unavailable: No leads)"
                                      : isCurrentActive
                                      ? `(Active · ${src.waitingCount} in godown)`
                                      : `(Queued: after P${activeTarget?.src.priority || 1})`;

                                    const badgeStyle = isCurrentActive
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                                      : isQueued
                                      ? "bg-sky-50 text-sky-700 border-sky-200/80"
                                      : isTeamActive && isOnline && blockingHigherRule
                                      ? "bg-amber-50 text-amber-700 border-amber-200/80"
                                      : "bg-slate-100 text-slate-500 border-slate-200";

                                    const dotStyle = isCurrentActive
                                      ? "bg-emerald-500"
                                      : isQueued
                                      ? "bg-sky-500"
                                      : isTeamActive && isOnline && blockingHigherRule
                                      ? "bg-amber-500"
                                      : "bg-slate-400";

                                    return (
                                      <span
                                        key={r.id}
                                        title={
                                          !isTeamActive
                                            ? "Unavailable — Team is paused"
                                            : !isOnline
                                            ? `Unavailable — No members online in ${tm.name}`
                                            : blockingHigherRule
                                            ? `Unavailable — ${blockingTeamName} is online and has higher priority`
                                            : isNoLeads
                                            ? "Unavailable — 0 leads waiting in godown for this source"
                                            : isCurrentActive
                                            ? `Active — ${tm.name} is currently pulling from this source`
                                            : `Queued — will activate after P${activeTarget?.src.priority || 1} finishes`
                                        }
                                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[10.5px] font-semibold ${badgeStyle}`}
                                      >
                                        <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
                                        <span className="font-bold opacity-80">
                                          P{src.priority}
                                        </span>
                                        <span className="truncate max-w-[160px]">
                                          {src.name}
                                        </span>
                                        <span className="px-1.5 py-0.2 rounded bg-white/80 dark:bg-zinc-900/60 border border-current/15 text-[9.5px] font-bold tabular-nums">
                                          Godown: {src.waitingCount || 0} · Hold: {src.cooldownCount || 0} · Active: {src.assignedCount || 0}
                                        </span>
                                        <span className="text-[9.5px] opacity-80">
                                          {statusLabel}
                                        </span>
                                      </span>
                                    );
                                  })}
                                </div>
                              );
                            })()}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2.5">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                                <div
                                  className="h-full rounded-full bg-primary transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                              <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-zinc-300 shrink-0">
                                {tm.currentWorkload}/{tm.maxActiveLeads}
                              </span>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* Employee Live Monitoring Table */}
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-primary/[0.04] dark:bg-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-primary/15 text-primary">
                  <ShieldCheck className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Employee Live Status
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-sm bg-white border border-primary/20 text-[10.5px] font-semibold text-primary">
                {overview?.employees.length || 0} employees
              </span>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Employee</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Fresh Capacity</TableHead>
                    <TableHead>Held</TableHead>
                    <TableHead>Active Lead</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(overview?.employees || []).map((emp) => (
                    <TableRow
                      key={emp.memberId}
                      className={
                        emp.availabilityStatus === "ONLINE"
                          ? "bg-emerald-50/55 hover:bg-emerald-50/80 dark:bg-emerald-950/20"
                          : emp.availabilityStatus === "BUSY"
                          ? "bg-amber-50/45 hover:bg-amber-50/70 dark:bg-amber-950/20"
                          : "bg-rose-50/45 hover:bg-rose-50/70 dark:bg-rose-950/20"
                      }
                    >
                      <TableCell className="py-2 align-middle">
                        <div className="flex items-center gap-2.5">
                          <MemberAvatar
                            name={emp.name}
                            initials={getInitials(emp.name)}
                            avatar={emp.avatar}
                            size="lg"
                          />
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                              {emp.name}
                            </div>
                            <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                              {emp.email}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-2 align-middle">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold border ${
                            emp.availabilityStatus === "ONLINE"
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : emp.availabilityStatus === "BUSY"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              emp.availabilityStatus === "ONLINE"
                                ? "bg-emerald-500"
                                : emp.availabilityStatus === "BUSY"
                                ? "bg-amber-500"
                                : "bg-slate-400"
                            }`}
                          />
                          {emp.availabilityStatus}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-semibold tabular-nums">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-sm border text-[11px] font-bold ${
                            emp.activeFreshCount >= emp.maxActiveLeads
                              ? "bg-primary/10 text-primary border-primary/25"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                          }`}
                        >
                          {emp.activeFreshCount}/{emp.maxActiveLeads}
                        </span>
                      </TableCell>
                      <TableCell className="text-xs font-semibold tabular-nums">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-sm border text-[11px] font-bold ${
                            emp.heldDiscussionCount > 0
                              ? "bg-purple-50 text-purple-700 border-purple-200"
                              : "bg-slate-50 text-slate-400 border-slate-200/80"
                          }`}
                        >
                          {emp.heldDiscussionCount}
                        </span>
                      </TableCell>
                      <TableCell>
                        {emp.activeFreshLeads.length === 0 ? (
                          <span className="text-xs text-slate-400">—</span>
                        ) : (
                          <div className="space-y-1">
                            {emp.activeFreshLeads.map((fl) => {
                              const srcLower = (fl.source || "").toLowerCase();
                              const srcBadge = srcLower.includes("whatsapp")
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : srcLower.includes("website")
                                ? "bg-sky-50 text-sky-700 border-sky-200"
                                : srcLower.includes("instagram") || srcLower.includes("facebook")
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-slate-100 text-slate-600 border-slate-200";
                              return (
                                <div
                                  key={fl.id}
                                  className="flex items-center justify-between gap-2 rounded-md bg-[#F7F8FA] dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 px-2.5 py-1.5 text-xs"
                                >
                                  <div className="min-w-0 flex items-center gap-2">
                                    <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate max-w-[160px]">
                                      {fl.title}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded-sm border text-[10px] font-semibold uppercase ${srcBadge}`}
                                    >
                                      {fl.source}
                                    </span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={managerBusyId === fl.id}
                                    onClick={() =>
                                      handleManagerAction(
                                        {
                                          action: "return_to_godown",
                                          leadId: fl.id,
                                          memberId: emp.memberId,
                                        },
                                        fl.id
                                      )
                                    }
                                    className="h-6 px-2 text-[10.5px] font-semibold text-amber-700 border-amber-200 hover:bg-amber-50 rounded-sm cursor-pointer shrink-0"
                                  >
                                    {managerBusyId === fl.id ? "..." : "Return"}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="py-2 align-middle text-right">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={managerBusyId === emp.memberId}
                          onClick={() =>
                            handleManagerAction(
                              {
                                action: "set_availability",
                                memberId: emp.memberId,
                                status:
                                  emp.availabilityStatus === "ONLINE"
                                    ? "OFFLINE"
                                    : "ONLINE",
                              },
                              emp.memberId
                            )
                          }
                          className={`h-7 px-2.5 gap-1.5 text-[11px] font-semibold rounded-md cursor-pointer ${
                            emp.availabilityStatus === "ONLINE"
                              ? "text-amber-700 border-amber-200 hover:bg-amber-50"
                              : "text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                          }`}
                        >
                          {managerBusyId === emp.memberId ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : emp.availabilityStatus === "ONLINE" ? (
                            <Pause className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          <span>
                            {emp.availabilityStatus === "ONLINE"
                              ? "Pause"
                              : "Enable"}
                          </span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {(overview?.employees || []).map((emp) => (
                <div
                  key={emp.memberId}
                  className={`p-3.5 space-y-2.5 ${
                    emp.availabilityStatus === "ONLINE"
                      ? "bg-emerald-50/55 dark:bg-emerald-950/20"
                      : emp.availabilityStatus === "BUSY"
                      ? "bg-amber-50/45 dark:bg-amber-950/20"
                      : "bg-rose-50/45 dark:bg-rose-950/20"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MemberAvatar
                        name={emp.name}
                        initials={getInitials(emp.name)}
                        avatar={emp.avatar}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {emp.name}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Fresh: {emp.activeFreshCount}/{emp.maxActiveLeads} · Held:{" "}
                          {emp.heldDiscussionCount}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold border ${
                        emp.availabilityStatus === "ONLINE"
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : emp.availabilityStatus === "BUSY"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      {emp.availabilityStatus}
                    </span>
                  </div>
                  {emp.activeFreshLeads.map((fl) => (
                    <div
                      key={fl.id}
                      className="rounded-md bg-[#F7F8FA] dark:bg-zinc-950/60 border border-slate-200/70 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate block">
                          {fl.title}
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase">
                          {fl.source}
                        </span>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={managerBusyId === fl.id}
                        onClick={() =>
                          handleManagerAction(
                            {
                              action: "return_to_godown",
                              leadId: fl.id,
                              memberId: emp.memberId,
                            },
                            fl.id
                          )
                        }
                        className="h-7 px-2.5 text-[11px] font-semibold rounded-sm cursor-pointer shrink-0"
                      >
                        {managerBusyId === fl.id ? "..." : "Return"}
                      </Button>
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={managerBusyId === emp.memberId}
                    onClick={() =>
                      handleManagerAction(
                        {
                          action: "set_availability",
                          memberId: emp.memberId,
                          status:
                            emp.availabilityStatus === "ONLINE"
                              ? "OFFLINE"
                              : "ONLINE",
                        },
                        emp.memberId
                      )
                    }
                    className={`w-full h-8 gap-1.5 text-xs font-semibold rounded-md cursor-pointer ${
                      emp.availabilityStatus === "ONLINE"
                        ? "text-amber-700 border-amber-200 hover:bg-amber-50"
                        : "text-emerald-700 border-emerald-200 hover:bg-emerald-50"
                    }`}
                  >
                    {managerBusyId === emp.memberId ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : emp.availabilityStatus === "ONLINE" ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                    <span>
                      {emp.availabilityStatus === "ONLINE" ? "Pause" : "Enable"}
                    </span>
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : activeTab === "sources" ? (
        sources.length === 0 ? (
          <div className="rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 p-8 text-center space-y-3">
            <p className="text-xs font-semibold text-slate-600 dark:text-zinc-300">
              No lead sources configured
            </p>
            <Button
              type="button"
              size="sm"
              onClick={openCreateSource}
              className="h-9 px-4 gap-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Lead Source</span>
            </Button>
          </div>
        ) : (
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-purple-50/40 dark:bg-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-purple-100 text-purple-600">
                  <Layers className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Lead Sources
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-sm bg-white border border-purple-200/80 text-[10.5px] font-semibold text-purple-700">
                {sources.length} {sources.length === 1 ? "source" : "sources"}
              </span>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Source</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Cooldown</TableHead>
                    <TableHead>In Godown</TableHead>
                    <TableHead>Hold</TableHead>
                    <TableHead>Assigned</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sources.map((s) => {
                    const isWhatsapp = s.code.includes("whatsapp");
                    const isSocial =
                      s.code.includes("instagram") ||
                      s.code.includes("facebook") ||
                      s.code.includes("meta");
                    const isWeb = s.code.includes("website");
                    const Icon = isWhatsapp
                      ? MessageCircle
                      : isSocial
                      ? Megaphone
                      : isWeb
                      ? Globe
                      : Layers;
                    const iconCls = isWhatsapp
                      ? "bg-emerald-50 text-emerald-600 border-emerald-200/80"
                      : isSocial
                      ? "bg-rose-50 text-rose-600 border-rose-200/80"
                      : isWeb
                      ? "bg-sky-50 text-sky-600 border-sky-200/80"
                      : "bg-primary/10 text-primary border-primary/20";

                    return (
                      <TableRow key={s.id}>
                        <TableCell className="py-2.5 align-middle">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${iconCls}`}
                            >
                              <Icon className="h-4 w-4" />
                            </span>
                            <div className="min-w-0 leading-tight">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                                  {s.name}
                                </span>
                                <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-zinc-800 text-[10px] font-mono text-slate-500">
                                  {s.code}
                                </span>
                              </div>
                              {s.description && (
                                <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                                  {s.description}
                                </div>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold border ${
                              s.isActive
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-slate-100 text-slate-500 border-slate-200"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                s.isActive ? "bg-emerald-500" : "bg-slate-400"
                              }`}
                            />
                            {s.isActive ? "Active" : "Paused"}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          <span className="px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
                            P{s.priority}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200/80 text-[11px] font-semibold tabular-nums">
                            {s.notConnectedCooldownMinutes === 0
                              ? "None"
                              : s.notConnectedCooldownMinutes >= 60 &&
                                s.notConnectedCooldownMinutes % 60 === 0
                              ? `${s.notConnectedCooldownMinutes / 60}h`
                              : `${s.notConnectedCooldownMinutes}m`}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                          {s.waitingCount.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="py-2.5 align-middle text-xs font-bold text-amber-600 tabular-nums">
                          {(s.cooldownCount || 0).toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="py-2.5 align-middle text-xs font-bold text-primary tabular-nums">
                          {s.assignedCount.toLocaleString("en-IN")}
                        </TableCell>
                        <TableCell className="py-2.5 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEditSource(s)}
                              className="h-7 px-2.5 gap-1 text-[11px] font-semibold rounded-md cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              <span>Edit</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={togglingId === s.id}
                              onClick={() => handleToggleSource(s)}
                              className="h-7 px-2.5 gap-1 text-[11px] font-semibold rounded-md cursor-pointer"
                            >
                              {togglingId === s.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : s.isActive ? (
                                <Pause className="h-3 w-3" />
                              ) : (
                                <Play className="h-3 w-3" />
                              )}
                              <span>{s.isActive ? "Pause" : "Enable"}</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => handleDeleteSource(s)}
                              className="h-7 w-7 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {sources.map((s) => (
                <div key={s.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {s.name}
                        </span>
                        <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 text-[10px] font-mono text-slate-500">
                          {s.code}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Waiting: {s.waitingCount} · Assigned: {s.assignedCount} · P{s.priority}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold border shrink-0 ${
                        s.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      {s.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditSource(s)}
                      className="h-8 px-2.5 gap-1 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={togglingId === s.id}
                      onClick={() => handleToggleSource(s)}
                      className="h-8 px-2.5 gap-1 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {togglingId === s.id && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      <span>{s.isActive ? "Pause" : "Enable"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => handleDeleteSource(s)}
                      className="h-8 w-8 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : activeTab === "teams" ? (
        teams.length === 0 ? (
          <div className="rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 p-8 text-center space-y-3">
            <p className="text-xs font-semibold text-slate-600">
              No teams created yet
            </p>
            <Button
              type="button"
              size="sm"
              onClick={openCreateTeam}
              className="h-9 px-4 gap-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create First Team</span>
            </Button>
          </div>
        ) : (
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-sky-50/40 dark:bg-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-sky-100 text-sky-600">
                  <Users className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Sales &amp; Calling Teams
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-sm bg-white border border-sky-200/80 text-[10.5px] font-semibold text-sky-700">
                {teams.length} {teams.length === 1 ? "team" : "teams"}
              </span>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Team</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Members</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Algorithm</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {teams.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell className="py-2.5 align-middle">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-sky-50 text-sky-600 border border-sky-200/80">
                            <Users className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 leading-tight">
                            <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                              {t.name}
                            </div>
                            {t.description && (
                              <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                                {t.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="py-2.5 align-middle">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold border ${
                            t.isActive
                              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                              : "bg-slate-100 text-slate-500 border-slate-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              t.isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                          />
                          {t.isActive ? "Active" : "Paused"}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5 align-middle">
                        <span className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200/80 text-[11px] font-semibold tabular-nums">
                          {t.memberIds.length}{" "}
                          {t.memberIds.length === 1 ? "member" : "members"}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5 align-middle">
                        <span className="px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold tabular-nums">
                          Max {t.maxActiveLeads}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5 align-middle">
                        <span className="px-2 py-0.5 rounded-sm bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 text-[11px] font-semibold capitalize">
                          {t.allocationMode.replace("_", " ")}
                        </span>
                      </TableCell>
                      <TableCell className="py-2.5 align-middle text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => openEditTeam(t)}
                            className="h-7 px-2.5 gap-1 text-[11px] font-semibold rounded-md cursor-pointer"
                          >
                            <Pencil className="h-3 w-3" />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={togglingId === t.id}
                            onClick={() => handleToggleTeam(t)}
                            className="h-7 px-2.5 gap-1 text-[11px] font-semibold rounded-md cursor-pointer"
                          >
                            {togglingId === t.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : t.isActive ? (
                              <Pause className="h-3 w-3" />
                            ) : (
                              <Play className="h-3 w-3" />
                            )}
                            <span>{t.isActive ? "Pause" : "Enable"}</span>
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => handleDeleteTeam(t)}
                            className="h-7 w-7 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {teams.map((t) => (
                <div key={t.id} className="p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {t.name}
                      </div>
                      {t.description && (
                        <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                          {t.description}
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold border shrink-0 ${
                        t.isActive
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      {t.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                    <span className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200 font-semibold">
                      {t.memberIds.length} members
                    </span>
                    <span className="px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 font-bold">
                      Max {t.maxActiveLeads}
                    </span>
                    <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-600 font-semibold capitalize">
                      {t.allocationMode.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => openEditTeam(t)}
                      className="h-8 px-2.5 gap-1 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={togglingId === t.id}
                      onClick={() => handleToggleTeam(t)}
                      className="h-8 px-2.5 gap-1 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {togglingId === t.id && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      <span>{t.isActive ? "Pause" : "Enable"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() => handleDeleteTeam(t)}
                      className="h-8 w-8 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )
      ) : activeTab === "routing" ? (
        rules.length === 0 ? (
          <div className="rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 p-8 text-center space-y-3">
            <p className="text-xs font-semibold text-slate-600">
              No routing rules configured yet
            </p>
            <Button
              type="button"
              size="sm"
              disabled={sources.length === 0 || teams.length === 0}
              onClick={openCreateRule}
              className="h-9 px-4 gap-1.5 rounded-md bg-primary text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Connect Source to Team</span>
            </Button>
          </div>
        ) : (
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
            <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-amber-50/40 dark:bg-zinc-900 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-amber-100 text-amber-600">
                  <GitBranch className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Source → Team Routing Rules
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-sm bg-white border border-amber-200/80 text-[10.5px] font-semibold text-amber-700">
                {rules.length} {rules.length === 1 ? "rule" : "rules"}
              </span>
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Lead Source</TableHead>
                    <TableHead>Target Team</TableHead>
                    <TableHead>Routing Type</TableHead>
                    <TableHead>Team Order</TableHead>
                    <TableHead>Weight</TableHead>
                    <TableHead>Live Status</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rules.map((r) => {
                    const src = sourceMap.get(r.sourceId);
                    const tm = teamMap.get(r.teamId);
                    return (
                      <TableRow key={r.id}>
                        <TableCell className="py-2.5 align-middle">
                          <div className="inline-flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-sm bg-purple-50 text-purple-700 border border-purple-200/80 text-xs font-semibold">
                              {src?.name || "Unknown Source"}
                            </span>
                            {src?.code && (
                              <span className="text-[10.5px] font-mono text-slate-400">
                                {src.code}
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-sky-50 text-sky-700 border border-sky-200/80 text-xs font-semibold">
                            <Users className="h-3 w-3" />
                            {tm?.name || "Unknown Team"}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          <span
                            className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold ${
                              r.mode === "primary"
                                ? "bg-indigo-50 text-indigo-700 border border-indigo-200/80"
                                : r.mode === "weighted"
                                ? "bg-violet-50 text-violet-700 border border-violet-200/80"
                                : "bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300"
                            }`}
                          >
                            {r.mode === "primary"
                              ? "Primary"
                              : r.mode === "weighted"
                              ? "Weighted"
                              : "Fallback"}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          <span className="inline-flex px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold">
                            {r.priority === 1
                              ? "1st (P1)"
                              : r.priority === 2
                              ? "2nd (P2)"
                              : r.priority === 3
                              ? "3rd (P3)"
                              : `${r.priority}th (P${r.priority})`}
                          </span>
                        </TableCell>
                        <TableCell className="py-2.5 align-middle text-xs font-semibold text-slate-600 dark:text-zinc-300 tabular-nums">
                          {r.mode === "weighted" ? `${r.weight}%` : "—"}
                        </TableCell>
                        <TableCell className="py-2.5 align-middle">
                          {(() => {
                            const isTeamActive = tm?.isActive !== false;
                            const teamOnlineCount = (tm?.memberIds || []).filter((mId) =>
                              employees.some(
                                (e) =>
                                  e.memberId === mId &&
                                  e.availabilityStatus === "ONLINE" &&
                                  e.autoDistributionEnabled !== false
                              )
                            ).length;
                            const blockingHigherRule = [...rules]
                              .sort((a, b) => (a.priority || 1) - (b.priority || 1))
                              .find((other) => {
                                if (
                                  other.sourceId !== r.sourceId ||
                                  other.teamId === r.teamId ||
                                  (other.priority || 1) >= (r.priority || 1)
                                ) {
                                  return false;
                                }
                                const otherTeam = teamMap.get(other.teamId);
                                if (!otherTeam || otherTeam.isActive === false) return false;
                                return (otherTeam.memberIds || []).some((mId) =>
                                  employees.some(
                                    (e) =>
                                      e.memberId === mId &&
                                      e.availabilityStatus === "ONLINE" &&
                                      e.autoDistributionEnabled !== false
                                  )
                                );
                              });

                            if (!isTeamActive) {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-slate-100 text-slate-500 border border-slate-200 text-[10.5px] font-semibold">
                                  Team Paused
                                </span>
                              );
                            }
                            if (blockingHigherRule) {
                              const blockingTeamName =
                                teamMap.get(blockingHigherRule.teamId)?.name || "Primary Team";
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200/80 text-[10.5px] font-semibold">
                                  <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                                  Waiting ({blockingTeamName} online)
                                </span>
                              );
                            }
                            if (teamOnlineCount > 0) {
                              return (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10.5px] font-semibold">
                                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                  Active ({teamOnlineCount} online)
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-slate-100 text-slate-500 border border-slate-200 text-[10.5px] font-semibold">
                                <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
                                Team Offline
                              </span>
                            );
                          })()}
                        </TableCell>
                        <TableCell className="py-2.5 align-middle text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() => openEditRule(r)}
                              title="Edit rule"
                              aria-label="Edit rule"
                              className="h-7 w-7 text-slate-600 hover:bg-slate-50 dark:hover:bg-zinc-800 border-slate-200 dark:border-zinc-700 rounded-md cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() =>
                                handleDeleteRule(
                                  r.id,
                                  `${src?.name || "Source"} → ${tm?.name || "Team"}`
                                )
                              }
                              className="h-7 w-7 text-rose-600 hover:bg-rose-50 border-slate-200 dark:border-zinc-700 rounded-md cursor-pointer"
                              aria-label="Delete rule"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {rules.map((r) => {
                const src = sourceMap.get(r.sourceId);
                const tm = teamMap.get(r.teamId);
                return (
                  <div
                    key={r.id}
                    className="p-3.5 flex items-center justify-between gap-2.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold min-w-0">
                      <span className="px-2 py-0.5 rounded-sm bg-purple-50 text-purple-700 border border-purple-200">
                        {src?.name || "Unknown Source"}
                      </span>
                      <ArrowRight className="h-3 w-3 text-slate-400 shrink-0" />
                      <span className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200">
                        {tm?.name || "Unknown Team"}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-sm bg-primary/10 text-primary text-[10.5px] font-bold">
                        P{r.priority}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => openEditRule(r)}
                        className="h-8 w-8 text-slate-600 hover:bg-slate-50 rounded-md cursor-pointer"
                        aria-label="Edit rule"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() =>
                          handleDeleteRule(
                            r.id,
                            `${src?.name || "Source"} → ${tm?.name || "Team"}`
                          )
                        }
                        className="h-8 w-8 text-rose-600 hover:bg-rose-50 rounded-md cursor-pointer"
                        aria-label="Delete rule"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )
      ) : (
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
          <div className="px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-emerald-50/40 dark:bg-zinc-900 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-emerald-100 text-emerald-600">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Employee Distribution Access
              </span>
            </div>
            <span className="px-2 py-0.5 rounded-sm bg-white border border-emerald-200/80 text-[10.5px] font-semibold text-emerald-700">
              {employees.length} {employees.length === 1 ? "member" : "members"}
            </span>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Employee</TableHead>
                  <TableHead>Auto-Distribute</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Teams</TableHead>
                  <TableHead>Allowed Sources</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {employees.map((emp) => (
                  <TableRow key={emp.memberId}>
                    <TableCell className="py-2 align-middle">
                      <div className="flex items-center gap-2.5">
                        <MemberAvatar
                          name={emp.name}
                          initials={getInitials(emp.name)}
                          avatar={emp.avatar}
                          size="lg"
                        />
                        <div className="min-w-0 leading-tight">
                          <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                            {emp.name}
                          </div>
                          <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                            {emp.email}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="py-2 align-middle">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10.5px] font-semibold border ${
                          emp.autoDistributionEnabled
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-100 text-slate-500 border-slate-200"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            emp.autoDistributionEnabled
                              ? "bg-emerald-500"
                              : "bg-slate-400"
                          }`}
                        />
                        {emp.autoDistributionEnabled ? "Auto On" : "Auto Off"}
                      </span>
                    </TableCell>
                    <TableCell className="py-2 align-middle">
                      <span className="inline-flex px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold tabular-nums">
                        {emp.maxActiveLeads} {emp.maxActiveLeads === 1 ? "lead" : "leads"}
                      </span>
                    </TableCell>
                    <TableCell className="py-2 align-middle">
                      {emp.teams.length === 0 ? (
                        <span className="text-xs text-slate-400">—</span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {emp.teams.map((t) => (
                            <span
                              key={t.id}
                              className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200/80 text-[10.5px] font-semibold"
                            >
                              {t.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="py-2 align-middle">
                      {emp.allowedSourceIds.length === 0 ? (
                        <span className="px-2 py-0.5 rounded-sm bg-slate-100 text-slate-600 border border-slate-200/80 text-[10.5px] font-medium">
                          All Sources
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1">
                          {emp.allowedSourceIds
                            .map((id) => sourceMap.get(id))
                            .filter(Boolean)
                            .map((src) => (
                              <span
                                key={src!.id}
                                className="px-2 py-0.5 rounded-sm bg-purple-50 text-purple-700 border border-purple-200/80 text-[10.5px] font-semibold"
                              >
                                {src!.name}
                              </span>
                            ))}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="py-2 align-middle text-right">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditEmployee(emp)}
                        className="h-7 px-2.5 gap-1 text-[11px] font-semibold rounded-md cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Configure</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards (< md) */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
            {employees.map((emp) => (
              <div key={emp.memberId} className="p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MemberAvatar
                      name={emp.name}
                      initials={getInitials(emp.name)}
                      avatar={emp.avatar}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                        {emp.name}
                      </div>
                      <div className="text-[10.5px] text-slate-400 truncate">
                        {emp.email}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => openEditEmployee(emp)}
                    className="h-7 px-2.5 gap-1 text-[11px] font-semibold rounded-md shrink-0 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Configure</span>
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                  <span
                    className={`px-2 py-0.5 rounded-sm font-semibold border ${
                      emp.autoDistributionEnabled
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}
                  >
                    {emp.autoDistributionEnabled ? "Auto On" : "Auto Off"}
                  </span>
                  <span className="px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 font-bold">
                    Cap: {emp.maxActiveLeads}
                  </span>
                  {emp.teams.map((t) => (
                    <span
                      key={t.id}
                      className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200 font-semibold"
                    >
                      {t.name}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Source Modal */}
      <Dialog open={isSourceModalOpen} onOpenChange={setIsSourceModalOpen}>
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[440px] rounded-sm bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 shadow-xl overflow-hidden">
          <DialogHeader className="px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 text-left">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-violet-50 text-violet-600 border border-violet-200/80">
                <Layers className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  {editingSource ? "Edit Lead Source" : "Add Lead Source"}
                </DialogTitle>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Configure source priority &amp; not-connected cooldown
                </p>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleSaveSource} className="p-4 space-y-3.5">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Name *
              </label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g. Facebook Ads"
                className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary"
                required
              />
            </div>
            {!editingSource && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Code (optional)
                </label>
                <input
                  type="text"
                  value={sourceCode}
                  onChange={(e) => setSourceCode(e.target.value)}
                  placeholder="e.g. facebook_ads"
                  className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-mono focus:outline-none focus:border-primary"
                />
              </div>
            )}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Priority
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-primary">
                    P
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={sourcePriority}
                    onChange={(e) => setSourcePriority(e.target.value)}
                    className="w-full h-9 pl-6 pr-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Description
                </label>
                <input
                  type="text"
                  value={sourceDesc}
                  onChange={(e) => setSourceDesc(e.target.value)}
                  placeholder="Optional"
                  className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary"
                />
              </div>
            </div>
            <div className="space-y-2.5 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-amber-50 text-amber-600 border border-amber-200/80">
                    <Clock className="h-3 w-3" />
                  </span>
                  <label className="text-xs font-bold text-slate-700 dark:text-zinc-200">
                    Not Connected Cooldown
                  </label>
                </div>
                <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200/80 text-[10.5px] font-bold tabular-nums">
                  {Number(sourceCooldownMinutes) === 0
                    ? "No hold"
                    : Number(sourceCooldownMinutes) >= 60 &&
                      Number(sourceCooldownMinutes) % 60 === 0
                    ? `${Number(sourceCooldownMinutes) / 60} hr`
                    : `${Number(sourceCooldownMinutes) || 0} min`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {[
                  { label: "None", val: "0" },
                  { label: "+1h", val: "60" },
                  { label: "+3h", val: "180" },
                ].map((p) => (
                  <button
                    key={p.val}
                    type="button"
                    onClick={() => setSourceCooldownMinutes(p.val)}
                    className={`h-8 min-w-[56px] px-3 rounded-sm text-[11px] font-semibold border cursor-pointer transition-all focus:outline-none shrink-0 ${
                      sourceCooldownMinutes === p.val
                        ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                        : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
                <div className="relative flex-1 min-w-[84px]">
                  <input
                    type="number"
                    min={0}
                    value={sourceCooldownMinutes}
                    onChange={(e) => setSourceCooldownMinutes(e.target.value)}
                    placeholder="Custom"
                    className="w-full h-8 pl-1.5 pr-8 border-0 border-b-2 border-slate-300 dark:border-zinc-700 rounded-none bg-transparent text-xs font-semibold tabular-nums focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10.5px] font-semibold text-slate-400">
                    min
                  </span>
                </div>
              </div>
            </div>
            <div className="pt-1 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSourceModalOpen(false)}
                className="h-10 gap-1.5 text-xs font-semibold rounded-sm cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
              <Button
                type="submit"
                disabled={isSavingSource}
                className="h-10 gap-1.5 text-xs font-bold rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
              >
                {isSavingSource ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
                <span>{isSavingSource ? "Saving..." : "Save Source"}</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Team Modal */}
      <Dialog open={isTeamModalOpen} onOpenChange={setIsTeamModalOpen}>
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[440px] rounded-md bg-white dark:bg-zinc-900 border border-slate-200/80 overflow-hidden">
          <DialogHeader className="px-4 py-3.5 border-b border-slate-100 text-left">
            <DialogTitle className="text-sm font-bold">
              {editingTeam ? "Edit Team" : "Create Team"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveTeam} className="p-4 space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Team Name *</label>
              <input
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="e.g. Sales Team A"
                className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs focus:outline-none focus:border-primary"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Max Active Leads</label>
                <input
                  type="number"
                  min={1}
                  value={teamCapacity}
                  onChange={(e) => setTeamCapacity(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs focus:outline-none focus:border-primary"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Algorithm</label>
                <Select
                  value={teamMode}
                  onValueChange={(v) =>
                    setTeamMode(v === "weighted" ? "weighted" : "round_robin")
                  }
                >
                  <SelectTrigger className="h-9 rounded-md border-slate-200 bg-white text-xs font-medium">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="round_robin" className="text-xs">
                      Round Robin
                    </SelectItem>
                    <SelectItem value="weighted" className="text-xs">
                      Weighted
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <MemberMultiSelector
              label="Team Members"
              members={employees.map((emp) => ({
                id: emp.memberId,
                name: emp.name,
                email: emp.email,
                avatar: emp.avatar,
                initials: getInitials(emp.name),
              }))}
              selectedIds={teamMembers}
              onChange={setTeamMembers}
              maxHeightClassName="max-h-52"
              showSelectAll
            />
            <div className="pt-2 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTeamModalOpen(false)}
                className="h-9 text-xs font-semibold rounded-md cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingTeam}
                className="h-9 text-xs font-bold rounded-md bg-primary text-primary-foreground cursor-pointer"
              >
                {isSavingTeam ? "Saving..." : "Save Team"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Routing Rule Modal */}
      <Dialog
        open={isRuleModalOpen}
        onOpenChange={(open) => {
          setIsRuleModalOpen(open);
          if (!open) setRuleError("");
        }}
      >
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[460px] rounded-xl bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 shadow-xl overflow-hidden">
          <DialogHeader className="px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 text-left">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 border border-amber-200/80">
                <GitBranch className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  {editingRuleId ? "Edit Routing Rule" : "Connect Sources to Team"}
                </DialogTitle>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {editingRuleId
                    ? "Update target team, routing mode, priority, or weight %"
                    : "Route incoming leads from selected sources to a calling team"}
                </p>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSaveRule} className="p-4 space-y-4">
            {/* Sources Multi-Select (locked to source when editing) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-violet-50 text-violet-600">
                    <Layers className="h-3 w-3" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    {editingRuleId ? "Lead Source" : "Sources"}
                  </span>
                  {!editingRuleId && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border tabular-nums ${
                        ruleSourceIds.length > 0
                          ? "bg-primary/10 text-primary border-primary/25"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      {ruleSourceIds.length} selected
                    </span>
                  )}
                </div>
                {!editingRuleId && (
                  <div className="flex items-center gap-2.5">
                    {sources.length > 1 && ruleSourceIds.length < sources.length && (
                      <button
                        type="button"
                        onClick={() => setRuleSourceIds(sources.map((s) => s.id))}
                        className="text-[11px] font-semibold text-slate-500 hover:text-primary cursor-pointer"
                      >
                        Select all
                      </button>
                    )}
                    {ruleSourceIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRuleSourceIds([])}
                        className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 p-2.5 max-h-36 overflow-y-auto">
                {editingRuleId ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200/80 text-xs font-semibold">
                    <span>
                      {sourceMap.get(ruleSourceIds[0])?.name || "Unknown Source"}
                    </span>
                  </div>
                ) : sources.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">
                    No lead sources available
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {sources.map((s) => {
                      const selected = ruleSourceIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() =>
                            setRuleSourceIds((prev) =>
                              prev.includes(s.id)
                                ? prev.filter((x) => x !== s.id)
                                : [...prev, s.id]
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 cursor-pointer ${
                            selected
                              ? "bg-primary/10 border-primary text-primary shadow-2xs"
                              : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 items-center justify-center rounded border transition-colors ${
                              selected
                                ? "bg-primary border-primary text-primary-foreground"
                                : "border-slate-300 bg-white dark:bg-zinc-950"
                            }`}
                          >
                            {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                          <span>{s.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Target Team */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-600">
                  <Users className="h-3 w-3" />
                </span>
                <label className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                  Target Team *
                </label>
              </div>
              <Select value={ruleTeamId} onValueChange={setRuleTeamId}>
                <SelectTrigger className="w-full h-9 text-xs font-semibold bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-700 rounded-lg">
                  <SelectValue placeholder="Select a team" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((t) => (
                    <SelectItem key={t.id} value={t.id} className="text-xs">
                      <span className="flex items-center gap-2">
                        <span className="font-semibold">{t.name}</span>
                        <span className="text-[10.5px] text-slate-400">
                          ({t.memberIds?.length || 0} members)
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Routing Strategy Card */}
            {(() => {
              const requestedWeight = Number(ruleWeight) || 0;
              const maxUsedWeightOnSelected = ruleSourceIds.reduce((maxUsed, sId) => {
                const usedForSource = rules
                  .filter(
                    (r) =>
                      r.sourceId === sId &&
                      r.mode === "weighted" &&
                      (editingRuleId ? r.id !== editingRuleId : r.teamId !== ruleTeamId)
                  )
                  .reduce((sum, r) => sum + (Number(r.weight) || 0), 0);
                return Math.max(maxUsed, usedForSource);
              }, 0);
              const remainingWeight = Math.max(0, 100 - maxUsedWeightOnSelected);
              const hasWeightOverflow =
                ruleMode === "weighted" &&
                (requestedWeight < 1 ||
                  requestedWeight > 100 ||
                  maxUsedWeightOnSelected + requestedWeight > 100);

              const hasPrimaryConflict =
                ruleMode === "primary" &&
                rules.some(
                  (r) =>
                    ruleSourceIds.includes(r.sourceId) &&
                    r.mode === "primary" &&
                    (editingRuleId ? r.id !== editingRuleId : r.teamId !== ruleTeamId)
                );

              const conflictMessage =
                ruleError ||
                (hasPrimaryConflict
                  ? "This source already has a Primary team. Only 1 Primary team is allowed per source — add this team as Priority (P2+) fallback instead."
                  : hasWeightOverflow
                  ? `Total weight for a source cannot exceed 100% (${maxUsedWeightOnSelected}% already allocated, ${remainingWeight}% remaining).`
                  : "");

              return (
                <>
                  <div className="rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-3 space-y-2.5">
                    <div
                      className={`grid gap-2.5 ${
                        ruleMode === "primary" ? "grid-cols-1" : "grid-cols-2"
                      }`}
                    >
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                          Routing Type
                        </label>
                        <Select
                          value={ruleMode}
                          onValueChange={(v) => {
                            setRuleError("");
                            const next = v as "primary" | "priority" | "weighted";
                            setRuleMode(next);
                            if (next === "priority" && rulePriority === "1") {
                              setRulePriority("2");
                            }
                          }}
                        >
                          <SelectTrigger className="w-full h-9 text-xs font-semibold bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 rounded-lg">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="primary" className="text-xs">
                              Primary (1st Team)
                            </SelectItem>
                            <SelectItem value="priority" className="text-xs">
                              Fallback (2nd, 3rd...)
                            </SelectItem>
                            <SelectItem value="weighted" className="text-xs">
                              Weighted (%)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {ruleMode === "priority" && (
                        <div className="space-y-1">
                          <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                            Fallback Order
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] font-bold text-amber-600">
                              P
                            </span>
                            <input
                              type="number"
                              min={1}
                              value={rulePriority}
                              onChange={(e) => setRulePriority(e.target.value)}
                              className="w-full h-9 pl-6 pr-2.5 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold tabular-nums focus:outline-none focus:border-primary"
                            />
                          </div>
                        </div>
                      )}

                      {ruleMode === "weighted" && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-bold text-slate-600 dark:text-zinc-300">
                              Weight
                            </label>
                            <span className="text-[10px] font-semibold text-slate-400">
                              {remainingWeight}% left
                            </span>
                          </div>
                          <div className="relative">
                            <input
                              type="number"
                              min={1}
                              max={100}
                              value={ruleWeight}
                              onChange={(e) => {
                                setRuleError("");
                                setRuleWeight(e.target.value);
                              }}
                              className={`w-full h-9 pl-2.5 pr-6 rounded-lg border bg-white dark:bg-zinc-900 text-xs font-semibold tabular-nums focus:outline-none ${
                                hasWeightOverflow
                                  ? "border-rose-400 focus:border-rose-500 text-rose-600"
                                  : "border-slate-200 dark:border-zinc-700 focus:border-primary"
                              }`}
                            />
                            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
                              %
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug">
                      {ruleMode === "priority"
                        ? "Fallback chain: P2 activates only when P1 (Primary) team is offline; P3 activates only when both P1 and P2 are offline."
                        : ruleMode === "weighted"
                        ? `Leads split across teams by Weight % (total across all teams for a source cannot exceed 100%).`
                        : "1st Team (P1) — this team owns the source whenever at least one member is online."}
                    </p>
                  </div>

                  {conflictMessage && (
                    <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                      {conflictMessage}
                    </div>
                  )}
                  <div className="pt-1 grid grid-cols-2 gap-2.5">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsRuleModalOpen(false)}
                      className="h-9 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        isSavingRule ||
                        ruleSourceIds.length === 0 ||
                        !ruleTeamId ||
                        hasPrimaryConflict ||
                        hasWeightOverflow
                      }
                      className="h-9 gap-1.5 text-xs font-bold rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
                    >
                      {isSavingRule && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>
                        {isSavingRule
                          ? "Saving..."
                          : editingRuleId
                          ? "Update Rule"
                          : "Save Rule"}
                      </span>
                    </Button>
                  </div>
                </>
              );
            })()}
          </form>
        </DialogContent>
      </Dialog>

      {/* Employee Access Modal */}
      <Dialog
        open={Boolean(editingEmployee)}
        onOpenChange={(open) => !open && setEditingEmployee(null)}
      >
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[420px] rounded-md bg-white dark:bg-zinc-900 border border-slate-200/80 overflow-hidden">
          <DialogHeader className="px-4 py-3.5 border-b border-slate-100 text-left">
            <DialogTitle className="text-sm font-bold">
              {editingEmployee?.name} — Distribution Access
            </DialogTitle>
          </DialogHeader>
          <div className="p-4 space-y-3.5">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Fresh Lead Capacity
                </label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={empCapacity}
                  onChange={(e) => setEmpCapacity(e.target.value)}
                  className="w-full h-9 px-3 rounded-md border border-slate-200 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Auto-Distribution
                </label>
                <button
                  type="button"
                  onClick={() => setEmpAutoEnabled((v) => !v)}
                  className={`w-full h-9 px-3 rounded-md border text-xs font-semibold cursor-pointer ${
                    empAutoEnabled
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                      : "bg-slate-50 border-slate-200 text-slate-500"
                  }`}
                >
                  {empAutoEnabled ? "Enabled" : "Disabled"}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Authorized Sources
              </label>
              <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-md">
                {sources.map((s) => {
                  const selected = empSources.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setEmpSources((prev) =>
                          prev.includes(s.id)
                            ? prev.filter((x) => x !== s.id)
                            : [...prev, s.id]
                        )
                      }
                      className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs cursor-pointer ${
                        selected ? "bg-primary/5 font-semibold" : "hover:bg-slate-50"
                      }`}
                    >
                      <span>{s.name}</span>
                      <span
                        className={`flex h-4 w-4 items-center justify-center rounded-sm border ${
                          selected
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-slate-300"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingEmployee(null)}
                className="h-9 text-xs font-semibold rounded-md cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={isSavingEmp}
                onClick={handleSaveEmployee}
                className="h-9 text-xs font-bold rounded-md bg-primary text-primary-foreground cursor-pointer"
              >
                {isSavingEmp ? "Saving..." : "Save"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      {/* Delete Confirmation Modal */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && !isDeleting && setDeleteTarget(null)}
      >
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[380px] rounded-md bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
          <div className="p-5 text-center space-y-3">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-rose-50 dark:bg-rose-950/40 text-rose-600 border border-rose-200/80 dark:border-rose-800">
              <Trash2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Delete {deleteTarget?.name}?
              </DialogTitle>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {deleteTarget?.subtitle}
              </p>
            </div>
          </div>
          <div className="px-4 py-3 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
              className="h-9 text-xs font-semibold rounded-md cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
              className="h-9 gap-1.5 text-xs font-bold rounded-md bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
            >
              {isDeleting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{isDeleting ? "Deleting..." : "Delete"}</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
