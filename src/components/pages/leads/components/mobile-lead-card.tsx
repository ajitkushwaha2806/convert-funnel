"use client";

import { useEffect, useState } from "react";
import { Lead, LeadStatus } from "@/components/pages/leads/leads.types";
import { SERVICES_CONFIG, formatINR } from "../constants/lead-table.constants";
import { formatDateTime } from "@/helpers/date.helper";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AssignableMember,
  LeadActionsCell,
  LeadAssignCell,
  LeadStatusCell,
  getLatestRemark,
} from "./lead-table-cell-renderers";
import {
  Check,
  ChevronRight,
  IndianRupee,
  MessageCircle,
  PhoneCall,
} from "lucide-react";

interface MobileLeadCardProps {
  lead: Lead;
  isExpanded: boolean;
  onToggleExpand: () => void;
  isAdmin: boolean;
  canAssign?: boolean;
  canEdit?: boolean;
  assignableMembers: AssignableMember[];
  onDialLead: (lead: Lead) => void;
  onUpdateLead: (id: string, updates: Partial<Lead>) => Promise<Lead | null | void>;
  onStatusChangeRequest: (status: LeadStatus, lead: Lead) => void;
  onAssignLead: (lead: Lead, member: AssignableMember) => void;
  onLeadAction: (action: string, lead: Lead) => void;
  onOpenDetail: (lead: Lead) => void;
}

const QUICK_REMARK_PRESETS = [
  "Call back tomorrow",
  "No answer",
  "Interested",
];

function getWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}`;
}

export function MobileLeadCard({
  lead,
  isAdmin,
  canAssign = isAdmin,
  canEdit = true,
  assignableMembers,
  onDialLead,
  onUpdateLead,
  onStatusChangeRequest,
  onAssignLead,
  onLeadAction,
  onOpenDetail,
}: MobileLeadCardProps) {
  const latestRemark = getLatestRemark(lead);
  const [isRemarkSheetOpen, setIsRemarkSheetOpen] = useState(false);
  const [remarkDraft, setRemarkDraft] = useState("");
  const [isSavingRemark, setIsSavingRemark] = useState(false);

  useEffect(() => {
    if (isRemarkSheetOpen) {
      setRemarkDraft("");
    }
  }, [isRemarkSheetOpen]);

  const showOwnerSub =
    Boolean(lead.name) &&
    lead.name.trim().toLowerCase() !== lead.restaurantName.trim().toLowerCase();

  const sourceLabel =
    lead.adSource?.trim() ||
    ((lead.sourceCode || lead.source || "whatsapp").replace(/_/g, " "));

  const serviceNames = (lead.services || [])
    .map((s) => SERVICES_CONFIG[s]?.short || SERVICES_CONFIG[s]?.label || s)
    .filter(Boolean);

  const metaParts: string[] = [];
  if (serviceNames.length > 0) {
    metaParts.push(
      serviceNames.length > 2
        ? `${serviceNames.slice(0, 2).join(", ")} +${serviceNames.length - 2}`
        : serviceNames.join(", ")
    );
  }
  if (isAdmin && sourceLabel) {
    metaParts.push(sourceLabel);
  }
  const metaLine = metaParts.join(" · ");

  // Remarks list for sheet (Admin sees history remarks, Member sees only current remark)
  const historyRemarks = isAdmin
    ? (lead.history || [])
        .filter((h) => h.notes && h.notes.trim() && h.action !== "created" && h.action !== "assigned")
        .slice()
        .reverse()
    : [];

  const handleSaveRemark = async () => {
    const trimmed = remarkDraft.trim();
    if (!trimmed || isSavingRemark) return;
    setIsSavingRemark(true);
    try {
      await onUpdateLead(lead.id, { notes: trimmed });
      setRemarkDraft("");
      setIsRemarkSheetOpen(false);
    } finally {
      setIsSavingRemark(false);
    }
  };

  return (
    <>
      <div className="bg-white dark:bg-zinc-950 px-4 py-3.5 space-y-3">
        {/* Top Row: Title + Meta + Details > */}
        <div className="flex items-start justify-between gap-2.5">
          <div
            onClick={() => onOpenDetail(lead)}
            className="min-w-0 flex-1 cursor-pointer"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-[15px] font-bold text-slate-900 dark:text-zinc-100 truncate leading-snug">
                {lead.restaurantName}
              </span>
              {lead.pendingAmount > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-sm bg-amber-50 text-amber-800 border border-amber-200/80 text-[10.5px] font-bold tabular-nums shrink-0">
                  <IndianRupee className="h-2.5 w-2.5" />
                  {formatINR(lead.pendingAmount).replace(/^₹/, "")} due
                </span>
              )}
            </div>
            {(showOwnerSub || metaLine) && (
              <p className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                {showOwnerSub ? lead.name : ""}
                {showOwnerSub && metaLine ? " · " : ""}
                {metaLine}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
            {!latestRemark && (
              <button
                type="button"
                onClick={() => setIsRemarkSheetOpen(true)}
                className="text-xs font-semibold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
              >
                + Remark
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenDetail(lead)}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-primary hover:underline cursor-pointer"
            >
              <span>Details</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Action Buttons: [ WhatsApp ] [ Call now ] */}
        {lead.phone && (
          <div className="grid grid-cols-2 gap-2.5">
            <a
              href={getWhatsAppUrl(lead.phone)}
              target="_blank"
              rel="noopener noreferrer"
              className="h-10 rounded-md border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-zinc-900 hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 text-[#0F6E43] dark:text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => onDialLead(lead)}
              className="h-10 rounded-md bg-[#0F6E43] hover:bg-[#0c5936] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Call now</span>
            </button>
          </div>
        )}

        {/* Warm Amber Latest Remark Box (Only shown when a remark exists) */}
        {latestRemark && (
          <button
            type="button"
            onClick={() => setIsRemarkSheetOpen(true)}
            className="w-full text-left rounded-md border border-amber-200/90 dark:border-amber-900/60 bg-amber-50/75 dark:bg-amber-950/25 px-3.5 py-2.5 space-y-1 cursor-pointer hover:bg-amber-50 transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300">
                Latest remark
              </span>
              <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300">
                Edit
              </span>
            </div>
            <p className="text-xs leading-relaxed line-clamp-2 text-slate-800 dark:text-zinc-200">
              {latestRemark}
            </p>
          </button>
        )}

        {/* Bottom Controls: Status + Actions, then Assignee cleanly below */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <LeadStatusCell
                lead={lead}
                isAdmin={isAdmin}
                canEdit={canEdit}
                onChangeStatus={onStatusChangeRequest}
                onLogTalk={async (id, updates) => {
                  await onUpdateLead(id, updates);
                }}
              />
            </div>

            {isAdmin && (
              <div className="rounded-sm border border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-900 shrink-0">
                <LeadActionsCell lead={lead} onAction={onLeadAction} />
              </div>
            )}
          </div>

          {canAssign && (
            <div className="w-full min-w-0">
              <LeadAssignCell
                lead={lead}
                members={assignableMembers}
                onAssign={onAssignLead}
              />
            </div>
          )}
        </div>
      </div>

      {/* Remarks Bottom Sheet */}
      <Sheet open={isRemarkSheetOpen} onOpenChange={setIsRemarkSheetOpen}>
        <SheetContent
          side="bottom"
          onOpenAutoFocus={(e) => e.preventDefault()}
          className="p-0 rounded-t-2xl h-[78dvh] max-h-[640px] flex flex-col bg-white dark:bg-zinc-900 border-t border-slate-200 dark:border-zinc-800"
        >
          <SheetHeader className="px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 text-left shrink-0">
            <SheetTitle className="text-base font-bold text-slate-900 dark:text-zinc-100 leading-tight">
              Remarks
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500 dark:text-zinc-400">
              {lead.restaurantName || lead.phone}
            </SheetDescription>
          </SheetHeader>

          {/* Remarks Feed / Empty State */}
          <div className="flex-1 overflow-y-auto px-4 py-4">
            {historyRemarks.length > 0 ? (
              <div className="space-y-2.5">
                {historyRemarks.map((h, idx) => (
                  <div
                    key={h.id || idx}
                    className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/50 p-3 space-y-1"
                  >
                    <p className="text-xs text-slate-800 dark:text-zinc-200 leading-relaxed">
                      {h.notes}
                    </p>
                    <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                      <span className="font-medium">{h.changedBy || "Staff"}</span>
                      <span>{formatDateTime(h.timestamp)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : latestRemark ? (
              <div className="rounded-md border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/60 dark:bg-amber-950/25 p-3">
                <p className="text-xs text-slate-800 dark:text-zinc-200 leading-relaxed">
                  {latestRemark}
                </p>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  No remarks yet
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                  Note what was said on the call.
                </p>
              </div>
            )}
          </div>

          {/* Bottom Composer */}
          <div className="px-4 py-4 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 space-y-3.5 shrink-0">
            <div className="flex flex-wrap gap-2">
              {QUICK_REMARK_PRESETS.map((preset) => {
                const isSelected = remarkDraft === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setRemarkDraft(isSelected ? "" : preset)}
                    className={`px-3.5 py-2 rounded-md border text-xs font-medium transition-all cursor-pointer focus:outline-none ${
                      isSelected
                        ? "border-primary bg-primary/10 text-primary font-semibold"
                        : "border-slate-200/90 dark:border-zinc-700 bg-slate-50/80 dark:bg-zinc-950/60 text-slate-700 dark:text-zinc-300 hover:bg-slate-100/80"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={3}
              value={remarkDraft}
              onChange={(e) => setRemarkDraft(e.target.value)}
              placeholder="Add a remark..."
              className="w-full rounded-md border border-slate-200/90 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-950/60 p-3 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-zinc-900 focus:border-primary focus:ring-2 focus:ring-primary/15 resize-none leading-relaxed"
            />

            <button
              type="button"
              disabled={!remarkDraft.trim() || isSavingRemark}
              onClick={handleSaveRemark}
              className="w-full h-12 py-3 rounded-md bg-primary hover:bg-primary/90 disabled:opacity-45 text-primary-foreground text-xs font-bold shadow-2xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Check className="h-4 w-4" />
              <span>{isSavingRemark ? "Saving..." : "Save remark"}</span>
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
