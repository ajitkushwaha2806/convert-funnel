"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead } from "@/components/pages/leads/leads.types";
import { Clock, PhoneForwarded } from "lucide-react";

interface CallAgainModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

function formatLocalParts(d: Date) {
  return {
    date: `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`,
    time: `${pad2(d.getHours())}:${pad2(d.getMinutes())}`,
  };
}

function CallAgainForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}) {
  const [date, setDate] = useState<string>("");
  const [time, setTime] = useState<string>("");
  const [remark, setRemark] = useState<string>(lead.notes || "");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const now = new Date();
  const todayStr = formatLocalParts(now).date;
  const minTimeToday =
    date === todayStr ? `${pad2(now.getHours())}:${pad2(now.getMinutes())}` : undefined;

  const applyQuickOffset = (minutes: number) => {
    const target = new Date(Date.now() + minutes * 60 * 1000);
    const parts = formatLocalParts(target);
    setDate(parts.date);
    setTime(parts.time);
    setErrorMsg("");
  };

  const applyTomorrow = () => {
    const target = new Date();
    target.setDate(target.getDate() + 1);
    target.setHours(11, 0, 0, 0);
    const parts = formatLocalParts(target);
    setDate(parts.date);
    setTime(parts.time);
    setErrorMsg("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !time) {
      setErrorMsg("Please select callback date and time.");
      return;
    }
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = time.split(":").map(Number);
    const dueObj = new Date(year, month - 1, day, hours, minutes, 0);
    if (dueObj.getTime() <= Date.now()) {
      setErrorMsg("Please choose a future date and time.");
      return;
    }

    onConfirm({
      status: "call_again",
      paymentDueDate: dueObj.toISOString(),
      notes: remark.trim() || lead.notes || "Customer asked to call again",
    });
    onClose();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          Quick Callback Presets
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
              onClick={() => applyQuickOffset(opt.mins)}
              className="px-2.5 py-1.5 rounded-sm border border-amber-200/80 bg-amber-50/60 hover:bg-amber-100/70 text-[11px] font-semibold text-amber-800 cursor-pointer transition-colors"
            >
              {opt.label}
            </button>
          ))}
          <button
            type="button"
            onClick={applyTomorrow}
            className="px-2.5 py-1.5 rounded-sm border border-amber-200/80 bg-amber-50/60 hover:bg-amber-100/70 text-[11px] font-semibold text-amber-800 cursor-pointer transition-colors"
          >
            Tomorrow 11 AM
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            <span>Callback Date *</span>
          </label>
          <DatePicker
            value={date}
            disablePast
            onChange={(v) => {
              setDate(v);
              setErrorMsg("");
              if (v === todayStr && time) {
                const [fh, fm] = time.split(":").map(Number);
                if (fh * 60 + fm < now.getHours() * 60 + now.getMinutes()) {
                  setTime("");
                }
              }
            }}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            Callback Time *
          </label>
          <TimePicker
            value={time}
            minTime={minTimeToday}
            onChange={(v) => {
              setTime(v);
              setErrorMsg("");
            }}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
          Remark (Optional)
        </label>
        <textarea
          rows={2}
          value={remark}
          onChange={(e) => setRemark(e.target.value)}
          placeholder="e.g., Customer driving, asked to call after 1 hour..."
          className="w-full p-2.5 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary resize-none"
        />
      </div>

      {errorMsg && (
        <p className="text-xs font-medium text-rose-600">{errorMsg}</p>
      )}

      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-9 px-3 rounded-sm text-xs cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="submit"
          className="h-9 px-4 rounded-sm bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
        >
          Hold &amp; Schedule Callback
        </Button>
      </div>
    </form>
  );
}

export function CallAgainModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: CallAgainModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[440px] p-5 rounded-md border-slate-200 dark:border-zinc-800">
        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-100 text-amber-700">
            <PhoneForwarded className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Call Again — Schedule Callback
            </DialogTitle>
            <p className="text-[11px] text-slate-500 truncate">
              {lead.restaurantName || lead.name} · {lead.phone}
            </p>
          </div>
        </div>
        <CallAgainForm
          key={lead.id}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
