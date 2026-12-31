"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Lead, LeadHistoryItem } from "@/components/pages/leads/leads.types";
import { formatINR } from "@/helpers/currency.helper";
import { formatDateTime } from "@/helpers/date.helper";
import { STATUS_CONFIG } from "@/constants/lead.constants";
import { StatusSolidIcon } from "./lead-table-cell-renderers";
import {
  ArrowDownUp,
  Clock,
  History,
  MessageSquare,
} from "lucide-react";

interface LeadHistoryModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
}

function getStepInfo(item: LeadHistoryItem, stepNumber: number) {
  const fromLabel = item.fromStatus ? STATUS_CONFIG[item.fromStatus]?.label || item.fromStatus : null;
  const toLabel = item.toStatus ? STATUS_CONFIG[item.toStatus]?.label || item.toStatus : null;

  switch (item.action) {
    case "created":
      return {
        stepBadge: `Step ${stepNumber}`,
        title: "Lead Created in System",
        tag: "Intake",
        tagClass: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
        description: item.notes || "Lead intake form received and registered in pipeline.",
        dotClass: "border-sky-500 bg-sky-50 ring-2 ring-sky-500/20",
      };
    case "converted":
      return {
        stepBadge: `Step ${stepNumber}`,
        title: `Deal Converted (${formatINR(item.dealAmount)})`,
        tag: "🎉 Converted",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || `Deal closed for ${formatINR(item.dealAmount)}. Payment terms agreed.`,
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "re_converted":
      return {
        stepBadge: `Step ${stepNumber}`,
        title: `Additional Deal Converted (${formatINR(item.dealAmount)})`,
        tag: "🚀 Top-up Deal",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || "Client purchased additional food-tech services or renewed contract.",
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "not_interested":
      return {
        stepBadge: `Step ${stepNumber}`,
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
        title: "Call Not Connected • Follow-up Scheduled",
        tag: "Not Connected",
        tagClass: "bg-purple-50 text-purple-800 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800",
        description: item.notes || "Call unanswered or busy. Follow-up callback scheduled.",
        dotClass: "border-purple-500 bg-purple-50 ring-2 ring-purple-500/20",
      };
    case "payment_received":
      return {
        stepBadge: `Step ${stepNumber}`,
        title: `Payment Received: ${formatINR(item.receivedAmount)}`,
        tag: "Payment Rec.",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || `Received ${formatINR(item.receivedAmount)} payment towards outstanding balance.`,
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "work_done":
      return {
        stepBadge: `Step ${stepNumber}`,
        title: item.notes?.includes("In Progress") ? "Work Marked as In Progress" : "Work Completed (Marked Done)",
        tag: item.notes?.includes("In Progress") ? "In Progress" : "✓ Work Done",
        tagClass: "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
        description: item.notes || "Service delivery marked as completed.",
        dotClass: "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-500/20",
      };
    case "assigned":
      return {
        stepBadge: `Step ${stepNumber}`,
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
        title: toLabel ? `Status moved to "${toLabel}"` : "Pipeline Progress",
        tag: toLabel || "Progress",
        tagClass: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
        description: item.notes || (fromLabel && toLabel ? `Transitioned from ${fromLabel} to ${toLabel}.` : "Pipeline status updated."),
        dotClass: "border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/20",
      };
  }
}

export function LeadHistoryModal({ lead, isOpen, onClose }: LeadHistoryModalProps) {
  const [isLatestFirst, setIsLatestFirst] = useState(false);

  if (!lead) return null;

  const rawHistory = lead.history || [];
  const numberedHistory = rawHistory.map((item, idx) => ({
    item,
    stepNumber: idx + 1,
  }));

  const displayHistory = isLatestFirst
    ? [...numberedHistory].reverse()
    : numberedHistory;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-indigo-600">
            <History className="h-5 w-5" />
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">
              Lead Step-by-Step Transaction History
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Complete journey for{" "}
            <span className="font-semibold text-slate-800 dark:text-zinc-200">
              {lead.restaurantName || lead.company}
            </span>{" "}
            ({lead.name})
          </DialogDescription>
        </DialogHeader>

        {/* Current Overview Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-slate-200/80 bg-slate-50 dark:bg-zinc-900 dark:border-zinc-800 text-xs">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground font-medium">Current Status:</span>
            <div className="flex items-center gap-1.5 font-bold">
              <StatusSolidIcon status={lead.status} />
              <span>{STATUS_CONFIG[lead.status]?.label || lead.status}</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div>
              <span className="text-muted-foreground">Deal: </span>
              <span className="font-bold text-slate-900 dark:text-zinc-100">
                {formatINR(lead.dealAmount)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Rec: </span>
              <span className="font-bold text-emerald-600">
                {formatINR(lead.receivedAmount)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground">Pending: </span>
              <span className="font-bold text-rose-600">
                {formatINR(lead.pendingAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* Order toggle header */}
        <div className="flex items-center justify-between pt-2 pb-1 border-b border-slate-100 dark:border-zinc-800">
          <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
            Chronological Lead Story ({rawHistory.length} steps)
          </span>
          <button
            type="button"
            onClick={() => setIsLatestFirst((v) => !v)}
            className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer bg-indigo-50/60 hover:bg-indigo-100 px-2 py-0.5 rounded transition-colors dark:bg-indigo-950/40 dark:text-indigo-300"
          >
            <ArrowDownUp className="h-3 w-3" />
            <span>{isLatestFirst ? "Showing Latest First" : "Showing Step 1 → End"}</span>
          </button>
        </div>

        {/* Timeline Log */}
        <div className="space-y-4 py-2">
          {displayHistory.length === 0 ? (
            <div className="text-center py-8 text-xs text-muted-foreground">
              No previous transactions recorded.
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
                    {/* Step number badge */}
                    <div
                      className={`absolute -left-7 top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold shadow-2xs ${step.dotClass}`}
                    >
                      {stepNumber}
                    </div>

                    <div className="rounded-xl border border-slate-200/90 p-3.5 bg-white hover:border-indigo-300 transition-colors shadow-2xs dark:bg-zinc-900 dark:border-zinc-800">
                      {/* Step header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100 dark:border-zinc-800">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                            {step.stepBadge}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded text-[11px] font-bold border ${step.tagClass}`}
                          >
                            {step.tag}
                          </span>
                          <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                            {step.title}
                          </span>
                        </div>

                        <span className="text-[11px] text-slate-400 dark:text-slate-500 flex items-center gap-1 font-medium">
                          <Clock className="h-3 w-3" />
                          {formatDateTime(item.timestamp)}
                        </span>
                      </div>

                      {/* Status jump breadcrumb */}
                      {fromLabel && toLabel && fromLabel !== toLabel && (
                        <div className="mb-2 flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 bg-slate-50 dark:bg-zinc-800/40 px-2.5 py-1 rounded-md font-medium">
                          <span className="text-slate-400">Pipeline Shift:</span>
                          <span className="font-semibold">{fromLabel}</span>
                          <span>→</span>
                          <strong className="text-slate-900 dark:text-zinc-100 font-bold">{toLabel}</strong>
                        </div>
                      )}

                      {/* Selected Reason */}
                      {item.reason && (
                        <div className="mb-2 flex items-center gap-2 rounded-md bg-rose-50/70 dark:bg-rose-950/30 px-2.5 py-1.5 border border-rose-200/70 dark:border-rose-800/60 text-xs">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300 shrink-0">
                            Reason:
                          </span>
                          <span className="font-semibold text-rose-900 dark:text-rose-200">
                            {item.reason}
                          </span>
                        </div>
                      )}

                      {/* What talk was done on this step */}
                      <div className="rounded-lg bg-slate-50 p-2.5 border border-slate-100 text-xs text-slate-800 dark:bg-zinc-800/50 dark:border-zinc-700 dark:text-zinc-200 space-y-1">
                        <div className="flex items-center gap-1 text-[11px] font-bold text-primary">
                          <MessageSquare className="h-3 w-3" />
                          <span>Remark / Step Notes:</span>
                        </div>
                        <p className="leading-relaxed pl-4 font-normal text-slate-700 dark:text-zinc-300">
                          {item.notes || step.description}
                        </p>
                      </div>

                      {item.paymentDueDate && (
                        <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-50/80 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60 text-[11px] font-medium">
                          <Clock className="h-3 w-3 shrink-0" />
                          <span>Follow-up: {formatDateTime(item.paymentDueDate)}</span>
                        </div>
                      )}

                      {/* Financial snapshot */}
                      {isDealEvent && item.dealAmount !== undefined && item.dealAmount > 0 && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs font-medium bg-emerald-50/60 dark:bg-emerald-950/30 p-2 rounded-lg border border-emerald-200/60 dark:border-emerald-800">
                          <div className="flex items-center gap-1">
                            <span className="text-emerald-800 dark:text-emerald-300 font-semibold">Deal Value:</span>
                            <strong className="text-slate-900 dark:text-zinc-100 font-bold">{formatINR(item.dealAmount)}</strong>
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
                        <span>Updated by: <strong className="text-slate-600 dark:text-zinc-400 font-semibold">{item.changedBy || "Staff"}</strong></span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
