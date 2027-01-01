"use client";

import { useCallback, useEffect, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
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
import { MemberAvatar } from "@/components/pages/leads/components/lead-table-cell-renderers";
import { MemberMultiSelector } from "@/components/ui/member-multi-selector";
import { GlobalLoader } from "@/components/global";
import { RoutingGraph } from "./routing-graph";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  GitBranch,
  Layers,
  Loader2,
  MessageCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  Warehouse,
  X,
} from "lucide-react";

interface LeadGodownItem {
  id: string;
  name: string;
  description: string;
  priority: number;
  notConnectedCooldownMinutes?: number;
  maxNotConnectedAttempts?: number;
  followUpRetentionMinutes?: number;
  isActive: boolean;
  sourceIds: string[];
  sources: { id: string; name: string; code: string; isActive: boolean }[];
  waitingCount: number;
  cooldownCount: number;
  assignedCount: number;
}

interface LeadSourceItem {
  id: string;
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  priority: number;
  godownId?: string;
  godownName?: string;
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
  godownOrder?: string[];
  isActive: boolean;
}

interface RoutingRuleItem {
  id: string;
  godownId: string;
  sourceId?: string;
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

type HubTab = "monitor" | "routing" | "employees";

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
  godownDispositions?: {
    id: string;
    name: string;
    priority: number;
    isActive: boolean;
    total: number;
    counts: {
      new: number;
      not_connected: number;
      call_again?: number;
      in_discussion: number;
      converted: number;
      not_interested: number;
      invalid_number: number;
    };
  }[];
}

