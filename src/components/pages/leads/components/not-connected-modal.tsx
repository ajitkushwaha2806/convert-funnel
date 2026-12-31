"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Lead } from "@/components/pages/leads/leads.types";
import { MessageSquare } from "lucide-react";

interface NotConnectedModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}

const QUICK_REASONS = [
  "Ringing / No Answer",
  "Line Busy / On another call",
  "Asked to call back later",
  "Switched Off / Unreachable",
  "Call Disconnected",
  "Wrong / Invalid Number",
];

function NotConnectedForm({
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}) {
  const [selectedReason, setSelectedReason] = useState<string>("Ringing / No Answer");
  const [note, setNote] = useState<string>("");

  const handleSave = () => {
    const fullNote = note.trim()
      ? `${selectedReason}: ${note.trim()}`
      : selectedReason;

    onConfirm({
      status: "not_connected",
      notes: fullNote,
    });
    onClose();
  };

  return (
    <div className="flex flex-col justify-between h-full sm:h-auto">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 pt-7 sm:pt-6 space-y-5">
        <DialogTitle className="sr-only">Call Not Connected</DialogTitle>

        {/* Quick Reason Selector */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Call Outcome / Reason
          </label>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_REASONS.map((r, idx) => {
              const isSelected = selectedReason === r;
              const isLastOdd = idx === QUICK_REASONS.length - 1 && QUICK_REASONS.length % 2 === 1;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedReason(r)}
                  className={`flex items-center justify-between gap-2 text-left text-xs px-3 py-2.5 rounded-md border font-medium transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 ${
                    isLastOdd ? "col-span-2" : ""
                  } ${
                    isSelected
                      ? "bg-primary/10 text-primary border-primary/40 font-semibold shadow-2xs"
                      : "bg-white text-slate-700 border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-800"
                  }`}
                >
                  <span className="truncate">{r}</span>
                  <span
                    className={`size-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                      isSelected
                        ? "border-primary bg-primary"
                        : "border-slate-300 dark:border-zinc-600"
                    }`}
                  >
                    {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Notes */}
        <FloatingField
          label="Note (Optional)"
          placeholder="e.g. In meeting, try again later"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          icon={MessageSquare}
        />
      </div>

      <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-6 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0 sm:rounded-b-md">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-10 text-xs font-semibold cursor-pointer rounded-md"
        >
          Close
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          className="h-10 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer rounded-md"
        >
          Save Status
        </Button>
      </div>
    </div>
  );
}

export function NotConnectedModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: NotConnectedModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="p-0 gap-0 flex flex-col justify-between bg-white dark:bg-zinc-900 inset-0 translate-x-0 translate-y-0 h-dvh w-full max-w-none rounded-none border-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-[480px] sm:rounded-md sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-xl">
        <NotConnectedForm
          key={lead.id}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
