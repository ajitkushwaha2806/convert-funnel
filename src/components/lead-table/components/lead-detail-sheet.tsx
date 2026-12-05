"use client";

import { useState } from "react";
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
  STATUS_CONFIG,
} from "@/constants/lead.constants";
import { ServiceSolidIcon, StatusSolidIcon } from "./lead-table-cell-renderers";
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
  onUpdateLead: (id: string, updates: Partial<Lead>) => Promise<void>;
  onOpenConvertModal?: (lead: Lead) => void;
  onOpenNotConnectedModal?: (lead: Lead) => void;
  onOpenLowBudgetModal?: (lead: Lead) => void;
  onOpenTrustIssueModal?: (lead: Lead) => void;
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
    case "lapsed":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Lapsed Out",
        title: "Customer Lapsed / Hesitant / Unresponsive",
        tag: "⏸ Lapsed",
        tagClass: "bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700",
        description: item.notes || "Client was interested earlier but doubtful, confused or not responding.",
        dotClass: "border-slate-500 bg-slate-50 ring-2 ring-slate-500/20",
      };
    case "low_budget":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Low Budget",
        title: `Low Budget Lead (Cust: ${formatINR(item.customerBudget || 0)} vs Std: ${formatINR(item.serviceCharge || 0)})`,
        tag: "🏷️ Low Budget",
        tagClass: "bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700",
        description: item.notes || `Customer budget is ${formatINR(item.customerBudget || 0)}. Standard service charge is ${formatINR(item.serviceCharge || 0)}. Keep for offer campaigns.`,
        dotClass: "border-amber-500 bg-amber-50 ring-2 ring-amber-500/20",
      };
    case "trust_issue":
      return {
        stepBadge: `Step ${stepNumber}`,
        stepType: "Trust Issue",
        title: `Trust Issue & Advance Refused: ${item.trustIssueReason || "Customer refused advance"}`,
        tag: "🛡️ Trust Issue",
        tagClass: "bg-rose-50 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700",
        description: item.notes || item.trustIssueNotes || "Customer doubtful about agency/scam and refused advance payment.",
        dotClass: "border-rose-500 bg-rose-50 ring-2 ring-rose-500/20",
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
  onUpdateLead,
  onOpenConvertModal,
  onOpenNotConnectedModal,
  onOpenLowBudgetModal,
  onOpenTrustIssueModal,
  onOpenEditModal,
}: LeadDetailSheetProps) {
  const [talkNote, setTalkNote] = useState("");
  const [nextStepStatus, setNextStepStatus] = useState<LeadStatus | "">("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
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

  const handleAddStepTalk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!talkNote.trim()) return;

    setIsSubmitting(true);
    try {
      const updates: Partial<Lead> = {
        notes: talkNote.trim(),
      };

      if (nextStepStatus && nextStepStatus !== lead.status) {
        updates.status = nextStepStatus;
      }

      if (followUpDate) {
        const [year, month, day] = followUpDate.split("-").map(Number);
        const [hours, minutes] = (followUpTime || "17:00").split(":").map(Number);
        updates.paymentDueDate = new Date(year, month - 1, day, hours || 17, minutes || 0, 0, 0).toISOString();
      }

      await onUpdateLead(lead.id, updates);
      setTalkNote("");
      setNextStepStatus("");
      setFollowUpDate("");
      setFollowUpTime("");
    } catch (err) {
      console.error("Failed to add step update:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStatusSelect = (newStatus: LeadStatus) => {
    if (newStatus === "converted" && onOpenConvertModal) {
      onOpenConvertModal(lead);
    } else if (newStatus === "not_connected" && onOpenNotConnectedModal) {
      onOpenNotConnectedModal(lead);
    } else if (newStatus === "low_budget" && onOpenLowBudgetModal) {
      onOpenLowBudgetModal(lead);
    } else if (newStatus === "trust_issue" && onOpenTrustIssueModal) {
      onOpenTrustIssueModal(lead);
    } else {
      onUpdateLead(lead.id, { status: newStatus });
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl md:max-w-2xl overflow-y-auto p-0 flex flex-col bg-white dark:bg-slate-950"
      >
        {/* Sticky Sheet Header */}
        <div className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/95 px-6 py-4.5 backdrop-blur dark:bg-slate-900/95 dark:border-slate-800">
          <SheetHeader className="space-y-1 text-left">
            <div className="flex items-center justify-between gap-3 pr-6">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-600 dark:bg-indigo-950 dark:border-indigo-800">
                  <Building2 className="h-4 w-4" />
                </span>
                <SheetTitle className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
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
                    className="h-8 gap-1.5 text-xs font-semibold rounded-md border shadow-2xs cursor-pointer text-slate-700 hover:text-indigo-600 hover:border-indigo-300 dark:text-slate-200"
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
              <span className="flex items-center gap-1 text-slate-800 dark:text-slate-200 font-semibold">
                <User className="h-3 w-3 text-slate-400" />
                {lead.name}
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                {lead.city}
              </span>
              <span>•</span>
              <span className="capitalize text-slate-600 dark:text-slate-400 font-medium">
                {lead.source} inquiry
              </span>
            </SheetDescription>
          </SheetHeader>
        </div>

        {/* Scrollable Body Content */}
        <div className="flex-1 space-y-5 px-6 py-4">
          {/* Quick Contact & Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200/80 dark:bg-slate-900/50 dark:border-slate-800">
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
                  className="inline-flex items-center gap-1.5 text-slate-600 hover:text-slate-900 px-2 py-1 rounded-md border border-slate-200 bg-white transition-colors dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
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
          {lead.status === "converted" || (lead.dealAmount && lead.dealAmount > 0) ? (
            <div className="rounded-xl border border-slate-200/90 bg-gradient-to-br from-white to-slate-50/80 p-4 shadow-xs dark:from-slate-900 dark:to-slate-900/60 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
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
                        : "bg-white text-slate-700 border-slate-300 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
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
                <div className="rounded-lg bg-white p-2.5 border border-slate-100 shadow-2xs dark:bg-slate-800/60 dark:border-slate-700">
                  <span className="text-[11px] font-medium text-slate-500 block">Total Agreed</span>
                  <span className="text-base font-bold text-slate-900 dark:text-slate-100">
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
              <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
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
                      : "text-slate-800 dark:text-slate-200"
                  }`}
                >
                  {(lead.pendingAmount || 0) <= 0 ? "Settled • No Dues Pending" : dueDateInfo.text}
                </span>
              </div>
            </div>
          ) : (
            /* Clean Pipeline Stage Banner for un-converted leads (No Payment Box) */
            <div className="space-y-3">
              {/* If low budget or custom budget entered, show the campaign readiness card */}
              {(lead.status === "low_budget" || (lead.customerBudget && lead.customerBudget > 0)) && (
                <div className="rounded-xl border border-amber-300 bg-gradient-to-br from-amber-50/90 to-orange-50/50 p-4 shadow-xs dark:from-amber-950/40 dark:to-orange-950/20 dark:border-amber-800">
                  <div className="flex items-center justify-between gap-2 pb-2 mb-3 border-b border-amber-200/80 dark:border-amber-800">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-950 dark:text-amber-200">
                      <Tag className="h-4 w-4 text-amber-600" />
                      <span>Low Budget & Offer Campaign Details</span>
                    </div>
                    {onOpenLowBudgetModal && (
                      <button
                        type="button"
                        onClick={() => onOpenLowBudgetModal(lead)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 shadow-2xs cursor-pointer dark:bg-slate-800 dark:border-amber-700 dark:text-amber-200"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Edit Budget</span>
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-lg bg-white p-2.5 border border-amber-200/80 shadow-2xs dark:bg-slate-800 dark:border-slate-700">
                      <span className="text-[11px] font-medium text-slate-500 block">Customer Budget</span>
                      <span className="text-base font-bold text-amber-700 dark:text-amber-300">
                        {formatINR(lead.customerBudget || 0)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white p-2.5 border border-indigo-200/80 shadow-2xs dark:bg-slate-800 dark:border-slate-700">
                      <span className="text-[11px] font-medium text-slate-500 block">Service Charge</span>
                      <span className="text-base font-bold text-indigo-700 dark:text-indigo-300">
                        {formatINR(lead.serviceCharge || 0)}
                      </span>
                    </div>
                    <div className="rounded-lg bg-white p-2.5 border border-rose-200/80 shadow-2xs dark:bg-slate-800 dark:border-slate-700">
                      <span className="text-[11px] font-medium text-slate-500 block">Discount Margin</span>
                      <span className="text-base font-bold text-rose-600 dark:text-rose-400">
                        {formatINR(Math.max(0, (lead.serviceCharge || 0) - (lead.customerBudget || 0)))}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2.5 text-[11px] text-amber-900/80 dark:text-amber-300/80 font-medium">
                    📞 Call directly when running promotional discount offers near {formatINR(lead.customerBudget || 0)}.
                  </p>
                </div>
              )}

              {/* If trust issue recorded, show the credibility & resolution card */}
              {(lead.status === "trust_issue" || lead.trustIssueReason) && (
                <div className="rounded-xl border border-rose-300 bg-gradient-to-br from-rose-50/90 to-red-50/50 p-4 shadow-xs dark:from-rose-950/40 dark:to-red-950/20 dark:border-rose-800">
                  <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-rose-200/80 dark:border-rose-800">
                    <div className="flex items-center gap-2 text-xs font-bold text-rose-950 dark:text-rose-200">
                      <ShieldAlert className="h-4 w-4 text-rose-600" />
                      <span>Trust Issue & Refused Advance</span>
                    </div>
                    {onOpenTrustIssueModal && (
                      <button
                        type="button"
                        onClick={() => onOpenTrustIssueModal(lead)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold bg-white hover:bg-rose-100 text-rose-800 border border-rose-300 shadow-2xs cursor-pointer dark:bg-slate-800 dark:border-rose-700 dark:text-rose-200"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Update Notes</span>
                      </button>
                    )}
                  </div>
                  <div className="space-y-1.5 text-xs text-rose-950 dark:text-rose-200">
                    <div className="font-semibold flex items-center gap-1.5 text-rose-800 dark:text-rose-300">
                      <span className="text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-rose-200/70 text-rose-900 border border-rose-300 dark:bg-rose-900 dark:text-rose-200">
                        Primary Reason
                      </span>
                      <span>{lead.trustIssueReason || "Refused advance payment (demands work done first)"}</span>
                    </div>
                    {lead.trustIssueNotes && (
                      <p className="text-[11px] text-rose-900/80 dark:text-rose-300/80 bg-white/70 dark:bg-slate-900/60 p-2 rounded-md border border-rose-200">
                        {lead.trustIssueNotes}
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5 space-y-3 dark:bg-slate-900/60 dark:border-slate-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <StatusSolidIcon status={lead.status} />
                  <div>
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 block">
                      {lead.status === "new" && "New Lead Intake"}
                      {lead.status === "contacted" && "Lead Contacted"}
                      {lead.status === "in_discussion" && "Pitch & Discussion in Progress"}
                      {lead.status === "not_connected" && "Call Not Connected"}
                      {lead.status === "low_budget" && "Low Budget Opportunity"}
                      {lead.status === "trust_issue" && "Trust Issue / Refused Advance"}
                      {lead.status === "lapsed" && "Lapsed Out / Doubtful"}
                      {lead.status === "not_interested" && "Lead Dropped / Not Interested"}
                    </span>
                    <span className="text-[11px] text-slate-500 font-medium">
                      {lead.status === "new" && "Lead registered. Prospect has not been reached out to yet."}
                      {lead.status === "contacted" && "Initial outreach made. Discuss services, menu setup & pricing."}
                      {lead.status === "in_discussion" && "Negotiating service scope and package charges with owner."}
                      {lead.status === "not_connected" && "Call was unanswered or busy. Follow-up callback scheduled."}
                      {lead.status === "low_budget" &&
                        `Customer budget is ${formatINR(lead.customerBudget || 0)} vs service charge ${formatINR(lead.serviceCharge || 0)}. Tagged for offer campaigns.`}
                      {lead.status === "trust_issue" &&
                        "Customer doubtful about agency credibility/scam & refused advance payment. Share GST certificate & client references."}
                      {lead.status === "lapsed" && "Client was interested earlier, but doubtful, confused or not responding."}
                      {lead.status === "not_interested" &&
                        (lead.notInterestedReason
                          ? `Reason: "${lead.notInterestedReason}"`
                          : "Client declined services at this time.")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Pipeline Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                <span className="text-[11px] font-semibold text-slate-400">Quick Actions:</span>

                {lead.status === "new" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLead(lead.id, {
                          status: "contacted",
                          notes: "Outreach initiated with restaurant owner.",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors cursor-pointer shadow-2xs"
                    >
                      <PhoneCall className="h-3 w-3" />
                      <span>Mark Contacted</span>
                    </button>
                    {onOpenConvertModal && (
                      <button
                        type="button"
                        onClick={() => onOpenConvertModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Convert Deal</span>
                      </button>
                    )}
                    {onOpenNotConnectedModal && (
                      <button
                        type="button"
                        onClick={() => onOpenNotConnectedModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-200 transition-colors cursor-pointer dark:bg-purple-950/60 dark:border-purple-800 dark:text-purple-300"
                      >
                        <PhoneOff className="h-3 w-3" />
                        <span>Not Connected</span>
                      </button>
                    )}
                  </>
                )}

                {lead.status === "contacted" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLead(lead.id, {
                          status: "in_discussion",
                          notes: "Services discussed; quotation review started.",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors cursor-pointer shadow-2xs"
                    >
                      <MessagesSquare className="h-3 w-3" />
                      <span>In Discussion</span>
                    </button>
                    {onOpenLowBudgetModal && (
                      <button
                        type="button"
                        onClick={() => onOpenLowBudgetModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors cursor-pointer dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300"
                      >
                        <Tag className="h-3 w-3 text-amber-600" />
                        <span>Low Budget</span>
                      </button>
                    )}
                    {onOpenTrustIssueModal && (
                      <button
                        type="button"
                        onClick={() => onOpenTrustIssueModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300 transition-colors cursor-pointer dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300"
                      >
                        <ShieldAlert className="h-3 w-3 text-rose-600" />
                        <span>Trust Issues</span>
                      </button>
                    )}
                    {onOpenConvertModal && (
                      <button
                        type="button"
                        onClick={() => onOpenConvertModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Convert Deal</span>
                      </button>
                    )}
                    {onOpenNotConnectedModal && (
                      <button
                        type="button"
                        onClick={() => onOpenNotConnectedModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-200 transition-colors cursor-pointer dark:bg-purple-950/60 dark:border-purple-800 dark:text-purple-300"
                      >
                        <PhoneOff className="h-3 w-3" />
                        <span>Not Connected</span>
                      </button>
                    )}
                  </>
                )}

                {lead.status === "in_discussion" && (
                  <>
                    {onOpenConvertModal && (
                      <button
                        type="button"
                        onClick={() => onOpenConvertModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Convert Deal & Set Pricing</span>
                      </button>
                    )}
                    {onOpenLowBudgetModal && (
                      <button
                        type="button"
                        onClick={() => onOpenLowBudgetModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors cursor-pointer dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300"
                      >
                        <Tag className="h-3 w-3 text-amber-600" />
                        <span>Low Budget</span>
                      </button>
                    )}
                    {onOpenTrustIssueModal && (
                      <button
                        type="button"
                        onClick={() => onOpenTrustIssueModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300 transition-colors cursor-pointer dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300"
                      >
                        <ShieldAlert className="h-3 w-3 text-rose-600" />
                        <span>Trust Issues</span>
                      </button>
                    )}
                    {onOpenNotConnectedModal && (
                      <button
                        type="button"
                        onClick={() => onOpenNotConnectedModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-200 transition-colors cursor-pointer dark:bg-purple-950/60 dark:border-purple-800 dark:text-purple-300"
                      >
                        <PhoneOff className="h-3 w-3" />
                        <span>Not Connected</span>
                      </button>
                    )}
                  </>
                )}

                {lead.status === "low_budget" && (
                  <>
                    {onOpenLowBudgetModal && (
                      <button
                        type="button"
                        onClick={() => onOpenLowBudgetModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 transition-colors cursor-pointer dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300"
                      >
                        <Tag className="h-3 w-3 text-amber-600" />
                        <span>Update Budget</span>
                      </button>
                    )}
                    {onOpenConvertModal && (
                      <button
                        type="button"
                        onClick={() => onOpenConvertModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Close Discount Offer</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLead(lead.id, {
                          status: "contacted",
                          notes: "Called customer regarding promotional offer.",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                    >
                      <PhoneCall className="h-3 w-3" />
                      <span>Re-call Prospect</span>
                    </button>
                  </>
                )}

                {lead.status === "trust_issue" && (
                  <>
                    {onOpenTrustIssueModal && (
                      <button
                        type="button"
                        onClick={() => onOpenTrustIssueModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-rose-50 hover:bg-rose-100 text-rose-900 border border-rose-300 transition-colors cursor-pointer dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-300"
                      >
                        <ShieldAlert className="h-3 w-3 text-rose-600" />
                        <span>Update Trust Objections</span>
                      </button>
                    )}
                    {onOpenConvertModal && (
                      <button
                        type="button"
                        onClick={() => onOpenConvertModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer shadow-2xs"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Close Milestone / Post-Work Deal</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLead(lead.id, {
                          status: "contacted",
                          notes: "Re-engaged customer with credibility proof / GST verification.",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                    >
                      <PhoneCall className="h-3 w-3" />
                      <span>Re-call Prospect</span>
                    </button>
                  </>
                )}

                {lead.status === "not_connected" && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLead(lead.id, {
                          status: "contacted",
                          notes: "Connected on follow-up call with restaurant owner.",
                        })
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors cursor-pointer shadow-2xs"
                    >
                      <PhoneCall className="h-3 w-3" />
                      <span>Call Connected</span>
                    </button>
                    {onOpenNotConnectedModal && (
                      <button
                        type="button"
                        onClick={() => onOpenNotConnectedModal(lead)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-100 hover:bg-purple-200 text-purple-800 border border-purple-200 transition-colors cursor-pointer dark:bg-purple-950/60 dark:border-purple-800 dark:text-purple-300"
                      >
                        <Clock className="h-3 w-3" />
                        <span>Reschedule Callback</span>
                      </button>
                    )}
                  </>
                )}

                {lead.status === "not_interested" && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateLead(lead.id, {
                        status: "contacted",
                        notes: "Reopened lead for outreach.",
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition-colors cursor-pointer dark:bg-indigo-950/60 dark:border-indigo-800 dark:text-indigo-300"
                  >
                    <PhoneCall className="h-3 w-3" />
                    <span>Re-engage Lead</span>
                  </button>
                )}
              </div>

              {/* Scheduled Callback indicator for non-converted leads */}
              {lead.paymentDueDate && (
                <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 text-xs dark:border-slate-800">
                  <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
                    <Clock className="h-3.5 w-3.5 text-indigo-600" />
                    <span className="font-medium">Scheduled Follow-up Callback:</span>
                  </div>
                  <span
                    className={`font-semibold ${
                      dueDateInfo.isUrgent
                        ? "text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 dark:bg-rose-950/60 dark:border-rose-800"
                        : "text-slate-800 dark:text-slate-200"
                    }`}
                  >
                    {formatDateTime(lead.paymentDueDate)} ({dueDateInfo.text})
                  </span>
                </div>
              )}
            </div>
            </div>
          )}

          {/* Enrolled Food-Tech Services */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-indigo-600" />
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

          {/* Log Talk / Next Step Form */}
          <form
            onSubmit={handleAddStepTalk}
            className="rounded-xl border border-indigo-200/90 bg-indigo-50/40 p-4 space-y-3 dark:bg-indigo-950/20 dark:border-indigo-800"
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 dark:text-indigo-200">
              <MessageSquarePlus className="h-4 w-4 text-indigo-600" />
              <span>Log Client Talk / Add Step Update</span>
            </div>

            <textarea
              placeholder="What talk was done with the restaurant owner on this step? (e.g. Talked with owner on WhatsApp, explained Swiggy onboarding docs, agreed for ₹15,000 deal...)"
              value={talkNote}
              onChange={(e) => setTalkNote(e.target.value)}
              className="w-full min-h-[75px] rounded-lg border border-indigo-200 bg-white p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-100"
              required
            />

            {/* Optional Callback / Follow-up Schedule */}
            <div className="space-y-1 pt-1 border-t border-indigo-100 dark:border-indigo-900/50">
              <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                <Clock className="h-3 w-3 text-indigo-600" />
                Next Follow-up / Callback (Optional)
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <DatePicker
                  value={followUpDate}
                  onChange={setFollowUpDate}
                  placeholder="Set callback date"
                />
                <TimePicker
                  value={followUpTime}
                  onChange={setFollowUpTime}
                />
              </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const now = new Date();
                      const dStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
                        now.getDate()
                      ).padStart(2, "0")}`;
                      setFollowUpDate(dStr);
                      setFollowUpTime("17:00");
                    }}
                    className="text-[10px] px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium cursor-pointer"
                  >
                    Today 5 PM
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const tom = new Date();
                      tom.setDate(tom.getDate() + 1);
                      const dStr = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, "0")}-${String(
                        tom.getDate()
                      ).padStart(2, "0")}`;
                      setFollowUpDate(dStr);
                      setFollowUpTime("11:00");
                    }}
                    className="text-[10px] px-2 py-1 rounded bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 font-medium cursor-pointer"
                  >
                    Tom 11 AM
                  </button>
                </div>
              </div>

            <div className="flex items-center justify-between gap-3">
              <div className="w-[180px]">
                <Select
                  value={nextStepStatus}
                  onValueChange={(val) => setNextStepStatus(val as LeadStatus)}
                >
                  <SelectTrigger className="h-8 text-xs bg-white dark:bg-slate-900">
                    <SelectValue placeholder="Advance status to..." />
                  </SelectTrigger>
                  <SelectContent className="w-[180px] p-1.5">
                    {Object.values(STATUS_CONFIG).map((s) => (
                      <SelectItem key={s.value} value={s.value} className="py-1.5 px-2.5">
                        <div className="flex items-center gap-2">
                          <StatusSolidIcon status={s.value} />
                          <span>{s.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting || !talkNote.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer shadow-sm shadow-indigo-600/25 h-8 gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{isSubmitting ? "Logging..." : "Log Step Update"}</span>
              </Button>
            </div>
          </form>

          {/* Conversation & Step-by-Step History Timeline */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="flex h-5 w-5 rounded-full bg-indigo-100 text-indigo-700 text-[11px] font-bold items-center justify-center dark:bg-indigo-950 dark:text-indigo-300">
                  {rawHistory.length}
                </span>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Step-by-Step Lead Journey & Talk Done
                </span>
              </div>

              {/* Order Toggle */}
              <button
                type="button"
                onClick={() => setIsLatestFirst((v) => !v)}
                className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer bg-indigo-50/60 hover:bg-indigo-100 px-2 py-0.5 rounded transition-colors dark:bg-indigo-950/40 dark:text-indigo-300"
              >
                <ArrowDownUp className="h-3 w-3" />
                <span>{isLatestFirst ? "Showing Latest First" : "Showing Step 1 → End"}</span>
              </button>
            </div>

            {displayHistory.length === 0 ? (
              <div className="text-center py-6 text-xs text-muted-foreground">
                No conversation notes recorded yet.
              </div>
            ) : (
              <div className="relative pl-7 space-y-4 before:absolute before:left-3 before:top-3 before:bottom-3 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                {displayHistory.map(({ item, stepNumber }) => {
                  const step = getStepInfo(item, stepNumber);
                  const isDealEvent =
                    item.action === "converted" ||
                    item.action === "re_converted" ||
                    item.action === "payment_received";

                  const fromLabel = item.fromStatus ? STATUS_CONFIG[item.fromStatus]?.label || item.fromStatus : null;
                  const toLabel = item.toStatus ? STATUS_CONFIG[item.toStatus]?.label || item.toStatus : null;

                  return (
                    <div key={item.id || stepNumber} className="relative group">
                      {/* Numbered step circle */}
                      <div
                        className={`absolute -left-7 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold shadow-2xs ${step.dotClass}`}
                      >
                        {stepNumber}
                      </div>

                      <div className="rounded-xl border border-slate-200/90 p-3.5 bg-white hover:border-indigo-300 transition-colors shadow-2xs dark:bg-slate-900 dark:border-slate-800">
                        {/* Step title bar */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                              {step.stepBadge}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-bold border ${step.tagClass}`}
                            >
                              {step.tag}
                            </span>
                            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                              {step.title}
                            </span>
                          </div>

                          <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 font-medium">
                            <Clock className="h-3 w-3" />
                            {formatDateTime(item.timestamp)}
                          </span>
                        </div>

                        {/* Status jump breadcrumb if changed */}
                        {fromLabel && toLabel && fromLabel !== toLabel && (
                          <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/40 px-2.5 py-1 rounded-md font-medium">
                            <span className="text-slate-400">Pipeline Shift:</span>
                            <span className="font-semibold">{fromLabel}</span>
                            <span>→</span>
                            <strong className="text-slate-900 dark:text-slate-100 font-bold">{toLabel}</strong>
                          </div>
                        )}

                        {/* What talk was done on this step */}
                        <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100 text-xs text-slate-800 dark:bg-slate-800/50 dark:border-slate-700 dark:text-slate-200 space-y-1">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-indigo-700 dark:text-indigo-400">
                            <MessageSquare className="h-3 w-3" />
                            <span>Talk Done / Step Notes:</span>
                          </div>
                          <p className="leading-relaxed pl-4 font-normal text-slate-700 dark:text-slate-300">
                            {item.notes || step.description}
                          </p>
                        </div>

                        {/* Financial Snapshot pill ONLY when a deal or payment occurred */}
                        {isDealEvent && item.dealAmount !== undefined && item.dealAmount > 0 && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-medium bg-emerald-50/60 dark:bg-emerald-950/30 p-2 rounded-lg border border-emerald-200/60 dark:border-emerald-800">
                            <div className="flex items-center gap-1">
                              <span className="text-emerald-800 dark:text-emerald-300 font-semibold">Deal Value:</span>
                              <strong className="text-slate-900 dark:text-slate-100 font-bold">{formatINR(item.dealAmount)}</strong>
                            </div>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <span className="text-emerald-800 dark:text-emerald-300 font-semibold">Received:</span>
                              <strong className="text-emerald-700 dark:text-emerald-300 font-bold">{formatINR(item.receivedAmount)}</strong>
                            </div>
                            <span>•</span>
                            <div className="flex items-center gap-1">
                              <span className="text-rose-700 dark:text-rose-300 font-semibold">Pending Due:</span>
                              <strong className="text-rose-700 dark:text-rose-300 font-bold">{formatINR(item.pendingAmount)}</strong>
                            </div>
                          </div>
                        )}

                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400 pt-1">
                          <span>Updated by: <strong className="text-slate-600 dark:text-slate-400 font-semibold">{item.changedBy || "Staff"}</strong></span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
