"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { useOrganisation } from "@/contexts/organisation-context";
import { useRealtime } from "@/contexts/realtime-context";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { ConvertedModal } from "@/components/lead-table/components/converted-modal";
import { NotInterestedModal } from "@/components/lead-table/components/not-interested-modal";
import { StatusSolidIcon } from "@/components/lead-table/components/lead-table-cell-renderers";
import { triggerLeadCall } from "@/lib/dial-lead";
import type { Lead, LeadStatus } from "@/types/lead";
import { STATUS_CONFIG } from "@/constants/lead.constants";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  BadgeCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Headphones,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  PauseCircle,
  PhoneCall,
  PhoneOff,
  Power,
  Radio,
  RefreshCw,
  SkipForward,
  Sparkles,
  Users,
  X,
  XCircle,
  Zap,
} from "lucide-react";

type Availability = "ONLINE" | "BUSY" | "OFFLINE";

interface LeadHistoryEntry {
  action: string;
  fromStatus?: string;
  toStatus?: string;
  notes?: string;
  reason?: string;
  paymentDueDate?: string;
  changedBy?: string;
  changedById?: string;
  timestamp?: string;
  callOutcome?: string;
  callDurationSec?: number;
}

interface ActiveDeskLead {
  id: string;
  organisationId?: string;
  name: string;
  restaurantName: string;
  phone: string;
  email: string;
  city: string;
  status: string;
  isFollowUp?: boolean;
  source: string;
  services?: string[];
  notes: string;
  zomatoUrl?: string;
  paymentDueDate?: string;
  dealAmount: number;
  receivedAmount?: number;
  pendingAmount?: number;
  collectNowAmount: number;
  returnedCount: number;
  assignedAt?: string;
  teamName?: string;
  history?: LeadHistoryEntry[];
}

interface DeskStatusResponse {
  memberId: string;
  availabilityStatus: Availability;
  maxActiveLeads: number;
  autoDistributionEnabled: boolean;
  activeFreshCount: number;
  heldDiscussionCount: number;
  processedTodayCount: number;
  todayDispositions?: {
    totalCalls: number;
    connected: number;
    notConnected: number;
    callAgain: number;
    inDiscussion: number;
    notInterested: number;
    converted: number;
    invalidNumber: number;
  };
  nextFollowUpAt?: string | null;
  activeLeads: ActiveDeskLead[];
}

const NOT_CONNECTED_REASONS = [
  "No Answer / Ringing",
  "Switched Off",
  "Busy / Cut Call",
  "Incoming Not Available",
  "Wrong / Invalid Number",
];

const QUICK_REMARKS = [
  "Interested — Shared pricing & details",
  "Asked to call back later",
  "Discussing with partner",
  "Sent details on WhatsApp",
];