export function LeadDistributionHub() {
  const { activeOrgId, activeOrg } = useOrganisation();
  const { isConnected, subscribe } = useRealtime();
  const isAdmin = hasPermission(activeOrg, PERMISSIONS.DISTRIBUTION_MANAGE);

  const [activeTab, setActiveTab] = useState<HubTab>("monitor");
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [managerBusyId, setManagerBusyId] = useState<string>("");
  const [godowns, setGodowns] = useState<LeadGodownItem[]>([]);
  const [sources, setSources] = useState<LeadSourceItem[]>([]);
  const [teams, setTeams] = useState<LeadTeamItem[]>([]);
  const [rules, setRules] = useState<RoutingRuleItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeAccessItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Godown Modal
  const [isGodownModalOpen, setIsGodownModalOpen] = useState(false);
  const [editingGodown, setEditingGodown] = useState<LeadGodownItem | null>(null);
  const [godownName, setGodownName] = useState("");
  const [godownDesc, setGodownDesc] = useState("");
  const [godownCooldownMinutes, setGodownCooldownMinutes] = useState("180");
  const [godownMaxAttempts, setGodownMaxAttempts] = useState("0");
  const [godownRetentionHours, setGodownRetentionHours] = useState("48");
  const [godownSourceIds, setGodownSourceIds] = useState<string[]>([]);
  const [isSavingGodown, setIsSavingGodown] = useState(false);
  const [godownError, setGodownError] = useState("");

  // Source Modal
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<LeadSourceItem | null>(null);
  const [sourceName, setSourceName] = useState("");
  const [sourceCode, setSourceCode] = useState("");
  const [sourceDesc, setSourceDesc] = useState("");
  const [sourceGodownId, setSourceGodownId] = useState("");
  const [isSavingSource, setIsSavingSource] = useState(false);

  // Team Modal
  const [isTeamModalOpen, setIsTeamModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<LeadTeamItem | null>(null);
  const [teamName, setTeamName] = useState("");
  const [teamDesc, setTeamDesc] = useState("");
  const [teamCapacity, setTeamCapacity] = useState("20");
  const [teamMode, setTeamMode] = useState<"round_robin" | "weighted">("round_robin");
  const [teamMembers, setTeamMembers] = useState<string[]>([]);
  const [teamGodownOrder, setTeamGodownOrder] = useState<string[]>([]);
  const [isSavingTeam, setIsSavingTeam] = useState(false);

  // Routing Modal (supports connecting multiple godowns to a team with priority)
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleGodownIds, setRuleGodownIds] = useState<string[]>([]);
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
    type: "godown" | "source" | "team" | "rule";
    id: string;
    name: string;
    subtitle: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadAll = useCallback(async (silent = false) => {
    if (!activeOrgId || !isAdmin) {
      setIsLoading(false);
      return;
    }
    if (!silent) setIsLoading(true);
    setErrorMsg("");
    try {
      const q = `organisationId=${encodeURIComponent(activeOrgId)}`;
      const [gRes, sRes, tRes, rRes, eRes, oRes] = await Promise.all([
        fetch(`/api/lead-distribution/godowns?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/sources?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/teams?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/routing?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/employee-access?${q}`, { cache: "no-store" }),
        fetch(`/api/lead-distribution/overview?${q}`, { cache: "no-store" }),
      ]);
      const [gData, sData, tData, rData, eData, oData] = await Promise.all([
        gRes.json(),
        sRes.json(),
        tRes.json(),
        rRes.json(),
        eRes.json(),
        oRes.json(),
      ]);
      if (!sRes.ok) throw new Error(sData?.error || "Failed to load sources");
      setGodowns(Array.isArray(gData?.godowns) ? gData.godowns : []);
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

  // --- Godown Handlers ---
  const openCreateGodown = () => {
    setEditingGodown(null);
    setGodownError("");
    setGodownName("");
    setGodownDesc("");
    setGodownCooldownMinutes("180");
    setGodownMaxAttempts("0");
    setGodownRetentionHours("48");
    setGodownSourceIds([]);
    setIsGodownModalOpen(true);
  };

  const openEditGodown = (g: LeadGodownItem) => {
    setEditingGodown(g);
    setGodownError("");
    setGodownName(g.name);
    setGodownDesc(g.description);
    setGodownCooldownMinutes(
      String(
        typeof g.notConnectedCooldownMinutes === "number"
          ? g.notConnectedCooldownMinutes
          : 180
      )
    );
    setGodownMaxAttempts(
      String(
        typeof g.maxNotConnectedAttempts === "number"
          ? g.maxNotConnectedAttempts
          : 0
      )
    );
    setGodownRetentionHours(
      String(
        typeof g.followUpRetentionMinutes === "number"
          ? Math.round(g.followUpRetentionMinutes / 60)
          : 0
      )
    );
    setGodownSourceIds(g.sourceIds || []);
    setIsGodownModalOpen(true);
  };

  const handleSaveGodown = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || !godownName.trim()) return;
    setIsSavingGodown(true);
    setGodownError("");
    try {
      const res = await fetch("/api/lead-distribution/godowns", {
        method: editingGodown ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingGodown ? { id: editingGodown.id } : {}),
          organisationId: activeOrgId,
          name: godownName.trim(),
          description: godownDesc.trim(),
          notConnectedCooldownMinutes: Math.max(0, Number(godownCooldownMinutes) || 0),
          maxNotConnectedAttempts: Math.max(0, Number(godownMaxAttempts) || 0),
          followUpRetentionMinutes: Math.max(0, (Number(godownRetentionHours) || 0) * 60),
          sourceIds: godownSourceIds,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        setGodownError(errJson.error || "Failed to save godown");
        return;
      }
      setIsGodownModalOpen(false);
      await loadAll();
    } finally {
      setIsSavingGodown(false);
    }
  };

  const handleDeleteGodown = (g: LeadGodownItem) => {
    setDeleteTarget({
      type: "godown",
      id: g.id,
      name: g.name,
      subtitle:
        "Connected sources will be unlinked (leads stay safe) and routing rules for this godown will be removed.",
    });
  };

  // --- Source Handlers ---
  const openCreateSource = () => {
    setEditingSource(null);
    setSourceName("");
    setSourceCode("");
    setSourceDesc("");
    setSourceGodownId(godowns[0]?.id || "");
    setIsSourceModalOpen(true);
  };

  const openEditSource = (s: LeadSourceItem) => {
    setEditingSource(s);
    setSourceName(s.name);
    setSourceCode(s.code);
    setSourceDesc(s.description);
    setSourceGodownId(s.godownId || "");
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
          godownId: sourceGodownId || "",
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
    setTeamGodownOrder([]);
    setIsTeamModalOpen(true);
  };

  const openEditTeam = (t: LeadTeamItem) => {
    setEditingTeam(t);
    setTeamName(t.name);
    setTeamDesc(t.description);
    setTeamCapacity(String(t.maxActiveLeads));
    setTeamMode(t.allocationMode);
    setTeamMembers(t.memberIds || []);
    const routedGodownIds = Array.from(
      new Set(rules.filter((r) => r.teamId === t.id).map((r) => r.godownId))
    );
    const savedOrder = (t.godownOrder || []).filter((gid) =>
      routedGodownIds.includes(gid)
    );
    const missing = routedGodownIds.filter((gid) => !savedOrder.includes(gid));
    setTeamGodownOrder([...savedOrder, ...missing]);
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
          godownOrder: teamGodownOrder,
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

  const handleDeleteTeam = (t: LeadTeamItem) => {
    setDeleteTarget({
      type: "team",
      id: t.id,
      name: t.name,
      subtitle: "This will remove the team and its routing rules.",
    });
  };

  // --- Routing Handlers ---
  const openCreateRule = (preselectedGodownId?: string) => {
    setEditingRuleId(null);
    setRuleError("");
    const initialGodown = preselectedGodownId || godowns[0]?.id || "";
    setRuleGodownIds(initialGodown ? [initialGodown] : []);
    setRuleTeamId(teams[0]?.id || "");
    setRuleMode("priority");
    setRulePriority("1");
    setRuleWeight("100");
    setIsRuleModalOpen(true);
  };

  const openEditRule = (rule: RoutingRuleItem) => {
    setEditingRuleId(rule.id);
    setRuleError("");
    setRuleGodownIds([rule.godownId]);
    setRuleTeamId(rule.teamId);
    setRuleMode(rule.mode);
    setRulePriority(String(rule.priority || 1));
    setRuleWeight(String(rule.weight || 100));
    setIsRuleModalOpen(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || ruleGodownIds.length === 0 || !ruleTeamId) return;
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
        ruleGodownIds.map((gId) =>
          fetch("/api/lead-distribution/routing", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              organisationId: activeOrgId,
              godownId: gId,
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
      subtitle: "Leads from this godown will stop routing to this team.",
    });
  };

  const handleConfirmDelete = async () => {
    if (!activeOrgId || !deleteTarget) return;
    setIsDeleting(true);
    try {
      const endpoint =
        deleteTarget.type === "godown"
          ? "/api/lead-distribution/godowns"
          : deleteTarget.type === "source"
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

  const godownMap = new Map(godowns.map((g) => [g.id, g]));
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
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {[
            {
              id: "monitor" as const,
              label: "Live Monitor",
              icon: Activity,
              iconBg: "bg-primary text-white",
              count: overview?.summary.onlineCount ?? 0,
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
                className={`flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-sm text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "bg-slate-100/80 text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:text-zinc-100"
                }`}
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-xs ${
                    isActive ? "bg-white/20 text-white" : t.iconBg
                  }`}
                >
                  <Icon className="h-2.5 w-2.5 stroke-[2.5]" />
                </span>
                <span>{t.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-sm text-[10px] font-bold tabular-nums leading-none ${
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-white/80 text-slate-600 dark:bg-zinc-900/70 dark:text-zinc-300"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            title={isConnected ? "Live updates connected" : "Offline"}
            aria-label={isConnected ? "Live" : "Offline"}
            className={`inline-flex items-center justify-center gap-1.5 h-8 px-2 sm:px-2.5 rounded-sm text-[11px] font-semibold ${
              isConnected
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                : "bg-slate-100 text-slate-400 dark:bg-zinc-800 dark:text-zinc-500"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isConnected ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
              }`}
            />
            <span className="hidden sm:inline">{isConnected ? "Live" : "Offline"}</span>
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => loadAll(false)}
            disabled={isLoading}
            aria-label="Refresh"
            className="h-8 w-8 rounded-sm bg-slate-100/80 hover:bg-slate-200/70 text-slate-600 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
          {activeTab === "routing" && (
            <Button
              type="button"
              size="sm"
              disabled={godowns.length === 0 || teams.length === 0}
              onClick={() => openCreateRule()}
              className="h-8 px-2.5 sm:px-3 gap-1.5 rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add Rule</span>
            </Button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-sm bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Tab Content */}
      {isLoading ? (
        <GlobalLoader variant="section" label="Loading configuration..." />
      ) : activeTab === "monitor" ? (
        <div className="space-y-3">
          {/* Godown-wise Disposition Breakdown */}
          {(overview?.godownDispositions?.length || 0) > 0 && (
            <div className="bg-white dark:bg-zinc-900 rounded-sm border border-slate-200/70 dark:border-zinc-800 overflow-hidden">
              <div className="px-3 py-2.5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
                    <Layers className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    Godown-wise Disposition Count
                  </span>
                </div>
                <span className="shrink-0 px-2 py-0.5 rounded-sm bg-amber-50 text-[10.5px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 tabular-nums">
                  {overview?.godownDispositions?.length}{" "}
                  {overview?.godownDispositions?.length === 1 ? "godown" : "godowns"}
                </span>
              </div>
              <div className="overflow-x-auto [scrollbar-width:thin]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70 dark:bg-zinc-900/60 hover:bg-slate-50/70 border-b border-slate-100 dark:border-zinc-800">
                      <TableHead className="sticky left-0 z-10 bg-slate-50 dark:bg-zinc-900 border-r border-slate-100 dark:border-zinc-800/80 text-[11px] font-semibold h-8 px-3 whitespace-nowrap min-w-[175px] max-w-[230px]">
                        Godown
                      </TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">New</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">Not Connected</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">Call Again</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">In Discussion</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">Converted</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">Not Interested</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 text-right whitespace-nowrap">Invalid</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-3 text-right whitespace-nowrap">Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {(overview?.godownDispositions || []).map((gd) => (
                      <TableRow key={gd.id} className="group hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 border-b border-slate-100/80 dark:border-zinc-800/60 last:border-b-0">
                        <TableCell className="sticky left-0 z-10 bg-white group-hover:bg-slate-50 dark:bg-zinc-900 dark:group-hover:bg-zinc-800/60 border-r border-slate-100 dark:border-zinc-800/80 py-2 px-3 text-xs font-medium text-slate-800 dark:text-zinc-100 min-w-[175px] max-w-[230px]">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="shrink-0 px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-600 dark:text-zinc-300 tabular-nums">
                              P{gd.priority}
                            </span>
                            <span className="truncate" title={gd.name}>
                              {gd.name}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-sky-700 dark:text-sky-400 whitespace-nowrap">
                          {gd.counts.new}
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap">
                          {gd.counts.not_connected}
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-orange-600 dark:text-orange-400 whitespace-nowrap">
                          {gd.counts.call_again ?? 0}
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-violet-700 dark:text-violet-400 whitespace-nowrap">
                          {gd.counts.in_discussion}
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {gd.counts.converted}
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-rose-700 dark:text-rose-400 whitespace-nowrap">
                          {gd.counts.not_interested}
                        </TableCell>
                        <TableCell className="py-2 px-2.5 text-xs text-right tabular-nums font-medium text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                          {gd.counts.invalid_number}
                        </TableCell>
                        <TableCell className="py-2 px-3 text-xs text-right tabular-nums font-bold text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                          {gd.total}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}

          {/* Team-wise Live Workload Table */}
          {(overview?.teams?.length || 0) > 0 && (
            <div className="bg-white dark:bg-zinc-900 rounded-sm border border-slate-200/70 dark:border-zinc-800 overflow-hidden">
              <div className="px-3 py-2.5 border-b border-slate-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-400">
                      <Users className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 whitespace-nowrap">
                      Team-wise Workload
                    </span>
                  </div>
                  <span className="sm:hidden shrink-0 px-2 py-0.5 rounded-sm bg-sky-50 text-[10.5px] font-semibold text-sky-700 dark:bg-sky-950/50 dark:text-sky-400 tabular-nums">
                    {overview?.teams?.length} {overview?.teams?.length === 1 ? "team" : "teams"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:flex-wrap">
                  <span className="shrink-0 px-2 py-0.5 rounded-sm bg-amber-50 text-[10.5px] font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-400 tabular-nums">
                    Godown: {overview?.summary.totalWaitingGodown ?? 0}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-sm bg-rose-50 text-[10.5px] font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-400 tabular-nums">
                    <span className="sm:hidden">Hold</span>
                    <span className="hidden sm:inline">Hold (Cooldown)</span>:{" "}
                    {overview?.summary.totalCooldownHold ?? 0}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-sm bg-emerald-50 text-[10.5px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400 tabular-nums">
                    Active: {overview?.summary.assignedFreshCount ?? 0}
                  </span>
                  <span className="shrink-0 px-2 py-0.5 rounded-sm bg-violet-50 text-[10.5px] font-semibold text-violet-700 dark:bg-violet-950/50 dark:text-violet-400 tabular-nums">
                    Discussion: {overview?.summary.heldDiscussionCount ?? 0}
                  </span>
                  <span className="hidden sm:inline-flex shrink-0 px-2 py-0.5 rounded-sm bg-sky-50 text-[10.5px] font-semibold text-sky-700 dark:bg-sky-950/50 dark:text-sky-400 tabular-nums">
                    {overview?.teams?.length} {overview?.teams?.length === 1 ? "team" : "teams"}
                  </span>
                </div>
              </div>
              <div className="overflow-x-auto [scrollbar-width:thin]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50/70 dark:bg-zinc-900/60 hover:bg-slate-50/70 border-b border-slate-100 dark:border-zinc-800">
                      <TableHead className="text-[11px] font-semibold h-8 px-3 whitespace-nowrap">Team</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 whitespace-nowrap">Status</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 whitespace-nowrap">Online Members</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-2.5 whitespace-nowrap">Source Availability</TableHead>
                      <TableHead className="text-[11px] font-semibold h-8 px-3 whitespace-nowrap min-w-[160px]">Active Workload</TableHead>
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
                                  const g = godownMap.get(r.godownId);
                                  return Boolean(g && g.isActive);
                                })
                                .sort((a, b) => {
                                  const fullTeam = teamMap.get(tm.id);
                                  const gOrder = fullTeam?.godownOrder || [];
                                  const idxA = gOrder.indexOf(a.godownId);
                                  const idxB = gOrder.indexOf(b.godownId);
                                  const rA = idxA >= 0 ? idxA : Number.MAX_SAFE_INTEGER;
                                  const rB = idxB >= 0 ? idxB : Number.MAX_SAFE_INTEGER;
                                  if (rA !== rB) return rA - rB;
                                  const gA = godownMap.get(a.godownId)?.priority || 1;
                                  const gB = godownMap.get(b.godownId)?.priority || 1;
                                  return gA - gB || (a.priority || 1) - (b.priority || 1);
                                });

                              if (teamRules.length === 0) {
                                return (
                                  <span className="text-[11px] text-slate-400">
                                    No godowns routed
                                  </span>
                                );
                              }

                              const evaluatedRules = teamRules.map((r) => {
                                const g = godownMap.get(r.godownId)!;
                                const blockingHigherRule = [...rules]
                                  .sort((a, b) => (a.priority || 1) - (b.priority || 1))
                                  .find((other) => {
                                    if (
                                      other.godownId !== r.godownId ||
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
                                return { r, g, blockingHigherRule };
                              });

                              const unblockedOnline =
                                tm.isActive && tm.onlineMembers > 0
                                  ? evaluatedRules.filter((item) => !item.blockingHigherRule)
                                  : [];
                              const activeTarget =
                                unblockedOnline.find((item) => (item.g.waitingCount || 0) > 0) ||
                                null;

                              return (
                                <div className="flex flex-wrap gap-1.5">
                                  {evaluatedRules.map(({ r, g, blockingHigherRule }) => {
                                    const isTeamActive = tm.isActive;
                                    const isOnline = tm.onlineMembers > 0;
                                    const hasLeads = (g.waitingCount || 0) > 0;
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
                                      ? `(Active · ${g.waitingCount} waiting)`
                                      : `(Queued: after P${activeTarget?.g.priority || 1})`;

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
                                            ? "Unavailable — 0 leads waiting in this godown"
                                            : isCurrentActive
                                            ? `Active — ${tm.name} is currently pulling from ${g.name}`
                                            : `Queued — will activate after P${activeTarget?.g.priority || 1} finishes`
                                        }
                                        className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border text-[10.5px] font-semibold ${badgeStyle}`}
                                      >
                                        <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
                                        <span className="font-bold opacity-80">
                                          P{g.priority}
                                        </span>
                                        <span className="truncate max-w-[160px]">
                                          {g.name}
                                        </span>
                                        <span className="px-1.5 py-0.2 rounded bg-white/80 dark:bg-zinc-900/60 border border-current/15 text-[9.5px] font-bold tabular-nums">
                                          Waiting: {g.waitingCount || 0} · Hold: {g.cooldownCount || 0} · Active: {g.assignedCount || 0}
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
              {(overview?.employees || []).map((emp) => {
                const isOnline = emp.availabilityStatus === "ONLINE";
                const isBusy = emp.availabilityStatus === "BUSY";
                return (
                  <div
                    key={emp.memberId}
                    className={`px-3 py-2.5 space-y-2 ${
                      isOnline
                        ? "bg-emerald-50/40 dark:bg-emerald-950/20"
                        : isBusy
                        ? "bg-amber-50/35 dark:bg-amber-950/20"
                        : "bg-white dark:bg-zinc-950"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="relative shrink-0">
                          <MemberAvatar
                            name={emp.name}
                            initials={getInitials(emp.name)}
                            avatar={emp.avatar}
                            size="lg"
                          />
                          <span
                            title={emp.availabilityStatus}
                            className={`absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full ring-2 ring-white dark:ring-zinc-950 ${
                              isOnline
                                ? "bg-emerald-500"
                                : isBusy
                                ? "bg-amber-500"
                                : "bg-slate-400"
                            }`}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                            {emp.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            Fresh: {emp.activeFreshCount}/{emp.maxActiveLeads} · Held:{" "}
                            {emp.heldDiscussionCount}
                          </div>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={managerBusyId === emp.memberId}
                        onClick={() =>
                          handleManagerAction(
                            {
                              action: "set_availability",
                              memberId: emp.memberId,
                              status: isOnline ? "OFFLINE" : "ONLINE",
                            },
                            emp.memberId
                          )
                        }
                        className={`h-8 px-3 gap-1.5 text-xs font-semibold rounded-sm cursor-pointer shrink-0 ${
                          isOnline
                            ? "bg-amber-50 text-amber-700 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-300"
                            : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300"
                        }`}
                      >
                        {managerBusyId === emp.memberId ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : isOnline ? (
                          <Pause className="size-3.5" />
                        ) : (
                          <Play className="size-3.5" />
                        )}
                        <span>{isOnline ? "Pause" : "Enable"}</span>
                      </Button>
                    </div>

                    {emp.activeFreshLeads.length > 0 && (
                      <div className="space-y-1.5 pl-9">
                        {emp.activeFreshLeads.map((fl) => (
                          <div
                            key={fl.id}
                            className="rounded-sm bg-slate-50/80 dark:bg-zinc-900/70 px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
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
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : activeTab === "routing" ? (
        <RoutingGraph
          sources={sources}
          godowns={godowns}
          teams={teams}
          rules={rules}
          onlineCountByTeam={Object.fromEntries(
            teams.map((tm) => {
              const ot = overview?.teams?.find((x) => x.id === tm.id);
              const count = ot
                ? ot.onlineMembers
                : (tm.memberIds || []).filter((mId) =>
                    employees.some(
                      (e) =>
                        e.memberId === mId &&
                        e.availabilityStatus === "ONLINE" &&
                        e.autoDistributionEnabled !== false
                    )
                  ).length;
              return [tm.id, count];
            })
          )}
          workloadByTeam={Object.fromEntries(
            teams.map((tm) => {
              const ot = overview?.teams?.find((x) => x.id === tm.id);
              return [tm.id, ot?.currentWorkload || 0];
            })
          )}
          onAddSource={openCreateSource}
          onEditSource={(s) => {
            const full = sourceMap.get(s.id);
            if (full) openEditSource(full);
          }}
          onDeleteSource={(s) => {
            const full = sourceMap.get(s.id);
            if (full) handleDeleteSource(full);
          }}
          onAddGodown={openCreateGodown}
          onEditGodown={(g) => {
            const full = godownMap.get(g.id);
            if (full) openEditGodown(full);
          }}
          onDeleteGodown={(g) => {
            const full = godownMap.get(g.id);
            if (full) handleDeleteGodown(full);
          }}
          onAddTeam={openCreateTeam}
          onEditTeam={(t) => {
            const full = teamMap.get(t.id);
            if (full) openEditTeam(full);
          }}
          onDeleteTeam={(t) => {
            const full = teamMap.get(t.id);
            if (full) handleDeleteTeam(full);
          }}
          onAddRuleForGodown={(gId) => openCreateRule(gId)}
          onEditRule={(r) => {
            const full = rules.find((x) => x.id === r.id);
            if (full) openEditRule(full);
          }}
          onDeleteRule={(r) => {
            const gd = godownMap.get(r.godownId);
            const tm = teamMap.get(r.teamId);
            handleDeleteRule(
              r.id,
              `${gd?.name || "Godown"} → ${tm?.name || "Team"}`
            );
          }}
        />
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

      {/* Godown Modal */}
      <Dialog
        open={isGodownModalOpen}
        onOpenChange={(open) => {
          setIsGodownModalOpen(open);
          if (!open) setGodownError("");
        }}
      >
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[480px] max-h-[90vh] flex flex-col rounded-sm bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 shadow-xl overflow-hidden">
          <DialogHeader className="px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 text-left shrink-0">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-indigo-600 border border-indigo-200/80">
                <Warehouse className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  {editingGodown ? "Edit Lead Godown" : "Create Lead Godown"}
                </DialogTitle>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Configure godown rules, connected sources, then route godown to teams
                </p>
              </div>
            </div>
          </DialogHeader>
          <form onSubmit={handleSaveGodown} className="p-4 space-y-3.5 overflow-y-auto">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Godown Name *
              </label>
              <input
                type="text"
                value={godownName}
                onChange={(e) => setGodownName(e.target.value)}
                placeholder="e.g. Hot Leads Godown"
                className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Description
              </label>
              <input
                type="text"
                value={godownDesc}
                onChange={(e) => setGodownDesc(e.target.value)}
                placeholder="Optional"
                className="w-full h-9 px-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Connect Sources
                  </span>
                  <span className="px-1.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10px] font-bold tabular-nums">
                    {godownSourceIds.length} selected
                  </span>
                </div>
                {(() => {
                  const availableIds = sources
                    .filter(
                      (s) =>
                        !s.godownId ||
                        (editingGodown && s.godownId === editingGodown.id)
                    )
                    .map((s) => s.id);
                  return (
                    <div className="flex items-center gap-2">
                      {availableIds.length > 0 &&
                        godownSourceIds.length < availableIds.length && (
                          <button
                            type="button"
                            onClick={() => setGodownSourceIds(availableIds)}
                            className="text-[11px] font-semibold text-slate-500 hover:text-primary cursor-pointer"
                          >
                            Select available
                          </button>
                        )}
                      {godownSourceIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setGodownSourceIds([])}
                          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  );
                })()}
              </div>
              <p className="text-[10.5px] text-slate-500">
                Each lead source can only be connected to 1 godown at a time.
              </p>
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 p-2.5 max-h-48 overflow-y-auto space-y-2.5">
                {sources.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">
                    Create lead sources first in the Sources tab
                  </p>
                ) : (
                  (() => {
                    const availableSources = sources.filter(
                      (s) =>
                        !s.godownId ||
                        (editingGodown && s.godownId === editingGodown.id)
                    );
                    const assignedElsewhere = sources.filter(
                      (s) =>
                        Boolean(s.godownId) &&
                        (!editingGodown || s.godownId !== editingGodown.id)
                    );

                    return (
                      <>
                        {availableSources.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {availableSources.map((s) => {
                              const selected = godownSourceIds.includes(s.id);
                              return (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() =>
                                    setGodownSourceIds((prev) =>
                                      prev.includes(s.id)
                                        ? prev.filter((x) => x !== s.id)
                                        : [...prev, s.id]
                                    )
                                  }
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm border text-xs font-semibold transition-all cursor-pointer ${
                                    selected
                                      ? "bg-indigo-50 border-indigo-500 text-indigo-700 shadow-2xs"
                                      : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-indigo-300"
                                  }`}
                                >
                                  <span
                                    className={`flex h-3.5 w-3.5 items-center justify-center rounded-xs border ${
                                      selected
                                        ? "bg-indigo-600 border-indigo-600 text-white"
                                        : "border-slate-300 bg-white dark:bg-zinc-950"
                                    }`}
                                  >
                                    {selected && (
                                      <Check className="h-2.5 w-2.5 stroke-[3]" />
                                    )}
                                  </span>
                                  <span>{s.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-[11px] text-slate-400 text-center py-1">
                            All sources are currently connected to other godowns.
                          </p>
                        )}

                        {assignedElsewhere.length > 0 && (
                          <div className="pt-2 border-t border-slate-200/70 dark:border-zinc-800 space-y-1.5">
                            <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                              Already Connected to Another Godown
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {assignedElsewhere.map((s) => (
                                <span
                                  key={s.id}
                                  title={`Connected to ${s.godownName || "another godown"} — remove it from there first to move it here`}
                                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-100/80 dark:bg-zinc-900/60 text-[11px] font-medium text-slate-400 cursor-not-allowed"
                                >
                                  <span>{s.name}</span>
                                  <span className="px-1.5 py-0.2 rounded-xs bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-[9.5px] font-semibold text-slate-500">
                                    {s.godownName || "Assigned"}
                                  </span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()
                )}
              </div>

              {godownSourceIds.length > 1 && (
                <div className="rounded-sm border border-primary/20 bg-primary/[0.03] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-zinc-200">
                      Source Queue Order (P1 pulled first)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Use ↑ ↓ to reorder
                    </span>
                  </div>
                  <div className="space-y-1">
                    {godownSourceIds.map((sid, idx) => {
                      const src = sourceMap.get(sid);
                      return (
                        <div
                          key={sid}
                          className="flex items-center justify-between gap-2 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 rounded-sm bg-primary/10 text-primary text-[10px] font-bold shrink-0">
                              P{idx + 1}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                              {src?.name || "Unknown Source"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setGodownSourceIds((prev) => {
                                  const next = [...prev];
                                  [next[idx - 1], next[idx]] = [
                                    next[idx],
                                    next[idx - 1],
                                  ];
                                  return next;
                                })
                              }
                              className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              aria-label="Move up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === godownSourceIds.length - 1}
                              onClick={() =>
                                setGodownSourceIds((prev) => {
                                  const next = [...prev];
                                  [next[idx + 1], next[idx]] = [
                                    next[idx],
                                    next[idx + 1],
                                  ];
                                  return next;
                                })
                              }
                              className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              aria-label="Move down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Disposition Stay & Retry Rules */}
            <div className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Disposition Rules (How long data stays in this Godown)
                </span>
              </div>

              {/* 1. Not Connected */}
              <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-amber-50 text-amber-600 border border-amber-200/80">
                      <Clock className="h-3 w-3" />
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      Not Connected
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200/80 text-[10.5px] font-bold tabular-nums">
                    {Number(godownCooldownMinutes) === 0
                      ? "No hold"
                      : Number(godownCooldownMinutes) >= 60 &&
                        Number(godownCooldownMinutes) % 60 === 0
                      ? `${Number(godownCooldownMinutes) / 60}h cooldown`
                      : `${Number(godownCooldownMinutes) || 0}m cooldown`}{" "}
                    ·{" "}
                    {Number(godownMaxAttempts) === 0
                      ? "Unlimited"
                      : `Max ${Number(godownMaxAttempts)}x`}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  {[
                    { label: "None", val: "0" },
                    { label: "+1h", val: "60" },
                    { label: "+3h", val: "180" },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setGodownCooldownMinutes(p.val)}
                      className={`h-7 px-2.5 rounded-sm text-[11px] font-semibold border cursor-pointer transition-all shrink-0 ${
                        godownCooldownMinutes === p.val
                          ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                          : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <div className="relative flex-1 min-w-[72px]">
                    <input
                      type="number"
                      min={0}
                      value={godownCooldownMinutes}
                      onChange={(e) => setGodownCooldownMinutes(e.target.value)}
                      className="w-full h-7 pl-1.5 pr-8 border-0 border-b-2 border-slate-300 dark:border-zinc-700 rounded-none bg-transparent text-xs font-semibold tabular-nums focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400">
                      min
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/60 dark:border-zinc-800">
                  {[
                    { label: "Unlimited", val: "0" },
                    { label: "3x", val: "3" },
                    { label: "5x", val: "5" },
                    { label: "10x", val: "10" },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setGodownMaxAttempts(p.val)}
                      className={`h-7 px-2.5 rounded-sm text-[11px] font-semibold border cursor-pointer transition-all shrink-0 ${
                        godownMaxAttempts === p.val
                          ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                          : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <div className="relative flex-1 min-w-[70px]">
                    <input
                      type="number"
                      min={0}
                      value={godownMaxAttempts}
                      onChange={(e) => setGodownMaxAttempts(e.target.value)}
                      className="w-full h-7 pl-1.5 pr-10 border-0 border-b-2 border-slate-300 dark:border-zinc-700 rounded-none bg-transparent text-xs font-semibold tabular-nums focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400">
                      tries
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. In Discussion / Due Follow-up */}
              <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-sm bg-primary/10 text-primary border border-primary/20">
                      <MessageCircle className="h-3 w-3" />
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                      Due Follow-up Expiry
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded-sm bg-primary/10 text-primary border border-primary/20 text-[10.5px] font-bold tabular-nums">
                    {Number(godownRetentionHours) === 0
                      ? "Stay permanently"
                      : `New in same godown after ${Number(godownRetentionHours)}h`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: "Permanent", val: "0" },
                    { label: "24h", val: "24" },
                    { label: "48h", val: "48" },
                    { label: "72h", val: "72" },
                  ].map((p) => (
                    <button
                      key={p.val}
                      type="button"
                      onClick={() => setGodownRetentionHours(p.val)}
                      className={`h-7 px-2.5 rounded-sm text-[11px] font-semibold border cursor-pointer transition-all shrink-0 ${
                        godownRetentionHours === p.val
                          ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                          : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                  <div className="relative flex-1 min-w-[70px]">
                    <input
                      type="number"
                      min={0}
                      value={godownRetentionHours}
                      onChange={(e) => setGodownRetentionHours(e.target.value)}
                      className="w-full h-7 pl-1.5 pr-8 border-0 border-b-2 border-slate-300 dark:border-zinc-700 rounded-none bg-transparent text-xs font-semibold tabular-nums focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400">
                      hrs
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Terminal Dispositions (Closed in same godown) */}
              <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2.5 flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-slate-700 dark:text-zinc-300">
                  Converted, Not Interested &amp; Invalid Number
                </span>
                <span className="px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200/80 font-bold text-[10.5px] shrink-0">
                  Closed in same godown
                </span>
              </div>
            </div>

            {godownError && (
              <div className="rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {godownError}
              </div>
            )}

            <div className="pt-2 flex items-center gap-2">
              {editingGodown && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsGodownModalOpen(false);
                    handleDeleteGodown(editingGodown);
                  }}
                  className="h-9 px-3 text-rose-600 border-rose-200 hover:bg-rose-50 rounded-sm cursor-pointer shrink-0"
                  title="Delete godown"
                  aria-label="Delete godown"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsGodownModalOpen(false)}
                className="flex-1 h-9 text-xs font-semibold rounded-sm cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingGodown || !godownName.trim()}
                className="flex-1 h-9 gap-1.5 text-xs font-bold rounded-sm bg-primary text-primary-foreground cursor-pointer"
              >
                {isSavingGodown && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>
                  {isSavingGodown
                    ? "Saving..."
                    : editingGodown
                    ? "Update Godown"
                    : "Create Godown"}
                </span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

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
                  Assign source details &amp; target godown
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
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Godown (Lead Bucket)
              </label>
              <Select
                value={sourceGodownId || "__none__"}
                onValueChange={(v) => setSourceGodownId(v === "__none__" ? "" : v)}
              >
                <SelectTrigger className="w-full h-9 text-xs font-semibold bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-700 rounded-sm">
                  <SelectValue placeholder="Select a godown (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__" className="text-xs text-slate-500">
                    Unassigned (No Godown)
                  </SelectItem>
                  {godowns.map((g) => (
                    <SelectItem key={g.id} value={g.id} className="text-xs">
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="pt-1 flex items-center gap-2">
              {editingSource && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsSourceModalOpen(false);
                    handleDeleteSource(editingSource);
                  }}
                  className="h-10 px-3 text-rose-600 border-rose-200 hover:bg-rose-50 rounded-sm cursor-pointer shrink-0"
                  title="Delete source"
                  aria-label="Delete source"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSourceModalOpen(false)}
                className="flex-1 h-10 gap-1.5 text-xs font-semibold rounded-sm cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
              <Button
                type="submit"
                disabled={isSavingSource}
                className="flex-1 h-10 gap-1.5 text-xs font-bold rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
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
            {editingTeam && teamGodownOrder.length > 0 && (
              <div className="rounded-sm border border-primary/20 bg-primary/[0.03] p-2.5 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-zinc-200">
                    Godown Priority Order (P1 consumed first)
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Use ↑ ↓ to reorder
                  </span>
                </div>
                <div className="space-y-1">
                  {teamGodownOrder.map((gid, idx) => {
                    const gd = godownMap.get(gid);
                    return (
                      <div
                        key={gid}
                        className="flex items-center justify-between gap-2 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="px-1.5 py-0.5 rounded-sm bg-primary/10 text-primary text-[10px] font-bold shrink-0">
                            P{idx + 1}
                          </span>
                          <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                            {gd?.name || "Unknown Godown"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() =>
                              setTeamGodownOrder((prev) => {
                                const next = [...prev];
                                [next[idx - 1], next[idx]] = [
                                  next[idx],
                                  next[idx - 1],
                                ];
                                return next;
                              })
                            }
                            className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            aria-label="Move godown up"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === teamGodownOrder.length - 1}
                            onClick={() =>
                              setTeamGodownOrder((prev) => {
                                const next = [...prev];
                                [next[idx + 1], next[idx]] = [
                                  next[idx],
                                  next[idx + 1],
                                ];
                                return next;
                              })
                            }
                            className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            aria-label="Move godown down"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <div className="pt-2 flex items-center gap-2">
              {editingTeam && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsTeamModalOpen(false);
                    handleDeleteTeam(editingTeam);
                  }}
                  className="h-9 px-3 text-rose-600 border-rose-200 hover:bg-rose-50 rounded-md cursor-pointer shrink-0"
                  title="Delete team"
                  aria-label="Delete team"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsTeamModalOpen(false)}
                className="flex-1 h-9 text-xs font-semibold rounded-md cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSavingTeam}
                className="flex-1 h-9 text-xs font-bold rounded-md bg-primary text-primary-foreground cursor-pointer"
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
                  {editingRuleId ? "Edit Routing Rule" : "Connect Godowns to Team"}
                </DialogTitle>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {editingRuleId
                    ? "Update target team, routing mode, priority, or weight %"
                    : "Route leads from selected godowns to a calling team"}
                </p>
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleSaveRule} className="p-4 space-y-4">
            {/* Godowns Multi-Select (locked to godown when editing) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-indigo-50 text-indigo-600">
                    <Warehouse className="h-3 w-3" />
                  </span>
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    {editingRuleId ? "Lead Godown" : "Godowns"}
                  </span>
                  {!editingRuleId && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border tabular-nums ${
                        ruleGodownIds.length > 0
                          ? "bg-primary/10 text-primary border-primary/25"
                          : "bg-slate-100 text-slate-500 border-slate-200"
                      }`}
                    >
                      {ruleGodownIds.length} selected
                    </span>
                  )}
                </div>
                {!editingRuleId && (
                  <div className="flex items-center gap-2.5">
                    {godowns.length > 1 && ruleGodownIds.length < godowns.length && (
                      <button
                        type="button"
                        onClick={() => setRuleGodownIds(godowns.map((g) => g.id))}
                        className="text-[11px] font-semibold text-slate-500 hover:text-primary cursor-pointer"
                      >
                        Select all
                      </button>
                    )}
                    {ruleGodownIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setRuleGodownIds([])}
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
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-xs font-semibold">
                    <Warehouse className="h-3 w-3" />
                    <span>
                      {godownMap.get(ruleGodownIds[0])?.name || "Unknown Godown"}
                    </span>
                  </div>
                ) : godowns.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-2">
                    No godowns available — create one in the Godowns tab first
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {godowns.map((g) => {
                      const selected = ruleGodownIds.includes(g.id);
                      return (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            setRuleGodownIds((prev) =>
                              prev.includes(g.id)
                                ? prev.filter((x) => x !== g.id)
                                : [...prev, g.id]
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
                          <span>{g.name}</span>
                          <span className="text-[10px] opacity-70">
                            ({g.sources.length})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {godownSourceIds.length > 1 && (
                <div className="rounded-sm border border-primary/20 bg-primary/[0.03] p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-zinc-200">
                      Source Queue Order (P1 pulled first)
                    </span>
                    <span className="text-[10px] text-slate-400">
                      Use ↑ ↓ to reorder
                    </span>
                  </div>
                  <div className="space-y-1">
                    {godownSourceIds.map((sid, idx) => {
                      const src = sourceMap.get(sid);
                      return (
                        <div
                          key={sid}
                          className="flex items-center justify-between gap-2 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="px-1.5 py-0.5 rounded-sm bg-primary/10 text-primary text-[10px] font-bold shrink-0">
                              P{idx + 1}
                            </span>
                            <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                              {src?.name || "Unknown Source"}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() =>
                                setGodownSourceIds((prev) => {
                                  const next = [...prev];
                                  [next[idx - 1], next[idx]] = [
                                    next[idx],
                                    next[idx - 1],
                                  ];
                                  return next;
                                })
                              }
                              className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              aria-label="Move up"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === godownSourceIds.length - 1}
                              onClick={() =>
                                setGodownSourceIds((prev) => {
                                  const next = [...prev];
                                  [next[idx + 1], next[idx]] = [
                                    next[idx],
                                    next[idx + 1],
                                  ];
                                  return next;
                                })
                              }
                              className="h-6 w-6 inline-flex items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 text-slate-500 hover:text-primary disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                              aria-label="Move down"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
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
              const maxUsedWeightOnSelected = ruleGodownIds.reduce((maxUsed, gId) => {
                const usedForGodown = rules
                  .filter(
                    (r) =>
                      r.godownId === gId &&
                      r.mode === "weighted" &&
                      (editingRuleId ? r.id !== editingRuleId : r.teamId !== ruleTeamId)
                  )
                  .reduce((sum, r) => sum + (Number(r.weight) || 0), 0);
                return Math.max(maxUsed, usedForGodown);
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
                    ruleGodownIds.includes(r.godownId) &&
                    r.mode === "primary" &&
                    (editingRuleId ? r.id !== editingRuleId : r.teamId !== ruleTeamId)
                );

              const conflictMessage =
                ruleError ||
                (hasPrimaryConflict
                  ? "This godown already has a Primary team. Only 1 Primary team is allowed per godown — add this team as Priority (P2+) fallback instead."
                  : hasWeightOverflow
                  ? `Total weight for a godown cannot exceed 100% (${maxUsedWeightOnSelected}% already allocated, ${remainingWeight}% remaining).`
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
                        ruleGodownIds.length === 0 ||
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
