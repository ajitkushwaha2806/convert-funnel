"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Lead } from "@/components/pages/leads/leads.types";
import { NOT_INTERESTED_REASONS } from "../constants/lead-table.constants";
import { Check, MessageSquare, X, XCircle } from "lucide-react";

interface NotInterestedModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}

function NotInterestedForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}) {
  const [reason, setReason] = useState<string>(
    lead.notInterestedReason || NOT_INTERESTED_REASONS[0]
  );
  const [notes, setNotes] = useState<string>(lead.notInterestedNotes || "");
  const [error, setError] = useState<string>("");

  const isOther = reason === "Other";

  const handleSave = () => {
    if (isOther && !notes.trim()) {
      setError("Please enter a detailed answer when selecting Other.");
      return;
    }
    onConfirm({
      status: "not_interested",
      notInterestedReason: reason,
      notInterestedNotes: notes.trim(),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
    onClose();
  };

  return (
    <div className="flex flex-col max-h-[88vh]">
      <SheetHeader className="px-4 pt-2.5 pb-3.5 border-b border-slate-100 dark:border-zinc-800 bg-rose-50/50 dark:bg-rose-950/20 text-left space-y-2.5 shrink-0">
        <div className="flex justify-center sm:hidden">
          <span className="h-1 w-10 rounded-full bg-slate-300 dark:bg-zinc-700" />
        </div>
        <div className="flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-rose-100 text-rose-600 border border-rose-200/80">
              <XCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Mark Not Interested
              </SheetTitle>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {lead.restaurantName || lead.name || lead.phone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer focus:outline-none"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </SheetHeader>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Primary Reason Radio Buttons */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Primary Reason
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5" role="radiogroup" aria-label="Primary Reason">
            {NOT_INTERESTED_REASONS.map((r) => {
              const isSelected = reason === r;
              return (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => {
                    setReason(r);
                    setError("");
                  }}
                  className={`flex items-center justify-between gap-2 text-left text-xs px-3 py-2.5 rounded-sm border font-semibold transition-all cursor-pointer focus:outline-none ${
                    isSelected
                      ? "bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 text-rose-700 dark:text-rose-300 shadow-2xs"
                      : "bg-white dark:bg-zinc-900 border-slate-200/90 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <span className="leading-snug">{r}</span>
                  <span
                    className={`h-4 w-4 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
                      isSelected
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-slate-300 dark:border-zinc-600"
                    }`}
                  >
                    {isSelected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Detailed Answer */}
        <div className="space-y-1.5">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Detailed Answer
            {isOther && <span className="text-rose-500 ml-0.5">*</span>}
          </label>
          <div className="relative">
            <MessageSquare className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (error) setError("");
              }}
              placeholder={
                isOther
                  ? "Please describe the reason (required)..."
                  : "Write detailed answer or client feedback..."
              }
              className={`w-full rounded-sm border bg-white dark:bg-zinc-950 pl-9 pr-3 py-2.5 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none resize-none ${
                error
                  ? "border-rose-400 focus:border-rose-500"
                  : "border-slate-200 dark:border-zinc-700 focus:border-primary"
              }`}
            />
          </div>
          {error && (
            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="border-t border-slate-100 dark:border-zinc-800 p-4 pb-6 sm:pb-4 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-2.5 shrink-0">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-11 gap-1.5 text-xs font-semibold cursor-pointer rounded-sm"
        >
          <X className="h-3.5 w-3.5" />
          <span>Cancel</span>
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          className="h-11 gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer rounded-sm shadow-xs"
        >
          <XCircle className="h-3.5 w-3.5" />
          <span>Mark Not Interested</span>
        </Button>
      </div>
    </div>
  );
}

export function NotInterestedModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: NotInterestedModalProps) {
  if (!lead) return null;

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="bottom"
        hideCloseButton
        className="p-0 gap-0 rounded-t-xl sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:w-full sm:max-w-[460px] sm:rounded-sm bg-white dark:bg-zinc-900 border-t sm:border border-slate-200/90 dark:border-zinc-800 shadow-2xl overflow-hidden"
      >
        <NotInterestedForm
          key={`${lead.id}-${isOpen}`}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </SheetContent>
    </Sheet>
  );
}
