"use client";

import { useState, useEffect } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatINR } from "@/components/pages/leads/constants/lead-table.constants";
import { Calendar, Flame, IndianRupee, Loader2, Sparkles, Target } from "lucide-react";

interface CreateChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: () => void;
}

function toInputDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toInputDate(dt);
}

export function CreateChallengeModal({
  isOpen,
  onClose,
  onCreated,
}: CreateChallengeModalProps) {
  const { activeOrgId } = useOrganisation();
  const todayStr = toInputDate(new Date());

  const [title, setTitle] = useState("7-Day Sales Sprint");
  const [target, setTarget] = useState<number>(50000);
  const [startDate, setStartDate] = useState<string>(todayStr);
  const [durationPreset, setDurationPreset] = useState<number | "custom">(7);
  const [endDate, setEndDate] = useState<string>(addDays(todayStr, 7));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      const nowStr = toInputDate(new Date());
      setTitle("7-Day Sales Sprint");
      setTarget(50000);
      setStartDate(nowStr);
      setDurationPreset(7);
      setEndDate(addDays(nowStr, 7));
      setError(null);
    }
  }, [isOpen]);

  const handleStartChange = (val: string) => {
    setStartDate(val);
    if (durationPreset !== "custom") {
      setEndDate(addDays(val, durationPreset));
    }
  };

  const handleDurationSelect = (days: number) => {
    setDurationPreset(days);
    setEndDate(addDays(startDate, days));
  };

  const handleEndChange = (val: string) => {
    setDurationPreset("custom");
    setEndDate(val);
  };

  const computedDays = (() => {
    const s = new Date(`${startDate}T00:00:00`);
    const e = new Date(`${endDate}T23:59:59`);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e <= s) return 0;
    return Math.max(1, Math.floor((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
  })();

  const dailyPace = computedDays > 0 && target > 0 ? Math.ceil(target / computedDays) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError("Please enter a challenge name.");
      return;
    }
    if (!target || target <= 0) {
      setError("Please enter a valid target amount.");
      return;
    }
    if (computedDays <= 0) {
      setError("End date must be after start date.");
      return;
    }

    setIsSubmitting(true);
    try {
      const startISO = new Date(`${startDate}T00:00:00+05:30`).toISOString();
      const endISO = new Date(`${endDate}T23:59:59+05:30`).toISOString();

      const res = await fetch("/api/challenges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId: activeOrgId,
          title: title.trim(),
          target,
          startDate: startISO,
          endDate: endISO,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to create challenge");
      }

      onCreated();
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create challenge");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-slate-200 dark:border-slate-800">
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-600 to-amber-500 p-5 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-white/15 backdrop-blur">
                <Flame className="h-4 w-4 text-amber-300" />
              </div>
              <span>Create Sales Challenge</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-indigo-100">
              Set a revenue target and timeframe to track daily pace and conversion milestones.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Challenge Name */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Challenge Title
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. 7-Day Dec Sprint"
              className="h-9 text-xs font-medium"
            />
          </div>

          {/* Target Amount */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
              <span>Sales Target (₹)</span>
            </label>
            <Input
              type="number"
              min="1000"
              step="1000"
              value={target || ""}
              onChange={(e) => setTarget(Math.max(0, Number(e.target.value) || 0))}
              placeholder="50000"
              className="h-9 text-xs font-bold"
            />
            <div className="flex flex-wrap gap-1.5 pt-1">
              {[25000, 50000, 75000, 100000].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setTarget(preset)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    target === preset
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
                  }`}
                >
                  {formatINR(preset)}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Presets */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-indigo-600" />
              <span>Sprint Duration</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "7 Days", days: 7 },
                { label: "14 Days", days: 14 },
                { label: "30 Days", days: 30 },
              ].map((d) => (
                <button
                  key={d.days}
                  type="button"
                  onClick={() => handleDurationSelect(d.days)}
                  className={`py-1.5 rounded-md text-xs font-semibold border transition-all cursor-pointer ${
                    durationPreset === d.days
                      ? "bg-indigo-50 text-indigo-700 border-indigo-300 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-700"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-700"
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Start Date
              </label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => handleStartChange(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                End Date
              </label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => handleEndChange(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          {/* Live Preview Summary */}
          <div className="rounded-md border border-indigo-100 bg-indigo-50/60 p-3.5 dark:border-indigo-900/50 dark:bg-indigo-950/30 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Target className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {computedDays > 0 ? `${computedDays}-Day Sprint` : "Invalid range"}
                </div>
                <div className="text-[11px] text-slate-500">
                  Goal: {formatINR(target)}
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-bold uppercase text-slate-400">Daily Pace</div>
              <div className="text-sm font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                {formatINR(dailyPace)}/day
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting || computedDays <= 0}
              className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Creating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Launch Challenge</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