export default function MyLeadsDeskPage() {
  const { activeOrgId } = useOrganisation();
  const { isConnected, joinMemberRoom, subscribe } = useRealtime();
  const [statusData, setStatusData] = useState<DeskStatusResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdatingAvail, setIsUpdatingAvail] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);
  const [selectedLeadIndex, setSelectedLeadIndex] = useState(0);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [callFeedback, setCallFeedback] = useState("");
  const [isCallingMobile, setIsCallingMobile] = useState(false);
  const [isNewLeadFlash, setIsNewLeadFlash] = useState(false);
  const prevLeadIdRef = useRef<string | null>(null);

  // Connected -> In Discussion Modal
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [remark, setRemark] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
  const [isSubmittingConnect, setIsSubmittingConnect] = useState(false);
  const [connectError, setConnectError] = useState("");

  // Skip & Reschedule Follow-up Modal
  const [isSkipOpen, setIsSkipOpen] = useState(false);
  const [skipDate, setSkipDate] = useState("");
  const [skipTime, setSkipTime] = useState("");
  const [skipNote, setSkipNote] = useState("");
  const [isSubmittingSkip, setIsSubmittingSkip] = useState(false);
  const [skipError, setSkipError] = useState("");

  // Not Connected Modal
  const [isNotConnOpen, setIsNotConnOpen] = useState(false);
  const [notConnReason, setNotConnReason] = useState(NOT_CONNECTED_REASONS[0]);
  const [isSubmittingNotConn, setIsSubmittingNotConn] = useState(false);

  // Call Again Modal
  const [isCallAgainOpen, setIsCallAgainOpen] = useState(false);
  const [callAgainDate, setCallAgainDate] = useState("");
  const [callAgainTime, setCallAgainTime] = useState("");
  const [callAgainNote, setCallAgainNote] = useState("");
  const [isSubmittingCallAgain, setIsSubmittingCallAgain] = useState(false);
  const [callAgainError, setCallAgainError] = useState("");

  // Converted & Not Interested Modals
  const [isConvertedOpen, setIsConvertedOpen] = useState(false);
  const [isNotInterestedOpen, setIsNotInterestedOpen] = useState(false);

  const currentLeadId =
    (statusData?.activeLeads?.[selectedLeadIndex] || statusData?.activeLeads?.[0])?.id || null;

  useEffect(() => {
    if (!currentLeadId) {
      prevLeadIdRef.current = null;
      return;
    }
    if (prevLeadIdRef.current && prevLeadIdRef.current !== currentLeadId) {
      setIsNewLeadFlash(true);
      const t = setTimeout(() => setIsNewLeadFlash(false), 1600);
      prevLeadIdRef.current = currentLeadId;
      return () => clearTimeout(t);
    }
    prevLeadIdRef.current = currentLeadId;
  }, [currentLeadId]);

  const loadStatus = useCallback(async () => {
    if (!activeOrgId) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch(
        `/api/lead-distribution/my-status?organisationId=${encodeURIComponent(activeOrgId)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data: DeskStatusResponse = await res.json();
        setStatusData(data);
        setSelectedLeadIndex(0);
        if (data.memberId) {
          joinMemberRoom(data.memberId);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId]);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  // Real-time Socket.IO updates for assigned/returned leads and admin availability changes
  useEffect(() => {
    const onAvailabilityChange = (payload: unknown) => {
      const targetId = (payload as { memberId?: string } | null)?.memberId;
      if (!targetId || !statusData?.memberId || targetId === statusData.memberId) {
        loadStatus();
      }
    };
    const unsubs = [
      subscribe("LEAD_ASSIGNED", () => loadStatus()),
      subscribe("LEAD_RETURNED", () => loadStatus()),
      subscribe("LEAD_CONNECTED", () => loadStatus()),
      subscribe("LEAD_CREATED", () => loadStatus()),
      subscribe("EMPLOYEE_ONLINE", onAvailabilityChange),
      subscribe("EMPLOYEE_BUSY", onAvailabilityChange),
      subscribe("EMPLOYEE_OFFLINE", onAvailabilityChange),
    ];
    return () => {
      for (const u of unsubs) u();
    };
  }, [subscribe, loadStatus, statusData?.memberId]);

  // Auto-pop scheduled follow-up onto desk the moment it becomes due while ONLINE & idle
  useEffect(() => {
    if (
      !activeOrgId ||
      statusData?.availabilityStatus !== "ONLINE" ||
      (statusData?.activeLeads?.length || 0) > 0 ||
      !statusData?.nextFollowUpAt
    ) {
      return;
    }
    const targetMs = new Date(statusData.nextFollowUpAt).getTime();
    if (isNaN(targetMs)) return;
    const delayMs = Math.max(500, targetMs - Date.now() + 400);
    // Cap setTimeout to 24h to avoid 32-bit overflow
    if (delayMs > 86400000) return;
    const timer = setTimeout(() => {
      loadStatus();
    }, delayMs);
    return () => clearTimeout(timer);
  }, [
    activeOrgId,
    statusData?.availabilityStatus,
    statusData?.activeLeads?.length,
    statusData?.nextFollowUpAt,
    loadStatus,
  ]);

  // Keep ONLINE heartbeat alive every 45 seconds
  useEffect(() => {
    if (!activeOrgId || statusData?.availabilityStatus !== "ONLINE") return;
    const interval = setInterval(() => {
      fetch("/api/lead-distribution/heartbeat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId: activeOrgId }),
      }).catch(() => {});
    }, 45000);
    return () => clearInterval(interval);
  }, [activeOrgId, statusData?.availabilityStatus]);

  const handleSetAvailability = async (next: Availability) => {
    if (!activeOrgId) return;
    setIsUpdatingAvail(true);
    try {
      const res = await fetch("/api/lead-distribution/availability", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId: activeOrgId, status: next }),
      });
      if (res.ok) {
        await loadStatus();
      }
    } finally {
      setIsUpdatingAvail(false);
    }
  };

  const handleClaimNext = async () => {
    if (!activeOrgId) return;
    setIsClaiming(true);
    try {
      await fetch("/api/lead-distribution/claim-next", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ organisationId: activeOrgId }),
      });
      await loadStatus();
    } finally {
      setIsClaiming(false);
    }
  };

  const currentLead =
    statusData?.activeLeads?.[selectedLeadIndex] ||
    statusData?.activeLeads?.[0] ||
    null;

  const handleSubmitConnected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || !currentLead) return;
    if (!remark.trim()) {
      setConnectError("Please enter a discussion remark.");
      return;
    }
    if (!followUpDate || !followUpTime) {
      setConnectError("Please select follow-up date and time.");
      return;
    }
    setConnectError("");
    setIsSubmittingConnect(true);
    try {
      const [y, m, d] = followUpDate.split("-").map(Number);
      const [hh, mm] = followUpTime.split(":").map(Number);
      const selectedDateTime = new Date(y, m - 1, d, hh, mm, 0, 0);
      if (selectedDateTime.getTime() < Date.now() - 60000) {
        setConnectError("Follow-up date and time cannot be in the past.");
        return;
      }
      const dueIso = selectedDateTime.toISOString();
      const res = await fetch("/api/lead-distribution/connected", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId: activeOrgId,
          leadId: currentLead.id,
          notes: remark.trim(),
          paymentDueDate: dueIso,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save discussion");
      }
      setIsConnectOpen(false);
      setRemark("");
      await loadStatus();
    } catch (err: unknown) {
      setConnectError(
        err instanceof Error ? err.message : "Failed to save discussion"
      );
    } finally {
      setIsSubmittingConnect(false);
    }
  };

  const handleSubmitSkipFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId || !currentLead) return;
    if (!skipDate || !skipTime) {
      setSkipError("Please select next follow-up date and time.");
      return;
    }
    setSkipError("");
    setIsSubmittingSkip(true);
    try {
      const [y, m, d] = skipDate.split("-").map(Number);
      const [hh, mm] = skipTime.split(":").map(Number);
      const selectedDateTime = new Date(y, m - 1, d, hh, mm, 0, 0);
      if (selectedDateTime.getTime() <= Date.now()) {
        setSkipError("Next follow-up date and time must be in the future.");
        return;
      }
      const res = await fetch("/api/lead-distribution/skip-followup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId: activeOrgId,
          leadId: currentLead.id,
          paymentDueDate: selectedDateTime.toISOString(),
          notes: skipNote.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to reschedule follow-up");
      }
      setIsSkipOpen(false);
      setSkipNote("");
      await loadStatus();
    } catch (err: unknown) {
      setSkipError(
        err instanceof Error ? err.message : "Failed to reschedule follow-up"
      );
    } finally {
      setIsSubmittingSkip(false);
    }
  };

  const handleSubmitNotConnected = async () => {
    if (!activeOrgId || !currentLead) return;
    setIsSubmittingNotConn(true);
    try {
      const res = await fetch("/api/lead-distribution/not-connected", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId: activeOrgId,
          leadId: currentLead.id,
          reason: notConnReason,
        }),
      });
      if (res.ok) {
        setIsNotConnOpen(false);
        await loadStatus();
      }
    } finally {
      setIsSubmittingNotConn(false);
    }
  };

  const getWhatsAppUrl = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    const clean = digits.length === 10 ? `91${digits}` : digits;
    return `https://wa.me/${clean}`;
  };

  const handleCopyPhone = async (phone: string) => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 1500);
    } catch {
      // ignore
    }
  };

  const handleLeadDispositionUpdate = async (updates: Partial<Lead>) => {
    if (!currentLead) return;
    const res = await fetch("/api/leads", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: currentLead.id,
        organisationId: activeOrgId || undefined,
        ...updates,
      }),
    });
    if (res.ok) {
      setIsConvertedOpen(false);
      setIsNotInterestedOpen(false);
      if (activeOrgId && statusData?.availabilityStatus === "ONLINE") {
        await fetch("/api/lead-distribution/claim-next", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ organisationId: activeOrgId }),
        }).catch(() => {});
      }
      await loadStatus();
    }
  };

  const modalLead: Lead | null = currentLead
    ? {
        id: currentLead.id,
        organisationId: currentLead.organisationId || activeOrgId || undefined,
        name: currentLead.name || currentLead.phone,
        restaurantName: currentLead.restaurantName || currentLead.name || currentLead.phone,
        phone: currentLead.phone,
        email: currentLead.email || "",
        city: currentLead.city || "",
        services: [],
        status: (currentLead.status as Lead["status"]) || "new",
        source: currentLead.source || "whatsapp",
        notes: currentLead.notes || "",
        dealAmount: 0,
        receivedAmount: 0,
        pendingAmount: 0,
        paymentStatus: "unpaid",
        assignedTo: { name: "", email: "", initials: "" },
        createdAt: currentLead.assignedAt || new Date().toISOString(),
        updatedAt: currentLead.assignedAt || new Date().toISOString(),
        score: 60,
        history: [],
      }
    : null;

  const avail = statusData?.availabilityStatus || "OFFLINE";

  return (
    <WorkspaceShell>
      <div className="w-full space-y-3">
        {/* Availability & Status Bar */}
        <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center justify-between sm:justify-start gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border ${
                  avail === "ONLINE"
                    ? "bg-emerald-50 text-emerald-600 border-emerald-200/80"
                    : avail === "BUSY"
                    ? "bg-amber-50 text-amber-600 border-amber-200/80"
                    : "bg-slate-100 text-slate-500 border-slate-200/80"
                }`}
              >
                <Headphones className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    My Lead Desk
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-[10px] font-bold border ${
                      avail === "ONLINE"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : avail === "BUSY"
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-slate-100 text-slate-600 border-slate-200"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        avail === "ONLINE"
                          ? "bg-emerald-500 animate-pulse"
                          : avail === "BUSY"
                          ? "bg-amber-500"
                          : "bg-slate-400"
                      }`}
                    />
                    {avail}
                  </span>
                  {isConnected && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[10px] font-semibold">
                      Live
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {avail === "ONLINE"
                    ? "Auto-receiving leads from Lead Godown"
                    : avail === "BUSY"
                    ? "New lead assignments paused"
                    : "Offline — fresh leads return to Godown"}
                </p>
              </div>
            </div>
          </div>

          {/* Segmented Availability Switcher (full-width on mobile, compact on desktop) */}
          <div className="grid grid-cols-3 sm:inline-flex items-center p-1 rounded-sm bg-slate-100/90 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700 w-full sm:w-auto gap-1">
            {(["ONLINE", "BUSY", "OFFLINE"] as Availability[]).map((state) => (
              <button
                key={state}
                type="button"
                disabled={isUpdatingAvail}
                onClick={() => handleSetAvailability(state)}
                className={`h-9 sm:h-8 px-3 sm:px-3.5 rounded-sm text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                  avail === state
                    ? state === "ONLINE"
                      ? "bg-emerald-600 text-white shadow-xs"
                      : state === "BUSY"
                      ? "bg-amber-500 text-white shadow-xs"
                      : "bg-slate-800 text-white shadow-xs"
                    : "text-slate-600 dark:text-zinc-300 hover:text-slate-900"
                }`}
              >
                {state === "ONLINE" ? (
                  <Radio
                    className={`h-3.5 w-3.5 shrink-0 ${
                      avail === state ? "text-white" : "text-emerald-600"
                    }`}
                  />
                ) : state === "BUSY" ? (
                  <PauseCircle
                    className={`h-3.5 w-3.5 shrink-0 ${
                      avail === state ? "text-white" : "text-amber-500"
                    }`}
                  />
                ) : (
                  <Power
                    className={`h-3.5 w-3.5 shrink-0 ${
                      avail === state ? "text-white" : "text-slate-500"
                    }`}
                  />
                )}
                <span>
                  {state === "ONLINE"
                    ? "Online"
                    : state === "BUSY"
                    ? "Busy"
                    : "Offline"}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* 3 Colorful KPI Cards */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3">
          <div className="rounded-sm border border-primary/20 bg-primary/[0.04] dark:bg-zinc-900 p-2.5 sm:px-3.5 sm:py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-[11px] font-semibold text-slate-500 truncate">
                Active
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-primary tabular-nums leading-tight mt-0.5">
                {statusData?.activeFreshCount ?? 0}
                <span className="text-xs font-semibold text-slate-400">
                  /{statusData?.maxActiveLeads ?? 1}
                </span>
              </div>
            </div>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm bg-primary/15 text-primary shrink-0">
              <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>

          <div className="rounded-sm border border-purple-200/80 bg-purple-50/50 dark:bg-zinc-900 dark:border-zinc-800 p-2.5 sm:px-3.5 sm:py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-[11px] font-semibold text-slate-500 truncate">
                Held
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-purple-700 dark:text-purple-400 tabular-nums leading-tight mt-0.5">
                {statusData?.heldDiscussionCount ?? 0}
              </div>
            </div>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm bg-purple-100 text-purple-600 shrink-0">
              <MessageSquare className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>

          <div className="rounded-sm border border-emerald-200/80 bg-emerald-50/50 dark:bg-zinc-900 dark:border-zinc-800 p-2.5 sm:px-3.5 sm:py-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[10.5px] sm:text-[11px] font-semibold text-slate-500 truncate">
                Calls Done Today
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums leading-tight mt-0.5">
                {statusData?.processedTodayCount ?? 0}
                {statusData?.todayDispositions && (
                  <span className="ml-1.5 text-[10.5px] font-semibold text-emerald-600/80">
                    ({statusData.todayDispositions.connected} conn)
                  </span>
                )}
              </div>
            </div>
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-sm bg-emerald-100 text-emerald-600 shrink-0">
              <CheckCircle2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </span>
          </div>
        </div>

        {/* Today's Disposition-wise Call Breakdown (Leads & Pipeline badge style) */}
        {statusData?.todayDispositions && (
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                {
                  status: "not_connected",
                  label: "Not Connected",
                  val: statusData.todayDispositions.notConnected,
                },
                {
                  status: "call_again",
                  label: "Call Again",
                  val: statusData.todayDispositions.callAgain,
                },
                {
                  status: "in_discussion",
                  label: "In Discussion",
                  val: statusData.todayDispositions.inDiscussion,
                },
                {
                  status: "not_interested",
                  label: "Not Interested",
                  val: statusData.todayDispositions.notInterested,
                },
                {
                  status: "converted",
                  label: "Converted",
                  val: statusData.todayDispositions.converted,
                },
                {
                  status: "invalid_number",
                  label: "Invalid Number",
                  val: statusData.todayDispositions.invalidNumber,
                },
              ] as { status: LeadStatus; label: string; val: number }[]
            ).map((d) => (
              <div
                key={d.status}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 shadow-2xs"
              >
                <StatusSolidIcon status={d.status} />
                <span>{d.label}</span>
                <span className="ml-0.5 px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[10px] font-bold tabular-nums leading-none">
                  {d.val}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Active Lead Workspace */}
        {isLoading ? (
          <div className="rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 p-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading desk...</span>
          </div>
        ) : !currentLead ? (
          <div className="rounded-md border border-dashed border-slate-200 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/50 p-8 sm:p-10 text-center space-y-3">
            <div
              className={`mx-auto flex h-12 w-12 items-center justify-center rounded-md border ${
                avail === "ONLINE"
                  ? "bg-primary/10 text-primary border-primary/20"
                  : avail === "BUSY"
                  ? "bg-amber-50 text-amber-600 border-amber-200"
                  : "bg-slate-100 text-slate-500 border-slate-200"
              }`}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                {avail === "OFFLINE"
                  ? "You are currently Offline"
                  : avail === "BUSY"
                  ? "You are marked Busy"
                  : "No waiting leads right now"}
              </p>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                {avail === "ONLINE"
                  ? "New incoming leads matching your sources will appear here automatically."
                  : "Switch to Online to automatically receive your next lead from the Godown."}
              </p>
            </div>
            {avail === "ONLINE" ? (
              <Button
                type="button"
                size="sm"
                disabled={isClaiming}
                onClick={handleClaimNext}
                className="h-9 px-4 gap-1.5 rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isClaiming ? "animate-spin" : ""}`} />
                <span>Check Godown</span>
              </Button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={isUpdatingAvail}
                onClick={() => handleSetAvailability("ONLINE")}
                className="h-9 px-5 gap-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer shadow-2xs"
              >
                {isUpdatingAvail ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Radio className="h-3.5 w-3.5" />
                )}
                <span>Go Online &amp; Get Lead</span>
              </Button>
            )}
          </div>
        ) : (
          <div
            key={currentLead.id}
            className={`rounded-sm border bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs animate-in fade-in slide-in-from-right-6 duration-300 transition-all ${
              isNewLeadFlash
                ? "border-emerald-400 ring-2 ring-emerald-400/40"
                : "border-slate-200/80 dark:border-zinc-800"
            }`}
          >
            {/* Lead Card Top Strip */}
            <div className="px-4 py-2.5 bg-primary/[0.04] dark:bg-zinc-900 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(() => {
                  const st =
                    STATUS_CONFIG[currentLead.status as LeadStatus] ||
                    STATUS_CONFIG.new;
                  return (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-sm border text-[10.5px] font-bold ${st.buttonClass}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${st.dotClass}`} />
                      {st.label}
                    </span>
                  );
                })()}
                <span className="px-2.5 py-0.5 rounded-sm bg-purple-50 text-purple-700 border border-purple-200/80 text-[10.5px] font-bold uppercase">
                  {(currentLead.source || "whatsapp").replace(/_/g, " ")}
                </span>
                {currentLead.teamName && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200/80 text-[10.5px] font-semibold">
                    <Users className="h-3 w-3" />
                    {currentLead.teamName}
                  </span>
                )}
                {isNewLeadFlash && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10.5px] font-bold animate-pulse">
                    New Lead Assigned
                  </span>
                )}
              </div>

              {(statusData?.activeLeads?.length || 0) > 1 && (
                <div className="flex items-center gap-1 overflow-x-auto">
                  {statusData?.activeLeads.map((l, idx) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setSelectedLeadIndex(idx)}
                      className={`px-2 py-0.5 rounded-sm text-[11px] font-semibold border cursor-pointer ${
                        idx === selectedLeadIndex
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-white text-slate-600 border-slate-200"
                      }`}
                    >
                      #{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-5 space-y-4">
              {/* Customer Info */}
              {(() => {
                const displayTitle =
                  currentLead.restaurantName || currentLead.name || currentLead.phone;
                const titleIsPhone =
                  displayTitle.replace(/\D/g, "") ===
                  currentLead.phone.replace(/\D/g, "");
                return (
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-zinc-100 tracking-tight truncate">
                        {displayTitle}
                      </h2>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyPhone(currentLead.phone)}
                          aria-label="Copy number"
                          title="Copy number"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
                        >
                          {copiedPhone ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        <a
                          href={getWhatsAppUrl(currentLead.phone)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label="Open WhatsApp"
                          title="WhatsApp"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                      {!titleIsPhone && (
                        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800 dark:text-zinc-200">
                          <PhoneCall className="h-3.5 w-3.5 text-primary" />
                          <span>{currentLead.phone}</span>
                        </div>
                      )}

                      {currentLead.city &&
                        !["unspecified", "unknown", "n/a"].includes(
                          currentLead.city.toLowerCase()
                        ) && (
                          <span className="inline-flex items-center gap-1 text-slate-500">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" />
                            {currentLead.city}
                          </span>
                        )}
                    </div>
                  </div>
                );
              })()}

              {/* Services, Remarks & Conversation History (remarks only for rep's own follow-ups) */}
              {(() => {
                const isOwnFollowUp = Boolean(
                  currentLead.isFollowUp || currentLead.status === "in_discussion"
                );
                const remarkEntries = isOwnFollowUp
                  ? (currentLead.history || []).filter((h) => {
                      const action = String(h.action || "").toLowerCase();
                      if (
                        action === "assigned" ||
                        action === "unassigned" ||
                        action === "returned_to_godown" ||
                        action === "recovered" ||
                        action === "followup_due"
                      ) {
                        return false;
                      }
                      if (h.changedBy === "Distribution Engine") return false;
                      if (
                        statusData?.memberId &&
                        h.changedById &&
                        h.changedById !== statusData.memberId
                      ) {
                        return false;
                      }
                      const text = String(h.notes || h.reason || "").trim();
                      if (!text) return false;
                      if (
                        /^(Auto-assigned|Lead assigned to|Lead unassigned|Moved back to Lead Godown|Returned to (?:Lead )?Godown|Cooldown completed|Follow-up due)/i.test(
                          text
                        )
                      ) {
                        return false;
                      }
                      return true;
                    })
                  : [];
                const hasServices = (currentLead.services?.length || 0) > 0;
                const hasFollowUpInfo =
                  isOwnFollowUp &&
                  (Boolean(currentLead.notes) ||
                    Boolean(currentLead.paymentDueDate) ||
                    remarkEntries.length > 0);
                if (!hasServices && !hasFollowUpInfo) return null;

                return (
                  <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 p-3 space-y-2.5">
                    {(hasServices || (isOwnFollowUp && currentLead.paymentDueDate)) && (
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(currentLead.services || []).map((svc) => (
                            <span
                              key={svc}
                              className="px-2 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200/80 text-[10.5px] font-semibold"
                            >
                              {svc}
                            </span>
                          ))}
                        </div>
                        {isOwnFollowUp && currentLead.paymentDueDate && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-indigo-50 text-indigo-700 border border-indigo-200/80 text-[10.5px] font-bold">
                            <Clock className="h-3 w-3" />
                            Scheduled:{" "}
                            {new Date(currentLead.paymentDueDate).toLocaleString(
                              "en-IN",
                              { dateStyle: "medium", timeStyle: "short" }
                            )}
                          </span>
                        )}
                      </div>
                    )}

                    {isOwnFollowUp && currentLead.notes && (
                      <div className="rounded-sm border border-amber-200/80 bg-amber-50/60 dark:bg-amber-950/20 dark:border-amber-800/60 px-2.5 py-2">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-amber-700 dark:text-amber-400">
                          Last Discussion Remark
                        </div>
                        <p className="text-xs font-medium text-slate-800 dark:text-zinc-200 mt-0.5 whitespace-pre-wrap">
                          {currentLead.notes}
                        </p>
                      </div>
                    )}

                    {remarkEntries.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Previous Remarks ({remarkEntries.length})
                        </div>
                        <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                          {remarkEntries.map((h, i) => (
                            <div
                              key={`${h.timestamp || i}-${i}`}
                              className="rounded-sm border border-slate-200/70 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-[11px]"
                            >
                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                                <span className="font-semibold text-slate-600 dark:text-zinc-300 capitalize">
                                  {h.toStatus ? h.toStatus.replace(/_/g, " ") : "Remark"}
                                </span>
                                {h.timestamp && (
                                  <span className="tabular-nums">
                                    {new Date(h.timestamp).toLocaleString("en-IN", {
                                      dateStyle: "short",
                                      timeStyle: "short",
                                    })}
                                  </span>
                                )}
                              </div>
                              <p className="text-slate-700 dark:text-zinc-200 mt-0.5 whitespace-pre-wrap">
                                {h.notes || h.reason}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Full-width Call Now Button */}
              <button
                type="button"
                disabled={isCallingMobile}
                onClick={async () => {
                  if (!currentLead) return;
                  setIsCallingMobile(true);
                  setCallFeedback("");
                  const res = await triggerLeadCall({
                    leadId: currentLead.id,
                    phone: currentLead.phone,
                    restaurantName: currentLead.restaurantName || currentLead.name,
                    organisationId: activeOrgId || currentLead.organisationId,
                  });
                  setIsCallingMobile(false);
                  setCallFeedback(
                    res.ok
                      ? res.mode === "remote"
                        ? "Sent call to your Leadio mobile app"
                        : "Dialing..."
                      : res.error || "Failed to dial"
                  );
                  setTimeout(() => setCallFeedback(""), 3500);
                }}
                className="w-full inline-flex items-center justify-center h-11 gap-2 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
              >
                <PhoneCall className="h-4 w-4" />
                <span>{isCallingMobile ? "Sending to Mobile..." : "Call Now"}</span>
              </button>
              {callFeedback && (
                <p className="text-[11px] font-semibold text-emerald-700 text-center">
                  {callFeedback}
                </p>
              )}

              {/* Disposition Actions (2x2 Grid) */}
              <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsNotConnOpen(true)}
                  className="h-10 px-2.5 gap-1.5 rounded-sm border-amber-200 bg-amber-50/40 text-amber-700 hover:bg-amber-50 text-xs font-bold cursor-pointer"
                >
                  <PhoneOff className="h-3.5 w-3.5 shrink-0" />
                  <span>Not Connected</span>
                </Button>
                <Button
                  type="button"
                  onClick={() => {
                    setRemark(currentLead.notes || "");
                    setFollowUpDate("");
                    setFollowUpTime("");
                    setConnectError("");
                    setIsConnectOpen(true);
                  }}
                  className="h-10 px-2.5 gap-1.5 rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold cursor-pointer shadow-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Connected</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsNotInterestedOpen(true)}
                  className="h-10 px-2.5 gap-1.5 rounded-sm border-rose-200 bg-rose-50/40 text-rose-600 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Not Interested</span>
                </Button>
                <Button
                  type="button"
                  onClick={() => setIsConvertedOpen(true)}
                  className="h-10 px-2.5 gap-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                >
                  <BadgeCheck className="h-3.5 w-3.5 shrink-0" />
                  <span>Converted</span>
                </Button>
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setCallAgainDate("");
                  setCallAgainTime("");
                  setCallAgainNote("");
                  setCallAgainError("");
                  setIsCallAgainOpen(true);
                }}
                className="w-full h-9 gap-1.5 rounded-sm border-amber-300/80 bg-amber-50/50 text-amber-800 hover:bg-amber-100/60 text-xs font-bold cursor-pointer"
              >
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>Call Again (Hold &amp; Schedule Callback)</span>
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Call Again -> Hold & Schedule Callback Drawer */}
      <Sheet open={isCallAgainOpen} onOpenChange={setIsCallAgainOpen}>
        <SheetContent
          side="bottom"
          hideCloseButton
          className="p-0 gap-0 rounded-t-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-[460px] sm:rounded-sm bg-white dark:bg-zinc-900 border-t sm:border border-slate-200/90 dark:border-zinc-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          <SheetHeader className="px-4 pt-2.5 pb-3.5 border-b border-slate-100 dark:border-zinc-800 bg-amber-50/50 dark:bg-zinc-900 text-left space-y-2.5">
            <div className="flex justify-center sm:hidden">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-amber-100 text-amber-700">
                  <Clock className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Call Again — Hold &amp; Schedule
                  </SheetTitle>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    Hold this lead and set callback date &amp; time
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsCallAgainOpen(false)}
                aria-label="Close drawer"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </SheetHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!currentLead || !activeOrgId) return;
              if (!callAgainDate || !callAgainTime) {
                setCallAgainError("Please select callback date and time.");
                return;
              }
              const [y, m, d] = callAgainDate.split("-").map(Number);
              const [hh, mm] = callAgainTime.split(":").map(Number);
              const due = new Date(y, m - 1, d, hh, mm, 0);
              if (due.getTime() <= Date.now()) {
                setCallAgainError("Please choose a future date and time.");
                return;
              }
              setIsSubmittingCallAgain(true);
              setCallAgainError("");
              try {
                const res = await fetch("/api/lead-distribution/call-again", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    organisationId: activeOrgId,
                    leadId: currentLead.id,
                    paymentDueDate: due.toISOString(),
                    notes: callAgainNote.trim(),
                  }),
                });
                const json = await res.json();
                if (!res.ok) {
                  setCallAgainError(json.error || "Failed to schedule callback");
                  return;
                }
                setIsCallAgainOpen(false);
                await loadStatus();
              } catch {
                setCallAgainError("Network error scheduling callback");
              } finally {
                setIsSubmittingCallAgain(false);
              }
            }}
            className="p-4 pb-6 sm:pb-4 space-y-3.5 overflow-y-auto"
          >
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quick Presets
              </label>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: "+10 min", mins: 10 },
                  { label: "+30 min", mins: 30 },
                  { label: "+1 hr", mins: 60 },
                  { label: "+2 hrs", mins: 120 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      const t = new Date(Date.now() + opt.mins * 60 * 1000);
                      setCallAgainDate(
                        `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
                      );
                      setCallAgainTime(
                        `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`
                      );
                      setCallAgainError("");
                    }}
                    className="text-[11px] px-2.5 py-1.5 rounded-sm border border-amber-200/80 bg-amber-50/60 hover:bg-amber-100/70 font-semibold text-amber-800 cursor-pointer transition-colors"
                  >
                    {opt.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const t = new Date();
                    t.setDate(t.getDate() + 1);
                    setCallAgainDate(
                      `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
                    );
                    setCallAgainTime("11:00");
                    setCallAgainError("");
                  }}
                  className="text-[11px] px-2.5 py-1.5 rounded-sm border border-amber-200/80 bg-amber-50/60 hover:bg-amber-100/70 font-semibold text-amber-800 cursor-pointer transition-colors"
                >
                  Tomorrow 11 AM
                </button>
              </div>
            </div>

            {(() => {
              const now = new Date();
              const todayStr = `${now.getFullYear()}-${String(
                now.getMonth() + 1
              ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
              const minTimeToday =
                callAgainDate === todayStr
                  ? `${String(now.getHours()).padStart(2, "0")}:${String(
                      now.getMinutes()
                    ).padStart(2, "0")}`
                  : undefined;

              return (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span>Callback Date *</span>
                    </label>
                    <DatePicker
                      value={callAgainDate}
                      disablePast
                      onChange={(v) => {
                        setCallAgainDate(v);
                        setCallAgainError("");
                        if (v === todayStr && callAgainTime) {
                          const [fh, fm] = callAgainTime.split(":").map(Number);
                          if (fh * 60 + fm < now.getHours() * 60 + now.getMinutes()) {
                            setCallAgainTime("");
                          }
                        }
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
                      Callback Time *
                    </label>
                    <TimePicker
                      value={callAgainTime}
                      minTime={minTimeToday}
                      onChange={(v) => {
                        setCallAgainTime(v);
                        setCallAgainError("");
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Remark (Optional)
              </label>
              <textarea
                rows={2}
                value={callAgainNote}
                onChange={(e) => setCallAgainNote(e.target.value)}
                placeholder="e.g., Busy right now, asked to call back after 1 hr..."
                className="w-full p-2.5 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary resize-none"
              />
            </div>

            {callAgainError && (
              <p className="text-xs font-medium text-rose-600">{callAgainError}</p>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsCallAgainOpen(false)}
                className="h-9 px-3 rounded-sm text-xs cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingCallAgain}
                className="h-9 px-4 rounded-sm bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
              >
                {isSubmittingCallAgain ? "Saving..." : "Hold & Schedule Callback"}
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Connected -> Hold in Discussion Bottom Drawer */}
      <Sheet open={isConnectOpen} onOpenChange={setIsConnectOpen}>
        <SheetContent
          side="bottom"
          hideCloseButton
          className="p-0 gap-0 rounded-t-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-[460px] sm:rounded-sm bg-white dark:bg-zinc-900 border-t sm:border border-slate-200/90 dark:border-zinc-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          <SheetHeader className="px-4 pt-2.5 pb-3.5 border-b border-slate-100 dark:border-zinc-800 bg-primary/[0.04] text-left space-y-2.5">
            <div className="flex justify-center sm:hidden">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-primary/15 text-primary border border-primary/20">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Connected — Hold in Discussion
                  </SheetTitle>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    Save discussion notes &amp; schedule follow-up
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsConnectOpen(false)}
                aria-label="Close drawer"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </SheetHeader>
          <form onSubmit={handleSubmitConnected} className="p-4 pb-6 sm:pb-4 space-y-3.5 overflow-y-auto">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Quick Remarks
              </label>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_REMARKS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => {
                      setRemark(r);
                      setConnectError("");
                    }}
                    className={`text-[11px] px-2.5 py-1.5 rounded-sm border font-semibold transition-colors focus:outline-none cursor-pointer ${
                      remark === r
                        ? "bg-primary/10 border-primary/40 text-primary"
                        : "bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Discussion Remark *
              </label>
              <textarea
                rows={3}
                value={remark}
                onChange={(e) => {
                  setRemark(e.target.value);
                  setConnectError("");
                }}
                placeholder="Write discussion notes..."
                className="w-full p-3 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary resize-none"
                required
              />
            </div>

            {(() => {
              const now = new Date();
              const todayStr = `${now.getFullYear()}-${String(
                now.getMonth() + 1
              ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
              const minTimeToday =
                followUpDate === todayStr
                  ? `${String(now.getHours()).padStart(2, "0")}:${String(
                      now.getMinutes()
                    ).padStart(2, "0")}`
                  : undefined;

              return (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span>Follow-up Date *</span>
                    </label>
                    <DatePicker
                      value={followUpDate}
                      disablePast
                      onChange={(v) => {
                        setFollowUpDate(v);
                        if (v === todayStr && followUpTime) {
                          const [fh, fm] = followUpTime.split(":").map(Number);
                          if (fh * 60 + fm < now.getHours() * 60 + now.getMinutes()) {
                            setFollowUpTime("");
                          }
                        }
                        if (connectError) setConnectError("");
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      <span>Follow-up Time *</span>
                    </label>
                    <TimePicker
                      value={followUpTime}
                      minTime={minTimeToday}
                      onChange={(v) => {
                        setFollowUpTime(v);
                        if (connectError) setConnectError("");
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            {connectError && (
              <p className="text-xs font-medium text-rose-600">{connectError}</p>
            )}

            <div className="pt-2 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmittingConnect}
                onClick={() => setIsConnectOpen(false)}
                className="h-11 gap-1.5 text-xs font-semibold rounded-sm cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingConnect}
                className="h-11 gap-1.5 text-xs font-bold rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer shadow-xs"
              >
                {isSubmittingConnect ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                <span>Save &amp; Next</span>
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Skip & Reschedule Follow-up Bottom Drawer */}
      <Sheet open={isSkipOpen} onOpenChange={setIsSkipOpen}>
        <SheetContent
          side="bottom"
          hideCloseButton
          className="p-0 gap-0 rounded-t-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-[440px] sm:rounded-sm bg-white dark:bg-zinc-900 border-t sm:border border-slate-200/90 dark:border-zinc-800 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
        >
          <SheetHeader className="px-4 pt-2.5 pb-3.5 border-b border-slate-100 dark:border-zinc-800 bg-indigo-50/50 dark:bg-indigo-950/20 text-left space-y-2.5">
            <div className="flex justify-center sm:hidden">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-indigo-100 text-indigo-600 border border-indigo-200/80">
                  <SkipForward className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Skip &amp; Reschedule Follow-up
                  </SheetTitle>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    Pick next follow-up date &amp; time and move to next lead
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsSkipOpen(false)}
                aria-label="Close drawer"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </SheetHeader>
          <form onSubmit={handleSubmitSkipFollowUp} className="p-4 pb-6 sm:pb-4 space-y-3.5 overflow-y-auto">
            {(() => {
              const now = new Date();
              const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
              const minTime =
                skipDate === todayStr
                  ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
                  : undefined;
              return (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                      Next Follow-up Date *
                    </label>
                    <DatePicker
                      value={skipDate}
                      disablePast
                      onChange={(v) => {
                        setSkipDate(v);
                        setSkipError("");
                        if (v === todayStr && skipTime) {
                          const [fh, fm] = skipTime.split(":").map(Number);
                          if (fh * 60 + fm < now.getHours() * 60 + now.getMinutes()) {
                            setSkipTime("");
                          }
                        }
                      }}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                      Next Follow-up Time *
                    </label>
                    <TimePicker
                      value={skipTime}
                      minTime={minTime}
                      onChange={(v) => {
                        setSkipTime(v);
                        setSkipError("");
                      }}
                    />
                  </div>
                </div>
              );
            })()}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-700 dark:text-zinc-300">
                Note (Optional)
              </label>
              <textarea
                rows={2}
                value={skipNote}
                onChange={(e) => setSkipNote(e.target.value)}
                placeholder="Reason for skipping or note for next call..."
                className="w-full p-2.5 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary"
              />
            </div>

            {skipError && (
              <p className="text-xs font-medium text-rose-600">{skipError}</p>
            )}

            <div className="pt-1 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmittingSkip}
                onClick={() => setIsSkipOpen(false)}
                className="h-11 gap-1.5 text-xs font-semibold rounded-sm cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
              <Button
                type="submit"
                disabled={isSubmittingSkip}
                className="h-11 gap-1.5 text-xs font-bold rounded-sm bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-xs"
              >
                {isSubmittingSkip ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <SkipForward className="h-3.5 w-3.5" />
                )}
                <span>Skip &amp; Next</span>
              </Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Not Connected -> Return to Godown Bottom Drawer */}
      <Sheet open={isNotConnOpen} onOpenChange={setIsNotConnOpen}>
        <SheetContent
          side="bottom"
          hideCloseButton
          className="p-0 gap-0 rounded-t-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-[420px] sm:rounded-sm bg-white dark:bg-zinc-900 border-t sm:border border-slate-200/90 dark:border-zinc-800 shadow-2xl overflow-hidden"
        >
          <SheetHeader className="px-4 pt-2.5 pb-3.5 border-b border-slate-100 dark:border-zinc-800 bg-rose-50/50 dark:bg-rose-950/20 text-left space-y-2.5">
            <div className="flex justify-center sm:hidden">
              <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
            </div>
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-rose-100 text-rose-600 border border-rose-200/80">
                  <PhoneOff className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Not Connected
                  </SheetTitle>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    Return lead to Godown &amp; pull next lead
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNotConnOpen(false)}
                aria-label="Close drawer"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </SheetHeader>
          <div className="p-4 pb-6 sm:pb-4 space-y-3.5">
            <div className="space-y-1.5">
              {NOT_CONNECTED_REASONS.map((r) => {
                const selected = notConnReason === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setNotConnReason(r)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-3 rounded-sm border text-xs font-semibold transition-all focus:outline-none cursor-pointer ${
                      selected
                        ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 text-rose-700 dark:text-rose-300 shadow-2xs"
                        : "bg-white dark:bg-zinc-950 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? "border-rose-600 bg-rose-600 text-white"
                            : "border-slate-300 bg-white dark:bg-zinc-900"
                        }`}
                      >
                        {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </span>
                      <span className="truncate">{r}</span>
                    </div>
                  </button>
                );
              })}
            </div>
            <div className="pt-1 grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmittingNotConn}
                onClick={() => setIsNotConnOpen(false)}
                className="h-11 gap-1.5 text-xs font-semibold rounded-sm cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </Button>
              <Button
                type="button"
                disabled={isSubmittingNotConn}
                onClick={handleSubmitNotConnected}
                className="h-11 gap-1.5 text-xs font-bold rounded-sm bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-xs"
              >
                {isSubmittingNotConn ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                <span>
                  {notConnReason === "Wrong / Invalid Number"
                    ? "Close & Next"
                    : "Return & Next"}
                </span>
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Converted & Not Interested Disposition Modals */}
      <ConvertedModal
        lead={modalLead}
        isOpen={isConvertedOpen}
        onClose={() => setIsConvertedOpen(false)}
        onConfirm={handleLeadDispositionUpdate}
      />
      <NotInterestedModal
        lead={modalLead}
        isOpen={isNotInterestedOpen}
        onClose={() => setIsNotInterestedOpen(false)}
        onConfirm={handleLeadDispositionUpdate}
      />
    </WorkspaceShell>
  );
}
