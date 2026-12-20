"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar, ChevronLeft, ChevronRight, X } from "lucide-react";

interface DateStripBarProps {
  selectedDate: string; // "all", "today", "YYYY-MM-DD", or "YYYY-MM-DD..YYYY-MM-DD"
  onSelectDate: (date: string) => void;
  availableDates?: string[];
  embedded?: boolean;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const DAY_HEADERS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatShort(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

export function DateStripBar({
  selectedDate,
  onSelectDate,
  embedded = false,
}: DateStripBarProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"single" | "range">(
    selectedDate.includes("..") ? "range" : "single"
  );
  const [rangeStart, setRangeStart] = useState<string>(() =>
    selectedDate.includes("..") ? selectedDate.split("..")[0] : ""
  );
  const [rangeEnd, setRangeEnd] = useState<string>(() =>
    selectedDate.includes("..") ? selectedDate.split("..")[1] : ""
  );

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  const todayIso = toIsoDate(now);

  const todayLabel = useMemo(() => {
    const d = new Date();
    return `Today (${d.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    })})`;
  }, []);

  const isToday = selectedDate === "today";
  const isCustomActive =
    Boolean(selectedDate) && selectedDate !== "all" && selectedDate !== "today";

  const customLabel = useMemo(() => {
    if (!isCustomActive) return "Custom Date";
    if (selectedDate.includes("..")) {
      const [s, e] = selectedDate.split("..");
      return `${formatShort(s)} – ${formatShort(e)}`;
    }
    return formatShort(selectedDate);
  }, [isCustomActive, selectedDate]);

  // Build 42 calendar cells for viewYear/viewMonth
  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{ iso: string; day: number; inMonth: boolean }> = [];

    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const dt = new Date(viewYear, viewMonth - 1, d);
      cells.push({ iso: toIsoDate(dt), day: d, inMonth: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dt = new Date(viewYear, viewMonth, d);
      cells.push({ iso: toIsoDate(dt), day: d, inMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let d = 1; d <= remaining; d++) {
      const dt = new Date(viewYear, viewMonth + 1, d);
      cells.push({ iso: toIsoDate(dt), day: d, inMonth: false });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (mode === "single") {
      onSelectDate(iso);
      setOpen(false);
      return;
    }

    // Range mode
    if (!rangeStart || (rangeStart && rangeEnd)) {
      setRangeStart(iso);
      setRangeEnd("");
    } else {
      const [start, end] = iso < rangeStart ? [iso, rangeStart] : [rangeStart, iso];
      setRangeStart(start);
      setRangeEnd(end);
      onSelectDate(start === end ? start : `${start}..${end}`);
      setOpen(false);
    }
  };

  const applyPresetRange = (daysBack: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - daysBack);
    const sIso = toIsoDate(start);
    const eIso = toIsoDate(end);
    setMode("range");
    setRangeStart(sIso);
    setRangeEnd(eIso);
    onSelectDate(daysBack === 0 ? eIso : `${sIso}..${eIso}`);
    setOpen(false);
  };

  const applyThisMonth = () => {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date();
    const sIso = toIsoDate(start);
    const eIso = toIsoDate(end);
    setMode("range");
    setRangeStart(sIso);
    setRangeEnd(eIso);
    onSelectDate(`${sIso}..${eIso}`);
    setOpen(false);
  };

  const activeSingle =
    mode === "single" && isCustomActive && !selectedDate.includes("..")
      ? selectedDate
      : "";

  return (
    <div
      className={cn(
        embedded
          ? "flex items-center gap-1.5 shrink-0"
          : "flex items-center gap-2 overflow-x-auto px-4 py-2.5 border-b border-slate-200/80 bg-white dark:bg-zinc-900 scrollbar-none"
      )}
    >
      {/* Today Pill */}
      <HoverTooltip label={isToday ? "Showing today (click for all)" : "Filter to today"}>
        <button
          type="button"
          onClick={() => onSelectDate(isToday ? "all" : "today")}
          className={cn(
            "h-8 px-3 rounded-md text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border flex items-center gap-1.5",
            isToday
              ? "bg-primary text-primary-foreground border-primary shadow-2xs"
              : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700"
          )}
        >
          {isToday && (
            <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0 animate-pulse" />
          )}
          <span>{todayLabel}</span>
        </button>
      </HoverTooltip>

      {/* Custom Single Day / Date Range Picker (Icon + Tooltip) */}
      <div className="flex items-center gap-1 shrink-0">
        <Popover open={open} onOpenChange={setOpen}>
          <HoverTooltip label={isCustomActive ? customLabel : "Custom date or range"}>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={isCustomActive ? customLabel : "Custom date or range"}
                className={cn(
                  "h-8 w-8 rounded-md transition-all cursor-pointer border flex items-center justify-center shrink-0",
                  isCustomActive
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs hover:bg-primary/90"
                    : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-zinc-900 dark:text-zinc-300 dark:border-zinc-700"
                )}
              >
                <Calendar
                  className={cn(
                    "h-3.5 w-3.5 shrink-0",
                    isCustomActive ? "text-primary-foreground" : "text-primary"
                  )}
                />
              </button>
            </PopoverTrigger>
          </HoverTooltip>

          <PopoverContent
            align="end"
            className="w-[296px] max-w-[calc(100vw-24px)] p-3 rounded-md border-slate-200/90 dark:border-zinc-800 shadow-xl space-y-3"
          >
            {/* Mode Switcher: Single Day | Date Range */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-slate-100 dark:bg-zinc-800">
              <button
                type="button"
                onClick={() => {
                  setMode("single");
                  setRangeEnd("");
                }}
                className={cn(
                  "py-1 rounded text-[11px] font-semibold transition-all cursor-pointer",
                  mode === "single"
                    ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                Single Day
              </button>
              <button
                type="button"
                onClick={() => setMode("range")}
                className={cn(
                  "py-1 rounded text-[11px] font-semibold transition-all cursor-pointer",
                  mode === "range"
                    ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                Date Range
              </button>
            </div>

            {/* Quick Presets */}
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => {
                  onSelectDate("today");
                  setOpen(false);
                }}
                className="px-1.5 py-1 rounded bg-slate-100 hover:bg-primary/10 hover:text-primary text-[10.5px] font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => applyPresetRange(1)}
                className="px-1.5 py-1 rounded bg-slate-100 hover:bg-primary/10 hover:text-primary text-[10.5px] font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Last 2d
              </button>
              <button
                type="button"
                onClick={() => applyPresetRange(6)}
                className="px-1.5 py-1 rounded bg-slate-100 hover:bg-primary/10 hover:text-primary text-[10.5px] font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Last 7d
              </button>
              <button
                type="button"
                onClick={applyThisMonth}
                className="px-1.5 py-1 rounded bg-slate-100 hover:bg-primary/10 hover:text-primary text-[10.5px] font-semibold text-slate-700 cursor-pointer transition-colors"
              >
                Month
              </button>
            </div>

            {/* Month Navigation */}
            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevMonth}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={nextMonth}
                  className="p-1 rounded hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-600 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="space-y-1">
              <div className="grid grid-cols-7 text-center">
                {DAY_HEADERS.map((d) => (
                  <span key={d} className="text-[10px] font-bold text-slate-400 uppercase py-1">
                    {d}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-y-0.5 text-center">
                {calendarDays.map((cell) => {
                  const isEndpoint =
                    (mode === "single" && cell.iso === activeSingle) ||
                    (mode === "range" &&
                      (cell.iso === rangeStart || cell.iso === rangeEnd));
                  const isInRange =
                    mode === "range" &&
                    rangeStart &&
                    rangeEnd &&
                    cell.iso > rangeStart &&
                    cell.iso < rangeEnd;
                  const isCurrentDay = cell.iso === todayIso;

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      onClick={() => handleDayClick(cell.iso)}
                      className={cn(
                        "h-8 w-full text-xs font-medium rounded-md transition-colors cursor-pointer flex items-center justify-center",
                        !cell.inMonth && "text-slate-300 dark:text-zinc-600",
                        cell.inMonth && !isEndpoint && !isInRange && "text-slate-700 dark:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800",
                        isInRange && "bg-primary/15 text-primary font-semibold rounded-none",
                        isEndpoint && "bg-primary text-primary-foreground font-bold shadow-2xs",
                        isCurrentDay && !isEndpoint && "ring-1 ring-primary/50 text-primary font-bold"
                      )}
                    >
                      {cell.day}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer hint / Clear */}
            <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setRangeStart("");
                  setRangeEnd("");
                  onSelectDate("today");
                  setOpen(false);
                }}
                className="text-rose-600 hover:text-rose-700 font-semibold cursor-pointer"
              >
                Clear
              </button>
              <span className="text-slate-400">
                {mode === "range"
                  ? rangeStart && !rangeEnd
                    ? "Pick end date"
                    : "Pick start & end"
                  : "Pick a date"}
              </span>
            </div>
          </PopoverContent>
        </Popover>

        {isCustomActive && (
          <button
            type="button"
            onClick={() => {
              setRangeStart("");
              setRangeEnd("");
              onSelectDate("today");
            }}
            title="Clear custom date"
            className="flex size-7 items-center justify-center rounded-md border border-slate-200/90 bg-white text-slate-500 hover:text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
