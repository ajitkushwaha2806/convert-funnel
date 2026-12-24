"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Lead } from "@/types/lead";
import { NOT_INTERESTED_REASONS } from "../constants/lead-table.constants";
import { MessageSquare } from "lucide-react";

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
    <div className="flex flex-col justify-between h-full sm:h-auto">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 pt-7 sm:pt-6 space-y-4">
        <DialogTitle className="sr-only">Mark as Not Interested</DialogTitle>

        {/* Primary Reason Radio Buttons */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Primary Reason
          </label>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Primary Reason">
            {NOT_INTERESTED_REASONS.map((r, idx) => {
              const isSelected = reason === r;
              const isLastOdd =
                idx === NOT_INTERESTED_REASONS.length - 1 &&
                NOT_INTERESTED_REASONS.length % 2 === 1;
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
                  className={`flex items-center justify-between gap-2 text-left text-xs px-3 py-2.5 rounded-md border font-medium transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                    isLastOdd ? "col-span-2" : ""
                  } ${
                    isSelected
                      ? "bg-primary/10 border-primary/50 text-primary font-semibold shadow-2xs"
                      : "bg-white dark:bg-zinc-900 border-slate-200/90 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <span className="leading-snug">{r}</span>
                  <span
                    className={`h-3.5 w-3.5 rounded-full border shrink-0 flex items-center justify-center transition-colors ${
                      isSelected
                        ? "border-primary bg-primary"
                        : "border-slate-300 dark:border-zinc-600"
                    }`}
                  >
                    {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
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
              className={`w-full rounded-md border bg-white dark:bg-zinc-900 pl-9 pr-3 py-2.5 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 resize-none ${
                error
                  ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                  : "border-slate-200 dark:border-zinc-700 focus:ring-primary/20 focus:border-primary"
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

      <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-6 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0 sm:rounded-b-md">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-10 text-xs font-semibold cursor-pointer rounded-md"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          className="h-10 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer rounded-md"
        >
          Save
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
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 gap-0 flex flex-col justify-between bg-white dark:bg-zinc-900 inset-0 translate-x-0 translate-y-0 h-dvh w-full max-w-none rounded-none border-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-[460px] sm:rounded-md sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-xl">
        <NotInterestedForm
          key={`${lead.id}-${isOpen}`}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
