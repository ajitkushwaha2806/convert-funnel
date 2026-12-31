"use client";

import { useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Lead, LeadHistoryItem, LeadStatus, ServiceType } from "@/components/pages/leads/leads.types";
import { formatINR } from "@/helpers/currency.helper";
import { formatDateTime, getDueDateStatus } from "@/helpers/date.helper";
import { getWhatsAppUrl } from "@/helpers/lead.helper";
import { triggerLeadCall } from "@/lib/dial-lead";
import {
  SERVICES_CONFIG,
  SOURCE_LABELS,
  STATUS_CONFIG,
} from "@/constants/lead.constants";
import {
  AssignableMember,
  MemberAvatar,
  ServiceSolidIcon,
  StatusSolidIcon,
} from "./lead-table-cell-renderers";
import {
  ArrowDownUp,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  Clock,
  IndianRupee,
  MessageCircle,
  MessageSquare,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  PlusCircle,
  ShieldAlert,
  Sparkles,
  User,
  Wallet,
} from "lucide-react";

interface LeadDetailSheetProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  members?: AssignableMember[];
  onUpdateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  onOpenConvertModal?: (lead: Lead) => void;
  onOpenNotConnectedModal?: (lead: Lead) => void;
  onOpenInDiscussionModal?: (lead: Lead) => void;
  onOpenEditModal?: (lead: Lead) => void;
}

/**
 * Human-friendly step breakdown generator
 */
function getStepInfo(item: LeadHistoryItem, stepNumber: number) {
  const fromLabel = item.fromStatus ? STATUS_CONFIG[item.fromStatus]?.label || item.fromStatus : null;
  const toLabel = item.toStatus ? STATUS_CONFIG[item.toStatus]?.label || item.toStatus : null;

  switch (item.action) {
    case "created":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Lead Ingestion",
        title: "Lead Created in System",
        tag: "Intake",
        tagClass: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
        description: item.notes || "Lead registered in pipeline via intake form.",
        dotClass: "border-sky-500 bg-sky-50 ring-2 ring-sky-500/20",
      };
    case "converted":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Deal Closed",
        title: `Deal Converted (${formatINR(item.dealAmount)})`,
        tag: "🎉 Converted",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || `Deal closed for ${formatINR(item.dealAmount)}. Payment terms agreed.`,
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "re_converted":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Repeat / Top-Up Deal",
        title: `Additional Deal Converted (${formatINR(item.dealAmount)})`,
        tag: "🚀 Top-up Deal",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || "Client purchased additional food-tech services or renewed growth contract.",
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "not_interested":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Declined",
        title: "Marked as Not Interested",
        tag: "Lost",
        tagClass: "bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
        description: item.reason
          ? `Decline reason: "${item.reason}". ${item.notes || ""}`
          : item.notes || "Client declined services at this time.",
        dotClass: "border-rose-500 bg-rose-50 ring-2 ring-rose-500/20",
      };
    case "not_connected":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Call Outcome",
        title: "Call Not Connected • Follow-up Scheduled",
        tag: "Not Connected",
        tagClass: "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
        description: item.notes || "Call was unanswered or busy. Follow-up callback scheduled.",
        dotClass: "border-purple-500 bg-purple-50 ring-2 ring-purple-500/20",
      };
    case "payment_received":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Payment",
        title: `Payment Received: ${formatINR(item.receivedAmount)}`,
        tag: "Payment Rec.",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || `Received ${formatINR(item.receivedAmount)} payment towards outstanding balance.`,
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "work_done":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Delivery",
        title: item.notes?.includes("In Progress") ? "Work Marked as In Progress" : "Work Completed (Marked Done)",
        tag: item.notes?.includes("In Progress") ? "In Progress" : "✓ Work Done",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || "Service delivery marked as completed.",
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "assigned":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Assignment",
        title: item.notes || "Lead Assignment Updated",
        tag: "Assigned",
        tagClass: "bg-primary/10 text-primary border-primary/25",
        description: item.notes || "Lead assignment updated.",
        dotClass: "border-primary bg-primary/10 ring-2 ring-primary/20",
      };
    case "status_change":
    default:
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Status Update",
        title: toLabel ? `Status moved to "${toLabel}"` : "Pipeline Progress",
        tag: toLabel || "Progress",
        tagClass: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
        description: item.notes || (fromLabel && toLabel ? `Transitioned from ${fromLabel} to ${toLabel}.` : "Pipeline status updated."),
        dotClass: "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20",
      };
  }
}

