"use client";

import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { DatePicker } from "@/components/ui/custom-date-picker";

interface DateStripBarProps {
  selectedDate: string; // "all", "today", or "YYYY-MM-DD"
  onSelectDate: (date: string) => void;
  availableDates?: string[];
  embedded?: boolean;
}

export function DateStripBar({
  selectedDate,
  onSelectDate,
  availableDates,
  embedded = false,
}: DateStripBarProps) {
  // Filter available dates that actually have leads or follow-ups
  const { futureDays, todayItem, pastDays, allDateStrings } = useMemo(() => {
    const now = new Date();
    const todayDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;

    const formatDateLabel = (dateStr: string) => {
      try {
        const [year, month, day] = dateStr.split("-").map(Number);
        const d = new Date(year, month - 1, day);
        return d.toLocaleDateString("en-IN", {
          weekday: "short",
          day: "numeric",
          month: "short",
        });
      } catch {
        return dateStr;
      }
    };

    // Today item
    const todayLabel = `Today (${now.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
    })})`;
    const todayObj = { dateStr: "today", label: todayLabel };

    // Get unique dates that have leads or follow-ups (excluding today's calendar date)
    const uniqueDates = Array.from(new Set(availableDates || [])).filter(
      (d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d !== todayDateStr
    );

    // Future days (follow-ups due ahead): dateStr > todayDateStr, sorted descending (furthest to closest)
    const future = uniqueDates
      .filter((d) => d > todayDateStr)
      .sort((a, b) => b.localeCompare(a))
      .map((d) => ({
        dateStr: d,
        label: formatDateLabel(d),
      }));

    // Past days (leads registered in past): dateStr < todayDateStr, sorted descending (most recent first)
    const past = uniqueDates
      .filter((d) => d < todayDateStr)
      .sort((a, b) => b.localeCompare(a))
      .map((d) => ({
        dateStr: d,
        label: formatDateLabel(d),
      }));

    const allStrings = new Set([
      "all",
      "today",
      todayDateStr,
      ...future.map((f) => f.dateStr),
      ...past.map((p) => p.dateStr),
    ]);

    return {
      futureDays: future,
      todayItem: todayObj,
      pastDays: past,
      allDateStrings: allStrings,
    };
  }, [availableDates]);

  const isCustomActive = !allDateStrings.has(selectedDate) && Boolean(selectedDate);

  return (
    <div
      className={cn(
        embedded
          ? "flex items-center gap-1.5 shrink-0"
          : "flex items-center gap-2 overflow-x-auto px-4 py-2.5 border-b border-slate-200/80 bg-white dark:bg-slate-900 scrollbar-none"
      )}
    >
      {/* All Dates pill */}
      <button
        type="button"
        onClick={() => onSelectDate("all")}
        className={cn(
          "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border",
          selectedDate === "all"
            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
            : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800"
        )}
      >
        All Dates
      </button>

      {/* 1 Week Ahead (Future Dates) */}
      {futureDays.map((item) => {
        const isActive = selectedDate === item.dateStr;
        return (
          <button
            key={item.dateStr}
            type="button"
            onClick={() => onSelectDate(item.dateStr)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border flex items-center gap-1.5",
              isActive
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800"
            )}
          >
            {isActive && <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />}
            <span>{item.label}</span>
          </button>
        );
      })}

      {/* Today Pill */}
      <button
        type="button"
        onClick={() => onSelectDate("today")}
        className={cn(
          "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border flex items-center gap-1.5",
          selectedDate === "today"
            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
            : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800"
        )}
      >
        {selectedDate === "today" && (
          <span className="h-2 w-2 rounded-full bg-white shrink-0 animate-pulse" />
        )}
        <span>{todayItem.label}</span>
      </button>

      {/* 1 Week Previous (Past Dates) */}
      {pastDays.map((item) => {
        const isActive = selectedDate === item.dateStr;
        return (
          <button
            key={item.dateStr}
            type="button"
            onClick={() => onSelectDate(item.dateStr)}
            className={cn(
              "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer shrink-0 border flex items-center gap-1.5",
              isActive
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800"
            )}
          >
            {isActive && <span className="h-1.5 w-1.5 rounded-full bg-white shrink-0" />}
            <span>{item.label}</span>
          </button>
        );
      })}

      {/* Custom Day Picker */}
      <div className="shrink-0">
        <DatePicker
          value={isCustomActive && selectedDate !== "all" && selectedDate !== "today" ? selectedDate : ""}
          onChange={(d) => {
            if (d) onSelectDate(d);
          }}
          placeholder="Custom Date"
          align="end"
          className={cn(
            "px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer border flex items-center gap-1.5 w-auto",
            isCustomActive
              ? "bg-emerald-600 text-white border-emerald-600 shadow-xs hover:bg-emerald-700 hover:border-emerald-700"
              : "bg-white text-slate-700 border-slate-200/90 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800"
          )}
        />
      </div>
    </div>
  );
}
