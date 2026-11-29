"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead } from "@/types/lead";
import { Clock, PhoneOff } from "lucide-react";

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
];

function NotConnectedForm({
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
  const [selectedReason, setSelectedReason] = useState<string>("Ringing / No Answer");
  const [note, setNote] = useState<string>("");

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
    let combinedIso: string | undefined = undefined;
    if (date) {
      const [year, month, day] = date.split("-").map(Number);
      const [hours, minutes] = (time || "17:00").split(":").map(Number);
      const scheduledDate = new Date(year, month - 1, day, hours, minutes, 0, 0);
      combinedIso = scheduledDate.toISOString();
    }

    const fullNote = note.trim()
      ? `${selectedReason}: ${note.trim()}`
      : selectedReason;

    onConfirm({
      status: "not_connected",
      paymentDueDate: combinedIso,
      notes: fullNote,
    });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2 text-purple-600">
          <PhoneOff className="h-5 w-5" />
          <DialogTitle>Call Not Connected • Set Callback Time</DialogTitle>
        </div>
        <DialogDescription>
          Record outcome for{" "}
          <span className="font-semibold text-foreground">{lead.name}</span> (
          {lead.restaurantName}) and schedule when to call back.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4 py-2">
        {/* Quick Reason Chips */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-foreground">
            Call Outcome / Reason
          </label>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((r) => {
              const isSelected = selectedReason === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setSelectedReason(r)}
                  className={`text-xs px-2.5 py-1 rounded-md border font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-purple-100 text-purple-900 border-purple-300 font-semibold dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800"
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>
        </div>

        {/* Follow-up Date and Time Pickers */}
        <div className="space-y-2 rounded-xl border border-purple-200/80 bg-purple-50/30 p-3.5 dark:bg-purple-950/20 dark:border-purple-800/80">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-900 dark:text-purple-200 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-purple-600" />
              Next Callback Follow-up Schedule
            </span>
          </div>

          {/* Quick preset time chips */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              type="button"
              onClick={() => setQuickTime("1h")}
              className="text-[11px] px-2 py-0.5 rounded-full border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 font-semibold cursor-pointer dark:bg-slate-900 dark:border-purple-800 dark:text-purple-300"
            >
              ⚡ In 1 Hour
            </button>
            <button
              type="button"
              onClick={() => setQuickTime("today5pm")}
              className="text-[11px] px-2 py-0.5 rounded-full border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 font-semibold cursor-pointer dark:bg-slate-900 dark:border-purple-800 dark:text-purple-300"
            >
              Today at 5:00 PM
            </button>
            <button
              type="button"
              onClick={() => setQuickTime("today7pm")}
              className="text-[11px] px-2 py-0.5 rounded-full border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 font-semibold cursor-pointer dark:bg-slate-900 dark:border-purple-800 dark:text-purple-300"
            >
              Today at 7:00 PM
            </button>
            <button
              type="button"
              onClick={() => setQuickTime("tom11am")}
              className="text-[11px] px-2 py-0.5 rounded-full border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 font-semibold cursor-pointer dark:bg-slate-900 dark:border-purple-800 dark:text-purple-300"
            >
              Tomorrow 11:00 AM
            </button>
            <button
              type="button"
              onClick={() => setQuickTime("tom4pm")}
              className="text-[11px] px-2 py-0.5 rounded-full border border-purple-200 bg-white hover:bg-purple-50 text-purple-800 font-semibold cursor-pointer dark:bg-slate-900 dark:border-purple-800 dark:text-purple-300"
            >
              Tomorrow 4:00 PM
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1.5">
            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                Follow-up Date
              </label>
              <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Pick callback date"
              />
            </div>

            <div>
              <label className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                Follow-up Time
              </label>
              <TimePicker
                value={time}
                onChange={setTime}
              />
            </div>
          </div>
        </div>

        {/* Optional Notes */}
        <div className="space-y-1">
          <label className="text-xs font-semibold text-foreground">
            Additional Talk / Follow-up Note (Optional)
          </label>
          <Input
            placeholder="e.g. In meeting right now, told to ping after 5 PM"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="h-8 text-xs"
          />
        </div>
      </div>

      <DialogFooter className="gap-2 sm:gap-0">
        <Button variant="outline" onClick={onClose} size="sm">
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          size="sm"
          className="bg-purple-600 hover:bg-purple-700 text-white font-semibold cursor-pointer shadow-sm shadow-purple-600/25"
        >
          Schedule Follow-up & Save
        </Button>
      </DialogFooter>
    </>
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
      <DialogContent className="max-w-md">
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
