"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead } from "@/types/lead";
import { Clock, MessageSquare } from "lucide-react";

interface InDiscussionModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}

const QUICK_REMARKS = [
  "Interested — Shared pricing & details",
  "Requested demo / portfolio",
  "Discussing with business partner",
  "Sent proposal on WhatsApp",
];

function InDiscussionForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}) {
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;

  const [date, setDate] = useState<string>(todayStr);
  const [time, setTime] = useState<string>("17:00");
  const [remark, setRemark] = useState<string>(lead.notes || "");
  const [error, setError] = useState<string | null>(null);

  const setQuickTime = (type: "1h" | "today5pm" | "today7pm" | "tom11am" | "tom4pm") => {
    const current = new Date();
    if (type === "1h") {
      current.setHours(current.getHours() + 1);
      const dStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(
        current.getDate()
      ).padStart(2, "0")}`;
      const tStr = `${String(current.getHours()).padStart(2, "0")}:00`;
      setDate(dStr);
      setTime(tStr);
    } else if (type === "today5pm") {
      setDate(todayStr);
      setTime("17:00");
    } else if (type === "today7pm") {
      setDate(todayStr);
      setTime("19:00");
    } else if (type === "tom11am") {
      const tom = new Date(current);
      tom.setDate(tom.getDate() + 1);
      const dStr = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, "0")}-${String(
        tom.getDate()
      ).padStart(2, "0")}`;
      setDate(dStr);
      setTime("11:00");
    } else if (type === "tom4pm") {
      const tom = new Date(current);
      tom.setDate(tom.getDate() + 1);
      const dStr = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, "0")}-${String(
        tom.getDate()
      ).padStart(2, "0")}`;
      setDate(dStr);
      setTime("16:00");
    }
  };

  const handleSave = () => {
    const trimmedRemark = remark.trim();
    if (!trimmedRemark) {
      setError("Please add a discussion remark before saving.");
      return;
    }

    let combinedIso: string | undefined = undefined;
    if (date) {
      const [year, month, day] = date.split("-").map(Number);
      const [hours, minutes] = (time || "17:00").split(":").map(Number);
      const scheduledDate = new Date(year, month - 1, day, hours, minutes, 0, 0);
      combinedIso = scheduledDate.toISOString();
    }

    onConfirm({
      status: "in_discussion",
      paymentDueDate: combinedIso,
      notes: trimmedRemark,
    });
    onClose();
  };

  return (
    <div className="flex flex-col justify-between h-full sm:h-auto">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 pt-7 sm:pt-6 space-y-5">
        <DialogTitle className="sr-only">Mark In Discussion</DialogTitle>

        {/* Discussion Remark */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Discussion Remark *
            </label>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_REMARKS.map((r) => {
              const isSelected = remark.trim() === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRemark(r);
                    setError(null);
                  }}
                  className={`text-[11px] px-2.5 py-1 rounded-md border font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-primary/10 border-primary/40 text-primary font-semibold"
                      : "bg-slate-50 border-slate-200/80 text-slate-600 hover:border-primary/30 hover:text-primary dark:bg-zinc-800/60 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <MessageSquare className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
            <textarea
              rows={3}
              value={remark}
              onChange={(e) => {
                setRemark(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write what was discussed with the client and next steps..."
              className="w-full rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2.5 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />
          </div>
          {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
        </div>

        {/* Follow-up Date & Time */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-800/30 p-4 space-y-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-200">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>Next Follow-up Schedule</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "1h" as const, label: "In 1 Hr" },
              { id: "today5pm" as const, label: "Today 5 PM", match: date === todayStr && time === "17:00" },
              { id: "today7pm" as const, label: "Today 7 PM", match: date === todayStr && time === "19:00" },
              { id: "tom11am" as const, label: "Tom 11 AM" },
              { id: "tom4pm" as const, label: "Tom 4 PM" },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setQuickTime(preset.id)}
                className={`text-[11px] px-2.5 py-1.5 rounded-md border font-semibold transition-all cursor-pointer ${
                  preset.match
                    ? "bg-primary/10 border-primary/40 text-primary"
                    : "bg-white dark:bg-zinc-900 border-slate-200/90 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-primary/40 hover:text-primary"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Follow-up Date
              </label>
              <DatePicker value={date} onChange={setDate} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Follow-up Time
              </label>
              <TimePicker value={time} onChange={setTime} />
            </div>
          </div>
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
          Save Follow-up
        </Button>
      </div>
    </div>
  );
}

export function InDiscussionModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: InDiscussionModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="p-0 gap-0 flex flex-col justify-between bg-white dark:bg-zinc-900 inset-0 translate-x-0 translate-y-0 h-dvh w-full max-w-none rounded-none border-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-[480px] sm:rounded-md sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-xl"
      >
        <InDiscussionForm
          key={lead.id}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
