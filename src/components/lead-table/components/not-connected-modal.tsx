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
import { FloatingField } from "@/components/ui/floating-field";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead } from "@/types/lead";
import { Clock, MessageSquare, PhoneOff } from "lucide-react";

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
    <div className="flex flex-col justify-between h-full">
      <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
        <SheetHeader className="text-left space-y-1 p-0">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 border border-primary/20 text-primary">
              <PhoneOff className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <SheetTitle className="text-base font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Call Not Connected
              </SheetTitle>
              <SheetDescription className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                {lead.restaurantName} ({lead.name})
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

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
                      : "bg-white text-slate-700 border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70 dark:bg-zinc-900 dark:text-slate-300 dark:border-zinc-800"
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

        {/* Follow-up Date and Time Pickers */}
        <div className="space-y-3 rounded-md border border-slate-200/80 bg-slate-50/60 p-3.5 dark:bg-zinc-900/50 dark:border-zinc-800">
          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>Callback Follow-up Schedule</span>
          </span>

          {/* Quick preset time chips (single 4-column row) */}
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { id: "1h" as const, label: "In 1 Hr", matchDate: "", matchTime: "" },
              { id: "today5pm" as const, label: "Today 5 PM", matchDate: todayStr, matchTime: "17:00" },
              { id: "today7pm" as const, label: "Today 7 PM", matchDate: todayStr, matchTime: "19:00" },
              { id: "tom11am" as const, label: "Tom 11 AM", matchDate: "", matchTime: "11:00" },
            ].map((preset) => {
              const isPresetActive =
                preset.matchDate
                  ? date === preset.matchDate && time === preset.matchTime
                  : preset.id === "tom11am" && date !== todayStr && time === "11:00";
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setQuickTime(preset.id)}
                  className={`text-[11px] py-1.5 px-1 rounded-md border font-semibold cursor-pointer transition-all text-center whitespace-nowrap focus:outline-none ${
                    isPresetActive
                      ? "bg-primary/10 text-primary border-primary/40 shadow-2xs"
                      : "border-slate-200/90 bg-white hover:border-primary/40 hover:text-primary text-slate-700 dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <div>
              <label className="text-[10.5px] uppercase font-bold text-slate-400 block mb-1">
                Follow-up Date
              </label>
              <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Pick callback date"
              />
            </div>

            <div>
              <label className="text-[10.5px] uppercase font-bold text-slate-400 block mb-1">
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
        <FloatingField
          label="Follow-up Note (Optional)"
          placeholder="e.g. In meeting, ping after 5 PM"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          icon={MessageSquare}
        />
      </div>

      <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-6 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0">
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
          Save Callback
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
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[440px] p-0 flex flex-col justify-between bg-white dark:bg-zinc-900"
      >
        <NotConnectedForm
          key={lead.id}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </SheetContent>
    </Sheet>
  );
}
