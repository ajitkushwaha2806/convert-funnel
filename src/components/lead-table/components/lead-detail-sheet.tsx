"use client";

import { useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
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
import { Lead, LeadHistoryItem, LeadStatus, ServiceType } from "@/types/lead";
import { formatINR } from "@/helpers/currency.helper";
import { formatDateTime, getDueDateStatus } from "@/helpers/date.helper";
import { getWhatsAppUrl } from "@/helpers/lead.helper";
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
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Layers,
  Mail,
  MapPin,
  MessageSquare,
  MessageSquarePlus,
  MessagesSquare,
  Phone,
  PhoneCall,
  PhoneOff,
  Pencil,
  PlusCircle,
  Send,
  ShieldAlert,
  Sparkles,
  Tag,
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
  const isAdmin = activeOrg?.role !== "Member";
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLatestFirst, setIsLatestFirst] = useState(false);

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

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-full sm:max-w-xl md:max-w-2xl overflow-y-auto p-0 flex flex-col bg-white dark:bg-zinc-950"
      >
        {/* Sticky Sheet Header */}
        <div className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/95 px-5 sm:px-6 py-4 backdrop-blur dark:bg-zinc-900/95 dark:border-zinc-800">
          <SheetHeader className="space-y-1.5 text-left">
            <div className="flex items-center justify-between gap-3 pr-7">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 border border-primary/20 text-primary">
                  <Building2 className="h-4 w-4" />
                </span>
                <SheetTitle className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 truncate">
                  {lead.restaurantName || lead.company}
                </SheetTitle>
              </div>

              {/* Status Selector Pill & Edit Button */}
              <div className="flex items-center gap-2">
                {onOpenEditModal && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenEditModal(lead)}
                    className="h-8 gap-1.5 text-xs font-semibold rounded-md border shadow-2xs cursor-pointer text-slate-700 hover:text-primary hover:border-primary/40 dark:text-zinc-200"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </Button>
                )}

                <Select value={lead.status} onValueChange={handleStatusSelect}>
                <SelectTrigger className="h-8 w-auto gap-1.5 text-xs font-semibold rounded-md border shadow-2xs">
                  <StatusSolidIcon status={lead.status} />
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
          </div>

            <SheetDescription className="text-xs text-slate-500 font-medium flex flex-wrap items-center gap-2 pt-0.5">
              <span className="flex items-center gap-1 text-slate-800 dark:text-zinc-200 font-semibold">
                <User className="h-3 w-3 text-slate-400" />
                {lead.name}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                {lead.city}
              </span>
              {isAdmin && (
                <>
                  <span>•</span>
                  <span className="text-slate-600 dark:text-zinc-400 font-medium">
                    {SOURCE_LABELS[lead.source] || lead.source}
                  </span>
                  {lead.adSource && (
                    <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 text-[10.5px] font-semibold">
                      {lead.adSource}
                    </span>
                  )}
                </>
              )}
            </SheetDescription>
          </SheetHeader>
        </div>

        {/* Scrollable Body Content */}
        <div className="flex-1 space-y-5 px-6 py-4">
          {/* Quick Contact & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-md bg-slate-50/70 border border-slate-200/80 dark:bg-zinc-900/60 dark:border-zinc-800">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <a
                href={getWhatsAppUrl(lead.phone)}
                target="_blank"
                rel="noopener noreferrer"
                title={`Open WhatsApp chat with ${lead.phone}`}
                className="inline-flex items-center gap-1.5 font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-md border border-emerald-200/80 transition-colors dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300"
              >
                <Phone className="h-3.5 w-3.5" />
                <span>{lead.phone}</span>
              </a>

              {lead.email && (
                <a
                  href={`mailto:${lead.email}`}
                  className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 px-2 py-1 rounded-md border border-slate-200 bg-white transition-colors dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300"
                >
                  <Mail className="h-3 w-3 text-slate-400" />
                  <span className="truncate max-w-[170px]">{lead.email}</span>
                </a>
              )}
            </div>

            <div className="text-[11px] text-slate-500 font-medium">
              Registered on {formatDateTime(lead.createdAt)}
            </div>
          </div>

          {/* Deal & Financials Overview Card OR Clean Pipeline Stage Card */}
          {lead.status === "converted" || Boolean(lead.dealAmount && lead.dealAmount > 0) ? (
            <div className="rounded-xl border border-slate-200/90 bg-gradient-to-br from-white to-slate-50/80 p-4 shadow-xs dark:from-zinc-900 dark:to-zinc-900/60 dark:border-zinc-800">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-slate-100 dark:border-zinc-800">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-zinc-200">
                  <IndianRupee className="h-4 w-4 text-emerald-600" />
                  <span>Deal & Payment Summary</span>
                  {rawHistory.filter((h) => h.action === "converted" || h.action === "re_converted").length > 1 && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                      {rawHistory.filter((h) => h.action === "converted" || h.action === "re_converted").length} Deals Closed
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => onUpdateLead(lead.id, { workDone: !lead.workDone })}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer shadow-2xs transition-colors ${
                      lead.workDone
                        ? "bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-700"
                        : "bg-white text-slate-700 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 dark:bg-zinc-800 dark:text-zinc-200 dark:border-zinc-700"
                    }`}
                    title={lead.workDone ? "Click to mark work in progress" : "Click to mark work done"}
                  >
                    <CheckCircle2 className={`h-3.5 w-3.5 ${lead.workDone ? "text-emerald-600" : "text-slate-400"}`} />
                    <span>{lead.workDone ? "Work Done" : "Mark Work Done"}</span>
                  </button>
                  {onOpenConvertModal && (
                    <button
                      type="button"
                      onClick={() => onOpenConvertModal(lead)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer shadow-2xs transition-colors"
                      title="Client buying another service? Record repeat order"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      <span>+ Repeat Deal</span>
                    </button>
                  )}
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      lead.paymentStatus === "paid"
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50"
                        : lead.paymentStatus === "partial"
                        ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50"
                        : (lead.receivedAmount || 0) === 0 && (lead.dealAmount || 0) > 0
                        ? "bg-amber-50 text-amber-800 border-amber-200/90 dark:bg-amber-950/50 dark:text-amber-300"
                        : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50"
                    }`}
                  >
                    {lead.paymentStatus === "paid"
                      ? "Fully Paid"
                      : lead.paymentStatus === "partial"
                      ? "Advance Paid"
                      : (lead.receivedAmount || 0) === 0 && (lead.dealAmount || 0) > 0
                      ? "0 Advance • Work in Progress"
                      : "Payment Pending"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="rounded-lg bg-white p-2.5 border border-slate-100 shadow-2xs dark:bg-zinc-800/60 dark:border-zinc-700">
                  <span className="text-[11px] font-medium text-slate-500 block">Total Agreed</span>
                  <span className="text-base font-bold text-slate-900 dark:text-zinc-100">
                    {formatINR(lead.dealAmount)}
                  </span>
                </div>

                <div className="rounded-lg bg-emerald-50/50 p-2.5 border border-emerald-100 shadow-2xs dark:bg-emerald-950/20 dark:border-emerald-800">
                  <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300 block">Advance Rec.</span>
                  <span className="text-base font-bold text-emerald-600">
                    {formatINR(lead.receivedAmount)}
                  </span>
                </div>

                <div className="rounded-lg bg-rose-50/50 p-2.5 border border-rose-100 shadow-2xs dark:bg-rose-950/20 dark:border-rose-800">
                  <span className="text-[11px] font-medium text-rose-700 dark:text-rose-300 block">Pending Due</span>
                  <span className="text-base font-bold text-rose-600">
                    {formatINR(lead.pendingAmount)}
                  </span>
                </div>
              </div>

              {/* Payment Follow-up Due Date Info */}
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs dark:border-zinc-800">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400">
                  <Calendar className="h-3.5 w-3.5 text-amber-600" />
                  <span>
                    {(lead.receivedAmount || 0) === 0 && (lead.dealAmount || 0) > 0
                      ? "Post-Work Payment Collection Follow-up:"
                      : (lead.pendingAmount || 0) > 0
                      ? "Payment Reminder Follow-up:"
                      : "Payment Terms:"}
                  </span>
                </div>
                <span
                  className={`font-semibold ${
                    (lead.pendingAmount || 0) <= 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : dueDateInfo.isUrgent
                      ? "text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200"
                      : "text-slate-800 dark:text-zinc-200"
                  }`}
                >
                  {(lead.pendingAmount || 0) <= 0 ? "Settled • No Dues Pending" : dueDateInfo.text}
                </span>
              </div>
            </div>
          ) : (
            /* Clean Pipeline Stage Banner for un-converted leads (No Payment Box) */
            <div className="space-y-3">
              {/* Scheduled Callback indicator for non-converted leads */}
              {lead.paymentDueDate && (
                <div className="flex items-center justify-between p-3 rounded-md border border-slate-200/80 bg-slate-50/70 text-xs dark:bg-zinc-900/60 dark:border-zinc-800">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-zinc-400">
                    <Clock className="h-3.5 w-3.5 text-primary" />
                    <span className="font-medium">Scheduled Follow-up Callback:</span>
                  </div>
                  <span
                    className={`font-semibold ${
                      dueDateInfo.isUrgent
                        ? "text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 dark:bg-rose-950/60 dark:border-rose-800"
                        : "text-slate-800 dark:text-zinc-200"
                    }`}
                  >
                    {formatDateTime(lead.paymentDueDate)} ({dueDateInfo.text})
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Enrolled Food-Tech Services */}
          {lead.services.length > 0 && (
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" />
                Services Enrolled ({lead.services.length})
              </span>

              <div className="flex flex-wrap gap-1.5">
                {lead.services.map((serviceKey: ServiceType) => {
                  const config = SERVICES_CONFIG[serviceKey];
                  if (!config) return null;
                  return (
                    <span
                      key={serviceKey}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border shadow-2xs ${config.color}`}
                    >
                      <ServiceSolidIcon service={serviceKey} className="h-3.5 w-3.5 shrink-0" />
                      <span>{config.label}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Conversation & Step-by-Step History Timeline (Admin only) */}
          {isAdmin && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 rounded-md bg-primary/10 text-primary border border-primary/20 text-[11px] font-bold items-center justify-center tabular-nums">
                  {rawHistory.length}
                </span>
                <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                  Lead Journey & Activity
                </span>
              </div>

              {/* Order Toggle */}
              <button
                type="button"
                onClick={() => setIsLatestFirst((v) => !v)}
                className="flex items-center gap-1 text-[11px] font-semibold text-primary hover:bg-primary/15 cursor-pointer bg-primary/10 px-2.5 py-1 rounded-md transition-colors"
              >
                <ArrowDownUp className="h-3 w-3" />
                <span>{isLatestFirst ? "Latest First" : "Step 1 → End"}</span>
              </button>
            </div>

            {displayHistory.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">
                No activity recorded yet.
              </div>
            ) : (
              <div className="relative pl-7 space-y-3 before:absolute before:left-[11px] before:top-3 before:bottom-3 before:w-px before:bg-slate-200 dark:before:bg-slate-800">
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
                  // Strictly match by _id first, then email, then unique exact full name (never partial/token match)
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
                  const actorInitials = actorName
                    .split(" ")
                    .filter(Boolean)
                    .map((p) => p[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2) || "S";

                  return (
                    <div key={item.id || stepNumber} className="relative">
                      {/* Numbered step circle */}
                      <div
                        className={`absolute -left-7 top-3 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold bg-white dark:bg-zinc-900 ${step.dotClass}`}
                      >
                        {stepNumber}
                      </div>

                      <div className="rounded-md border border-slate-200/80 p-3 bg-white hover:border-primary/40 transition-colors shadow-2xs dark:bg-zinc-900 dark:border-zinc-800 space-y-2">
                        {/* Header Row: Transition or Step Title + Timestamp */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          {hasTransition ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold border ${
                                  item.fromStatus && STATUS_CONFIG[item.fromStatus]?.buttonClass
                                    ? STATUS_CONFIG[item.fromStatus].buttonClass
                                    : "bg-slate-50 text-slate-700 border-slate-200"
                                }`}
                              >
                                {item.fromStatus && <StatusSolidIcon status={item.fromStatus} />}
                                <span>{fromLabel}</span>
                              </span>
                              <span className="text-slate-400 font-bold text-xs">→</span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold border ${
                                  item.toStatus && STATUS_CONFIG[item.toStatus]?.buttonClass
                                    ? STATUS_CONFIG[item.toStatus].buttonClass
                                    : "bg-slate-50 text-slate-900 border-slate-200"
                                }`}
                              >
                                {item.toStatus && <StatusSolidIcon status={item.toStatus} />}
                                <span>{toLabel}</span>
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2 min-w-0">
                              <span className={`px-2 py-0.5 rounded text-[11px] font-bold border shrink-0 ${step.tagClass}`}>
                                {step.tag}
                              </span>
                              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                {step.title}
                              </span>
                            </div>
                          )}

                          <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 font-medium shrink-0">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(item.timestamp)}
                          </span>
                        </div>

                        {/* Selected Reason (e.g. Not Interested reason) */}
                        {reasonText && (
                          <div className="flex items-center gap-2 rounded-md bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1.5 border border-rose-200/70 dark:border-rose-800/60 text-xs">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 shrink-0">
                              Reason:
                            </span>
                            <span className="font-semibold text-rose-900 dark:text-rose-200">
                              {reasonText}
                            </span>
                          </div>
                        )}

                        {/* Notes / Remarks */}
                        {noteText && (
                          <div className="flex items-start gap-2 rounded-md bg-slate-50/80 dark:bg-zinc-800/50 px-2.5 py-2 border border-slate-100 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300">
                            <MessageSquare className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                                Remark
                              </span>
                              <p className="leading-relaxed">{noteText}</p>
                            </div>
                          </div>
                        )}

                        {/* Scheduled Follow-up & Services on this step */}
                        {(scheduledFollowUp || stepServices.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                            {scheduledFollowUp && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 font-medium">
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
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold ${cfg.color}`}
                                >
                                  <ServiceSolidIcon service={srv} className="h-3 w-3 shrink-0" />
                                  <span>{cfg.short}</span>
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Financial Snapshot pill ONLY when a deal or payment occurred */}
                        {isDealEvent && item.dealAmount !== undefined && item.dealAmount > 0 && (
                          <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium bg-emerald-50/60 dark:bg-emerald-950/30 px-2.5 py-1.5 rounded-md border border-emerald-200/60 dark:border-emerald-800">
                            <span>
                              <span className="text-emerald-800 dark:text-emerald-300 font-semibold">Deal: </span>
                              <strong className="text-slate-900 dark:text-zinc-100 font-bold">{formatINR(item.dealAmount)}</strong>
                            </span>
                            <span className="text-emerald-300">•</span>
                            <span>
                              <span className="text-emerald-800 dark:text-emerald-300 font-semibold">Received: </span>
                              <strong className="text-emerald-700 dark:text-emerald-300 font-bold">{formatINR(item.receivedAmount)}</strong>
                            </span>
                            <span className="text-emerald-300">•</span>
                            <span>
                              <span className="text-rose-700 dark:text-rose-300 font-semibold">Due: </span>
                              <strong className="text-rose-700 dark:text-rose-300 font-bold">{formatINR(item.pendingAmount)}</strong>
                            </span>
                          </div>
                        )}

                        {/* Call Telemetry & Recording Player */}
                        {(item.recordingUrl ||
                          item.callOutcome ||
                          item.callDurationSec !== undefined ||
                          item.ringingDurationSec !== undefined) && (
                          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 p-2.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-1.5">
                                {item.callOutcome === "answered" ? (
                                  <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
                                    Picked Up
                                  </span>
                                ) : item.callOutcome === "busy" ? (
                                  <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
                                    Busy / Switch Off
                                  </span>
                                ) : item.callOutcome === "ringing_no_answer" ? (
                                  <span className="inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800">
                                    Ringing / No Answer
                                  </span>
                                ) : (
                                  <span className="font-semibold text-slate-500 dark:text-zinc-400">
                                    Call Log
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2.5 text-[10.5px] font-semibold text-slate-500 dark:text-zinc-400 tabular-nums">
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

                        {/* Single clean attribution footer with user profile avatar */}
                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1.5 border-t border-slate-100/80 dark:border-zinc-800/80">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <MemberAvatar
                              name={actorName}
                              initials={actorInitials}
                              avatar={matchedActor?.avatar}
                              size="sm"
                            />
                            <span className="truncate">
                              <strong className="text-slate-700 dark:text-zinc-200 font-semibold">
                                {actorName}
                              </strong>
                            </span>
                          </div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
                            {step.stepBadge}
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
      </SheetContent>
    </Sheet>
  );
}