function getMonogram(name: string): string {
  const words = (name || "L").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return (words[0]?.slice(0, 2) || "LD").toUpperCase();
}

function groupServices(services: ServiceType[]) {
  const groups: {
    key: string;
    letter: string;
    title: string;
    subtitles: string[];
    badgeClass: string;
  }[] = [];

  if (services.includes("fssai_license")) {
    groups.push({
      key: "fssai",
      letter: "F",
      title: "FSSAI",
      subtitles: ["License"],
      badgeClass: "bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300",
    });
  }

  const swiggySubs: string[] = [];
  if (services.includes("swiggy_onboarding")) swiggySubs.push("Onboarding");
  if (services.includes("swiggy_menu_setup")) swiggySubs.push("Menu setup");
  if (swiggySubs.length > 0) {
    groups.push({
      key: "swiggy",
      letter: "S",
      title: "Swiggy",
      subtitles: swiggySubs,
      badgeClass: "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    });
  }

  const zomatoSubs: string[] = [];
  if (services.includes("zomato_onboarding")) zomatoSubs.push("Onboarding");
  if (services.includes("zomato_menu_setup")) zomatoSubs.push("Menu setup");
  if (zomatoSubs.length > 0) {
    groups.push({
      key: "zomato",
      letter: "Z",
      title: "Zomato",
      subtitles: zomatoSubs,
      badgeClass: "bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300",
    });
  }

  if (services.includes("account_handling_growth")) {
    groups.push({
      key: "growth",
      letter: "A",
      title: "Account Handling",
      subtitles: ["Growth & Retention"],
      badgeClass: "bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300",
    });
  }

  return groups;
}

export function LeadDetailSheet({
  lead,
  isOpen,
  onClose,
  members = [],
  onUpdateLead,
  onOpenConvertModal,
  onOpenNotConnectedModal,
  onOpenInDiscussionModal,
  onOpenEditModal,
}: LeadDetailSheetProps) {
  const { activeOrg } = useOrganisation();
  const isAdmin = hasPermission(activeOrg, PERMISSIONS.LEADS_ASSIGN);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLatestFirst, setIsLatestFirst] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "activity">("overview");
  const [showServicesInActivity, setShowServicesInActivity] = useState(false);

  if (!lead) return null;

  const rawHistory = lead.history || [];
  // Number items chronologically so Step 1 is always the beginning
  const numberedHistory = rawHistory.map((item, idx) => ({
    item,
    stepNumber: idx + 1,
  }));

  const displayHistory = isLatestFirst
    ? [...numberedHistory].reverse()
    : numberedHistory;

  const dueDateInfo = lead.paymentDueDate
    ? getDueDateStatus(lead.paymentDueDate)
    : { text: "No follow-up set", isUrgent: false };

  const handleStatusSelect = (newStatus: LeadStatus) => {
    if (newStatus === "converted" && onOpenConvertModal) {
      onOpenConvertModal(lead);
    } else if (newStatus === "not_connected" && onOpenNotConnectedModal) {
      onOpenNotConnectedModal(lead);
    } else if (newStatus === "in_discussion" && onOpenInDiscussionModal) {
      onOpenInDiscussionModal(lead);
    } else {
      onUpdateLead(lead.id, { status: newStatus });
    }
  };

  const dealAmount = lead.dealAmount || 0;
  const receivedAmount = lead.receivedAmount || 0;
  const pendingAmount = lead.pendingAmount || 0;
  const progressPct =
    dealAmount > 0 ? Math.min(100, Math.max(0, Math.round((receivedAmount / dealAmount) * 100))) : 0;
  const serviceGroups = groupServices(lead.services || []);
  const displayName = lead.restaurantName || lead.company || lead.name;
  const showOwnerSub =
    Boolean(lead.name) && lead.name.trim().toLowerCase() !== displayName.trim().toLowerCase();
  const showCitySub =
    Boolean(lead.city) && lead.city.trim().toLowerCase() !== "unspecified";

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        hideCloseButton
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-full sm:max-w-lg p-0 flex flex-col bg-white dark:bg-zinc-950 border-l border-slate-200 dark:border-zinc-800"
      >
        <SheetTitle className="sr-only">{displayName}</SheetTitle>
        <SheetDescription className="sr-only">Lead details and activity</SheetDescription>

        {/* Sticky Top App Header */}
        <div className="sticky top-0 z-10 bg-white dark:bg-zinc-900 border-b border-slate-100 dark:border-zinc-800 px-4 pt-3 pb-3 space-y-3 shrink-0">
          {/* Top Nav: Back + Edit */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center h-8 w-8 -ml-1.5 rounded-md text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
              aria-label="Back"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            {onOpenEditModal && (
              <button
                type="button"
                onClick={() => onOpenEditModal(lead)}
                className="text-xs font-bold text-primary hover:underline px-2 py-1 cursor-pointer"
              >
                Edit
              </button>
            )}
          </div>

          {/* Identity Row: Monogram + Title + Status Dropdown */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground text-sm font-bold tracking-wide">
                {getMonogram(displayName)}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100 truncate leading-tight">
                  {displayName}
                </h2>
                {(showOwnerSub || showCitySub) && (
                  <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                    {showOwnerSub ? lead.name : ""}
                    {showOwnerSub && showCitySub ? " • " : ""}
                    {showCitySub ? lead.city : ""}
                  </p>
                )}
              </div>
            </div>

            <Select value={lead.status} onValueChange={handleStatusSelect}>
              <SelectTrigger className="h-8 w-auto gap-1.5 px-2.5 text-xs font-semibold rounded-md border bg-emerald-50/70 text-emerald-800 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shrink-0">
                <span>{STATUS_CONFIG[lead.status]?.label}</span>
              </SelectTrigger>
              <SelectContent align="end" className="w-[170px] p-1.5 shadow-xl">
                {Object.values(STATUS_CONFIG).map((s) => (
                  <SelectItem key={s.value} value={s.value} className="py-1.5 px-2.5">
                    <div className="flex items-center gap-2">
                      <StatusSolidIcon status={s.value} />
                      <span className="font-semibold text-xs">{s.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Segmented Tabs: Overview | Activity (Admin only for Activity) */}
          {isAdmin && (
            <div className="grid grid-cols-2 p-1 rounded-md bg-slate-100 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => setActiveTab("overview")}
                className={`h-10 text-xs font-semibold rounded-sm transition-all cursor-pointer focus:outline-none ${
                  activeTab === "overview"
                    ? "bg-white dark:bg-zinc-900 text-primary shadow-2xs"
                    : "text-slate-500 dark:text-zinc-400 hover:text-slate-800"
                }`}
              >
                Overview
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("activity")}
                className={`h-10 text-xs font-semibold rounded-sm transition-all cursor-pointer focus:outline-none ${
                  activeTab === "activity"
                    ? "bg-white dark:bg-zinc-900 text-primary shadow-2xs"
                    : "text-slate-500 dark:text-zinc-400 hover:text-slate-800"
                }`}
              >
                Activity ({rawHistory.length})
              </button>
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 focus:outline-none">
          {(!isAdmin || activeTab === "overview") && (
            <>
              {/* Primary Payment Hero Card (when converted or deal > 0) */}
              {(lead.status === "converted" || dealAmount > 0) && (
                <div className="rounded-lg bg-primary text-primary-foreground p-4 space-y-3 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs text-white/85 font-medium">
                      Pending due
                    </span>
                    <span className="px-2 py-0.5 rounded-sm bg-[#F5DCA4] text-[#6B4A08] text-[10.5px] font-bold">
                      {lead.paymentStatus === "paid"
                        ? "Fully paid"
                        : lead.paymentStatus === "partial"
                        ? "Advance paid"
                        : "Payment pending"}
                    </span>
                  </div>

                  <div className="text-3xl font-extrabold tracking-tight tabular-nums">
                    {formatINR(pendingAmount)}
                  </div>

                  {/* Progress Bar */}
                  <div className="h-1.5 w-full rounded-full bg-white/25 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span>Received {formatINR(receivedAmount)}</span>
                    <span>Total {formatINR(dealAmount)}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenEditModal
                        ? onOpenEditModal(lead)
                        : onOpenConvertModal?.(lead)
                    }
                    className="w-full h-10 rounded-md bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    {lead.paymentDueDate && pendingAmount > 0
                      ? `Reminder: ${dueDateInfo.text}`
                      : "Set payment reminder"}
                  </button>
                </div>
              )}

              {/* Callback Reminder Banner (non-converted leads with paymentDueDate) */}
              {lead.status !== "converted" && dealAmount <= 0 && lead.paymentDueDate && (
                <div className="flex items-center justify-between p-3 rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    <span className="font-medium">Follow-up:</span>
                  </div>
                  <span className="font-semibold text-slate-800 dark:text-zinc-200">
                    {formatDateTime(lead.paymentDueDate)}
                  </span>
                </div>
              )}

              {/* Services Card */}
              <div className="rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                    Services ({lead.services.length})
                  </span>
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onUpdateLead(lead.id, { workDone: !lead.workDone })}
                    className={`inline-flex items-center gap-1 text-xs font-semibold cursor-pointer ${
                      lead.workDone
                        ? "text-primary"
                        : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{lead.workDone ? "Work done" : "Mark work done"}</span>
                  </button>
                </div>

                {serviceGroups.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-zinc-800">
                    {serviceGroups.map((g) => (
                      <div key={g.key} className="flex items-center gap-3 py-2.5 first:pt-1 last:pb-1">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-xs font-bold ${g.badgeClass}`}
                        >
                          {g.letter}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                            {g.title}
                          </div>
                          <div className="text-[11.5px] text-slate-500 dark:text-zinc-400">
                            {g.subtitles.join(" · ")}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-1">No services selected yet.</p>
                )}

                {onOpenConvertModal && (
                  <button
                    type="button"
                    onClick={() => onOpenConvertModal(lead)}
                    className="w-full h-10 rounded-md border border-dashed border-primary/40 text-primary hover:bg-primary/5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>+ Add repeat deal</span>
                  </button>
                )}
              </div>

              {/* Latest Remark (if present) */}
              {lead.notes && lead.notes.trim() && (
                <div className="rounded-lg border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-1">
                  <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Remark
                  </span>
                  <p className="text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                    {lead.notes}
                  </p>
                </div>
              )}

              {/* Footer Meta */}
              <p className="text-xs text-slate-500 dark:text-zinc-400 px-0.5">
                {isAdmin ? `Via ${SOURCE_LABELS[lead.source] || lead.source} · ` : ""}
                Registered {formatDateTime(lead.createdAt)}
                {isAdmin && (lead.returnedCount || 0) > 0
                  ? ` · ${lead.returnedCount} ${
                      lead.returnedCount === 1 ? "attempt" : "attempts"
                    }`
                  : ""}
              </p>
            </>
          )}

          {/* Conversation & Step-by-Step History Timeline (Admin only) */}
          {isAdmin && activeTab === "activity" && (
          <div className="space-y-3.5">
            {/* Collapsible Services Bar */}
            {lead.services.length > 0 && (
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-900 px-3.5 py-2.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary text-[11px] font-bold tabular-nums">
                      {lead.services.length}
                    </span>
                    <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
                      {lead.services.length === 1 ? "Service" : "Services"} on this lead
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowServicesInActivity((v) => !v)}
                    className="px-2.5 py-1 rounded-sm bg-primary/10 hover:bg-primary/15 text-[11px] font-semibold text-primary transition-colors cursor-pointer shrink-0"
                  >
                    {showServicesInActivity ? "Hide" : "Show"}
                  </button>
                </div>

                {showServicesInActivity && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/70 dark:border-zinc-800">
                    {lead.services.map((serviceKey: ServiceType) => {
                      const config = SERVICES_CONFIG[serviceKey];
                      if (!config) return null;
                      return (
                        <span
                          key={serviceKey}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-semibold border ${config.color}`}
                        >
                          <ServiceSolidIcon service={serviceKey} className="h-3 w-3 shrink-0" />
                          <span>{config.short || config.label}</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Lead Journey Header */}
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Lead journey
              </span>
              <button
                type="button"
                onClick={() => setIsLatestFirst((v) => !v)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-slate-100 dark:bg-zinc-800 hover:bg-primary/10 text-[11px] font-semibold text-slate-700 hover:text-primary dark:text-zinc-300 transition-colors cursor-pointer"
              >
                <span>{isLatestFirst ? "Newest first" : "Oldest first"}</span>
                <ArrowDownUp className="h-3 w-3" />
              </button>
            </div>

            {displayHistory.length === 0 ? (
              <div className="text-center py-8 text-xs text-muted-foreground rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800">
                No activity recorded yet.
              </div>
            ) : (
              <div className="relative pl-11 space-y-3 before:absolute before:left-[15px] before:top-4 before:bottom-4 before:w-px before:bg-slate-200 dark:before:bg-zinc-800">
                {displayHistory.map(({ item, stepNumber }) => {
                  const step = getStepInfo(item, stepNumber);
                  const isDealEvent =
                    item.action === "converted" ||
                    item.action === "re_converted" ||
                    item.action === "payment_received";

                  const fromLabel = item.fromStatus
                    ? STATUS_CONFIG[item.fromStatus]?.label || item.fromStatus
                    : null;
                  const toLabel = item.toStatus
                    ? STATUS_CONFIG[item.toStatus]?.label || item.toStatus
                    : null;
                  const hasTransition = Boolean(
                    fromLabel && toLabel && item.fromStatus !== item.toStatus
                  );
                  const isBoilerplateStatusNote =
                    typeof item.notes === "string" &&
                    /^Status changed from .+ to .+$/.test(item.notes.trim());
                  const rawNoteText =
                    hasTransition && isBoilerplateStatusNote
                      ? ""
                      : item.notes || (!hasTransition ? step.description : "");
                  const noteText =
                    rawNoteText &&
                    !hasTransition &&
                    rawNoteText.trim().toLowerCase() === step.title.trim().toLowerCase()
                      ? ""
                      : rawNoteText;
                  const reasonText = item.reason?.trim() || "";
                  const scheduledFollowUp = item.paymentDueDate
                    ? formatDateTime(item.paymentDueDate)
                    : "";
                  const stepServices = Array.isArray(item.services) ? item.services : [];

                  const rawActorName = item.changedBy || "Staff";
                  const normActor = rawActorName.trim().toLowerCase();
                  const normActorEmail = item.changedByEmail?.trim().toLowerCase();
                  const exactNameMatches =
                    !item.changedById && !normActorEmail
                      ? members.filter((m) => m.name.trim().toLowerCase() === normActor)
                      : [];
                  const matchedActor =
                    (item.changedById
                      ? members.find((m) => m.id === item.changedById)
                      : undefined) ||
                    (normActorEmail
                      ? members.find(
                          (m) => m.email && m.email.trim().toLowerCase() === normActorEmail
                        )
                      : undefined) ||
                    members.find(
                      (m) => m.email && m.email.trim().toLowerCase() === normActor
                    ) ||
                    (exactNameMatches.length === 1 ? exactNameMatches[0] : undefined);

                  const actorName = matchedActor?.name || rawActorName;
                  const actorInitials =
                    actorName
                      .split(" ")
                      .filter(Boolean)
                      .map((p) => p[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2) || "S";

                  const badgeStyle =
                    item.action === "work_done"
                      ? { bg: "bg-emerald-700 text-white", icon: <Check className="h-4 w-4" /> }
                      : isDealEvent
                      ? { bg: "bg-amber-700 text-white", icon: <IndianRupee className="h-4 w-4" /> }
                      : item.action === "created"
                      ? { bg: "bg-sky-700 text-white", icon: <Plus className="h-4 w-4" /> }
                      : { bg: "bg-primary text-primary-foreground", icon: <Clock className="h-3.5 w-3.5" /> };

                  const cardTitle =
                    item.action === "work_done"
                      ? "Work completed"
                      : item.action === "converted"
                      ? "Lead converted"
                      : item.action === "re_converted"
                      ? "Repeat deal closed"
                      : item.action === "payment_received"
                      ? "Payment received"
                      : item.action === "created"
                      ? "Lead created"
                      : step.title;

                  const cardSurfaceClass =
                    item.action === "work_done"
                      ? "bg-sky-50/80 border-sky-200/80 dark:bg-sky-950/25 dark:border-sky-900/60"
                      : isDealEvent || item.toStatus === "converted"
                      ? "bg-emerald-50/80 border-emerald-200/80 dark:bg-emerald-950/25 dark:border-emerald-900/60"
                      : item.action === "not_interested" || item.toStatus === "not_interested"
                      ? "bg-rose-50/75 border-rose-200/80 dark:bg-rose-950/25 dark:border-rose-900/60"
                      : item.action === "not_connected" || item.toStatus === "not_connected"
                      ? "bg-purple-50/75 border-purple-200/80 dark:bg-purple-950/25 dark:border-purple-900/60"
                      : item.toStatus === "in_discussion"
                      ? "bg-amber-50/75 border-amber-200/80 dark:bg-amber-950/25 dark:border-amber-900/60"
                      : item.action === "created"
                      ? "bg-stone-50/90 border-stone-200/80 dark:bg-zinc-900/80 dark:border-zinc-800"
                      : "bg-primary/[0.05] border-primary/20 dark:bg-primary/10 dark:border-primary/25";

                  return (
                    <div key={item.id || stepNumber} className="relative">
                      {/* Left Square Timeline Badge */}
                      <div
                        className={`absolute -left-11 top-3 flex h-8 w-8 items-center justify-center rounded-sm shadow-2xs ${badgeStyle.bg}`}
                      >
                        {badgeStyle.icon}
                      </div>

                      <div className={`rounded-md border p-3.5 space-y-2.5 shadow-2xs ${cardSurfaceClass}`}>
                        {/* Title & Timestamp */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-[13px] font-bold text-slate-900 dark:text-zinc-100 leading-snug">
                              {cardTitle}
                            </div>
                            {hasTransition && (
                              <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                                {fromLabel} → {toLabel}
                              </div>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-400 dark:text-zinc-500 shrink-0 tabular-nums">
                            {formatDateTime(item.timestamp)}
                          </span>
                        </div>

                        {/* Reason */}
                        {reasonText && (
                          <div className="rounded-sm bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1.5 border border-rose-200/70 dark:border-rose-800/60 text-xs text-rose-800 dark:text-rose-200 font-medium">
                            {reasonText}
                          </div>
                        )}

                        {/* Note / Remark */}
                        {noteText && (
                          <div className="rounded-sm bg-white dark:bg-zinc-900/90 border border-black/[0.05] dark:border-zinc-800 px-3 py-2 text-xs text-slate-700 dark:text-zinc-300 leading-relaxed">
                            {noteText}
                          </div>
                        )}

                        {/* Financial 3-Column Grid */}
                        {isDealEvent && item.dealAmount !== undefined && item.dealAmount > 0 && (
                          <div className="grid grid-cols-3 gap-2 rounded-sm bg-white dark:bg-zinc-900/90 border border-black/[0.05] dark:border-zinc-800 p-2.5">
                            <div>
                              <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                                Deal
                              </div>
                              <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums mt-0.5">
                                {formatINR(item.dealAmount)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                                Received
                              </div>
                              <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 tabular-nums mt-0.5">
                                {formatINR(item.receivedAmount)}
                              </div>
                            </div>
                            <div>
                              <div className="text-[10.5px] text-slate-500 dark:text-zinc-400">
                                Due
                              </div>
                              <div className="text-xs font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-0.5">
                                {formatINR(item.pendingAmount)}
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Follow-up & Services */}
                        {(scheduledFollowUp || stepServices.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            {scheduledFollowUp && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-amber-50 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/70 font-medium">
                                <Clock className="h-3 w-3 shrink-0" />
                                <span>Follow-up: {scheduledFollowUp}</span>
                              </span>
                            )}
                            {stepServices.map((srv) => {
                              const cfg = SERVICES_CONFIG[srv];
                              if (!cfg) return null;
                              return (
                                <span
                                  key={srv}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border font-semibold ${cfg.color}`}
                                >
                                  <ServiceSolidIcon service={srv} className="h-3 w-3 shrink-0" />
                                  <span>{cfg.short}</span>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Call Telemetry & Recording Player */}
                        {(item.recordingUrl ||
                          item.callOutcome ||
                          item.callDurationSec !== undefined ||
                          item.ringingDurationSec !== undefined) && (
                          <div className="rounded-sm border border-black/[0.06] dark:border-zinc-800 bg-white dark:bg-zinc-900/90 p-2.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-1.5">
                                {item.callOutcome === "answered" ? (
                                  <span className="inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    Picked Up
                                  </span>
                                ) : item.callOutcome === "busy" ? (
                                  <span className="inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                    Busy / Switch Off
                                  </span>
                                ) : item.callOutcome === "ringing_no_answer" ? (
                                  <span className="inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                    Ringing / No Answer
                                  </span>
                                ) : (
                                  <span className="font-semibold text-slate-500">
                                    Call Log
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2.5 text-[10.5px] font-semibold text-slate-500 tabular-nums">
                                {item.ringingDurationSec !== undefined &&
                                  item.ringingDurationSec > 0 && (
                                    <span>Ring: {item.ringingDurationSec}s</span>
                                  )}
                                {item.callDurationSec !== undefined &&
                                  item.callDurationSec > 0 && (
                                    <span className="text-emerald-700 dark:text-emerald-400">
                                      Talk:{" "}
                                      {Math.floor(item.callDurationSec / 60)}:
                                      {String(item.callDurationSec % 60).padStart(
                                        2,
                                        "0"
                                      )}
                                    </span>
                                  )}
                              </div>
                            </div>
                            {item.recordingUrl && (
                              <audio
                                controls
                                preload="none"
                                src={item.recordingUrl}
                                className="w-full h-8"
                              />
                            )}
                          </div>
                        )}

                        {/* Actor Footer */}
                        <div className="flex items-center gap-2 pt-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                          <MemberAvatar
                            name={actorName}
                            initials={actorInitials}
                            avatar={matchedActor?.avatar}
                            size="xs"
                          />
                          <span className="font-medium text-slate-600 dark:text-zinc-300 truncate">
                            {actorName}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="sticky bottom-0 z-10 border-t border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              void triggerLeadCall({
                leadId: lead.id,
                phone: lead.phone,
                restaurantName: lead.restaurantName || lead.name,
                organisationId: lead.organisationId,
              });
            }}
            aria-label="Call on mobile app"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-primary hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <Phone className="h-4 w-4" />
          </button>
          <a
            href={getWhatsAppUrl(lead.phone)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-primary hover:bg-slate-50 transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
          <button
            type="button"
            onClick={() => {
              if (pendingAmount > 0 && onOpenEditModal) {
                onOpenEditModal(lead);
              } else if (onOpenConvertModal) {
                onOpenConvertModal(lead);
              } else if (onOpenEditModal) {
                onOpenEditModal(lead);
              }
            }}
            className="flex-1 h-11 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold flex items-center justify-center shadow-2xs transition-colors cursor-pointer"
          >
            {pendingAmount > 0
              ? `Collect ${formatINR(pendingAmount)}`
              : lead.status === "converted"
              ? "+ Add Repeat Deal"
              : "Mark Converted"}
          </button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
