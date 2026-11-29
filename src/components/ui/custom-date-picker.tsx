"use client";

import { useMemo, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

// Format YYYY-MM-DD to human friendly string e.g. "Tue, 24 Nov 2026"
export function formatDateDisplay(dateStr: string): string {
  if (!dateStr) return "Select date";
  try {
    const [year, month, day] = dateStr.split("-").map(Number);
    if (!year || !month || !day) return dateStr;
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

// Format "HH:mm" to "5:00 PM"
export function formatTimeDisplay(timeStr: string): string {
  if (!timeStr) return "Select time";
  try {
    const [hours, minutes] = timeStr.split(":").map(Number);
    if (isNaN(hours) || isNaN(minutes)) return timeStr;
    const period = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 || 12;
    return `${hour12}:${String(minutes).padStart(2, "0")} ${period}`;
  } catch {
    return timeStr;
  }
}

interface DatePickerProps {
  value: string; // "YYYY-MM-DD"
  onChange: (date: string) => void;
  placeholder?: string;
  className?: string;
  align?: "start" | "center" | "end";
  showPresets?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  className,
  align = "start",
  showPresets = true,
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  // Initialize view month based on value or today
  const initialDate = useMemo(() => {
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split("-").map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date();
  }, [value]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth()); // 0-indexed

  const todayStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
      now.getDate()
    ).padStart(2, "0")}`;
  }, []);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  // Calendar calculations
  const monthName = new Date(viewYear, viewMonth, 1).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = useMemo(() => {
    const firstDayIndex = new Date(viewYear, viewMonth, 1).getDay(); // 0 is Sunday
    const daysInCurrentMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const days: { day: number; isCurrentMonth: boolean; dateStr: string }[] = [];

    // Prev month padding
    for (let i = firstDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevMonth = viewMonth === 0 ? 11 : viewMonth - 1;
      const prevYear = viewMonth === 0 ? viewYear - 1 : viewYear;
      days.push({
        day: d,
        isCurrentMonth: false,
        dateStr: `${prevYear}-${String(prevMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInCurrentMonth; d++) {
      days.push({
        day: d,
        isCurrentMonth: true,
        dateStr: `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      });
    }

    // Next month padding to complete grid
    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining; d++) {
      const nextMonth = viewMonth === 11 ? 0 : viewMonth + 1;
      const nextYear = viewMonth === 11 ? viewYear + 1 : viewYear;
      days.push({
        day: d,
        isCurrentMonth: false,
        dateStr: `${nextYear}-${String(nextMonth + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      });
    }

    return days;
  }, [viewYear, viewMonth]);

  const daysToDisplay = useMemo(() => {
    const hasCurrentMonthInWeek6 = calendarDays.slice(35).some((d) => d.isCurrentMonth);
    return hasCurrentMonthInWeek6 ? calendarDays.slice(0, 42) : calendarDays.slice(0, 35);
  }, [calendarDays]);

  const setPresetDate = (daysAhead: number) => {
    const d = new Date();
    d.setDate(d.getDate() + daysAhead);
    const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    onChange(dateStr);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setIsOpen(false);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/80 text-left w-full",
            !value && "text-slate-400 dark:text-slate-500",
            className
          )}
        >
          <CalendarIcon className="h-3.5 w-3.5 text-indigo-600 shrink-0 dark:text-indigo-400" />
          <span className="truncate flex-1 font-semibold">
            {value ? formatDateDisplay(value) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-[295px] sm:w-[310px] p-3.5 shadow-xl rounded-2xl border border-slate-200/90 dark:border-slate-800 z-50 bg-white dark:bg-slate-900"
      >
        {/* Quick Presets */}
        {showPresets && (
          <div className="grid grid-cols-4 gap-1.5 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPresetDate(0)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setPresetDate(1)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => setPresetDate(2)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              +2 Days
            </button>
            <button
              type="button"
              onClick={() => setPresetDate(7)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-indigo-50 hover:text-indigo-600 text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              +1 Week
            </button>
          </div>
        )}

        {/* Month Navigation Header */}
        <div className="flex items-center justify-between pb-2">
          <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
            {monthName}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="h-6 w-6 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleNextMonth}
              className="h-6 w-6 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday Names Header */}
        <div className="grid grid-cols-7 gap-1 text-center mb-1">
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((day) => (
            <span
              key={day}
              className="text-[10px] font-bold text-slate-400 uppercase tracking-wider"
            >
              {day}
            </span>
          ))}
        </div>

        {/* Calendar Day Grid */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {daysToDisplay.map((item) => {
            const isSelected = value === item.dateStr;
            const isToday = todayStr === item.dateStr;

            return (
              <button
                key={item.dateStr}
                type="button"
                onClick={() => {
                  onChange(item.dateStr);
                  setIsOpen(false);
                }}
                className={cn(
                  "h-8 w-8 rounded-lg text-xs font-medium transition-all flex items-center justify-center cursor-pointer mx-auto relative",
                  !item.isCurrentMonth && "text-slate-300 dark:text-slate-600",
                  item.isCurrentMonth && "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800",
                  isToday && !isSelected && "border border-indigo-500 font-bold text-indigo-600 dark:text-indigo-400",
                  isSelected &&
                    "bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-sm shadow-indigo-600/30"
                )}
              >
                {item.day}
              </button>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onChange("");
              setIsOpen(false);
            }}
            className="text-[11px] font-semibold text-rose-500 hover:underline cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => setPresetDate(0)}
            className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer dark:text-indigo-400"
          >
            Select Today
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

interface TimePickerProps {
  value: string; // "HH:mm" e.g. "17:00"
  onChange: (time: string) => void;
  className?: string;
  align?: "start" | "center" | "end";
}

const COMMON_TIME_PRESETS = [
  { label: "10:00 AM", value: "10:00" },
  { label: "11:00 AM", value: "11:00" },
  { label: "12:00 PM", value: "12:00" },
  { label: "02:00 PM", value: "14:00" },
  { label: "04:00 PM", value: "16:00" },
  { label: "05:00 PM", value: "17:00" },
  { label: "06:00 PM", value: "18:00" },
  { label: "07:00 PM", value: "19:00" },
  { label: "08:00 PM", value: "20:00" },
];

export function TimePicker({
  value,
  onChange,
  className,
  align = "start",
}: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const [hours, minutes] = useMemo(() => {
    if (value && /^\d{1,2}:\d{2}$/.test(value)) {
      const [h, m] = value.split(":").map(Number);
      return [h, m];
    }
    return [17, 0];
  }, [value]);

  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;

  const updateTime = (newHour24: number, newMin: number) => {
    const formatted = `${String(newHour24).padStart(2, "0")}:${String(newMin).padStart(2, "0")}`;
    onChange(formatted);
  };

  const handleHourChange = (newHour12: number) => {
    let hour24 = newHour12;
    if (period === "PM" && newHour12 < 12) hour24 += 12;
    if (period === "AM" && newHour12 === 12) hour24 = 0;
    updateTime(hour24, minutes);
  };

  const handlePeriodToggle = (newPeriod: "AM" | "PM") => {
    let hour24 = hour12;
    if (newPeriod === "PM" && hour12 < 12) hour24 += 12;
    if (newPeriod === "AM" && hour12 === 12) hour24 = 0;
    if (newPeriod === "AM" && hour12 < 12) hour24 = hour12;
    updateTime(hour24, minutes);
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/80 text-left w-full",
            className
          )}
        >
          <Clock className="h-3.5 w-3.5 text-indigo-600 shrink-0 dark:text-indigo-400" />
          <span className="truncate flex-1 font-semibold font-mono">
            {formatTimeDisplay(value || "17:00")}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-[260px] p-3 shadow-xl rounded-2xl border border-slate-200/90 dark:border-slate-800 z-50 bg-white dark:bg-slate-900"
      >
        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2">
          Quick Preset Times
        </div>
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {COMMON_TIME_PRESETS.map((p) => {
            const isSelected = value === p.value;
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => {
                  onChange(p.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "px-2 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer text-center",
                  isSelected
                    ? "bg-indigo-600 text-white shadow-xs shadow-indigo-600/30"
                    : "bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Custom Hour / Minute selector */}
        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1">
            <span className="text-[11px] font-bold text-slate-500">Hour:</span>
            <select
              value={hour12}
              onChange={(e) => handleHourChange(Number(e.target.value))}
              className="h-7 text-xs font-bold rounded-md border border-slate-200 bg-white px-1.5 dark:bg-slate-800 dark:border-slate-700 cursor-pointer"
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-1">
            <span className="text-[11px] font-bold text-slate-500">Min:</span>
            <select
              value={minutes}
              onChange={(e) => updateTime(hours, Number(e.target.value))}
              className="h-7 text-xs font-bold rounded-md border border-slate-200 bg-white px-1.5 dark:bg-slate-800 dark:border-slate-700 cursor-pointer"
            >
              {[0, 15, 30, 45].map((m) => (
                <option key={m} value={m}>
                  {String(m).padStart(2, "0")}
                </option>
              ))}
            </select>
          </div>

          <div className="flex rounded-md border border-slate-200 overflow-hidden dark:border-slate-700">
            <button
              type="button"
              onClick={() => handlePeriodToggle("AM")}
              className={cn(
                "px-2 py-1 text-[10px] font-bold cursor-pointer transition-colors",
                period === "AM"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300"
              )}
            >
              AM
            </button>
            <button
              type="button"
              onClick={() => handlePeriodToggle("PM")}
              className={cn(
                "px-2 py-1 text-[10px] font-bold cursor-pointer transition-colors",
                period === "PM"
                  ? "bg-indigo-600 text-white"
                  : "bg-white text-slate-600 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300"
              )}
            >
              PM
            </button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
