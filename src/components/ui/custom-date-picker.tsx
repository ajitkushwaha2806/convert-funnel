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
  disablePast?: boolean;
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Select date",
  className,
  align = "start",
  showPresets = true,
  disablePast = false,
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
            "flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/80 text-left w-full",
            !value && "text-slate-400 dark:text-slate-500",
            className
          )}
        >
          <CalendarIcon className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="truncate flex-1 font-semibold">
            {value ? formatDateDisplay(value) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className="w-[295px] sm:w-[310px] p-3.5 shadow-xl rounded-md border border-slate-200/90 dark:border-slate-800 z-50 bg-white dark:bg-slate-900"
      >
        {/* Quick Presets */}
        {showPresets && (
          <div className="grid grid-cols-4 gap-1.5 pb-2.5 mb-2 border-b border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setPresetDate(0)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-primary/10 hover:text-primary text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setPresetDate(1)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-primary/10 hover:text-primary text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => setPresetDate(2)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-primary/10 hover:text-primary text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
            >
              +2 Days
            </button>
            <button
              type="button"
              onClick={() => setPresetDate(7)}
              className="text-[11px] py-1 px-1 rounded-md font-semibold text-center whitespace-nowrap bg-slate-100 hover:bg-primary/10 hover:text-primary text-slate-700 transition-colors cursor-pointer dark:bg-slate-800 dark:text-slate-300"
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
            const isPastDisabled = disablePast && item.dateStr < todayStr;

            return (
              <button
                key={item.dateStr}
                type="button"
                disabled={isPastDisabled}
                onClick={() => {
                  if (isPastDisabled) return;
                  onChange(item.dateStr);
                  setIsOpen(false);
                }}
                className={cn(
                  "h-8 w-8 rounded-md text-xs font-medium transition-all flex items-center justify-center mx-auto relative",
                  isPastDisabled
                    ? "text-slate-300 dark:text-slate-700 opacity-40 cursor-not-allowed"
                    : "cursor-pointer",
                  !isPastDisabled && !item.isCurrentMonth && "text-slate-300 dark:text-slate-600",
                  !isPastDisabled &&
                    item.isCurrentMonth &&
                    "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800",
                  isToday && !isSelected && "border border-primary font-bold text-primary",
                  isSelected &&
                    "bg-primary text-primary-foreground font-bold hover:bg-primary/90 shadow-2xs"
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
            className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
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
  placeholder?: string;
  minTime?: string; // "HH:mm" — times earlier than this are disabled
  className?: string;
  align?: "start" | "center" | "end";
}

function toMinutesOfDay(timeStr: string): number {
  const [h, m] = timeStr.split(":").map(Number);
  if (isNaN(h) || isNaN(m)) return -1;
  return h * 60 + m;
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
  placeholder = "Select time",
  minTime,
  className,
  align = "start",
}: TimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);

  const minMinutes = useMemo(() => {
    if (!minTime || !/^\d{1,2}:\d{2}$/.test(minTime)) return -1;
    return toMinutesOfDay(minTime);
  }, [minTime]);

  const [hours, minutes] = useMemo(() => {
    if (value && /^\d{1,2}:\d{2}$/.test(value)) {
      const [h, m] = value.split(":").map(Number);
      return [h, m];
    }
    if (minMinutes >= 0) {
      const nextTotal = Math.min(23 * 60 + 59, minMinutes + 1);
      return [Math.floor(nextTotal / 60), nextTotal % 60];
    }
    return [17, 0];
  }, [value, minMinutes]);

  const period = hours >= 12 ? "PM" : "AM";
  const hour12 = hours % 12 || 12;

  const isBeforeMin = (h24: number, m: number) =>
    minMinutes >= 0 && h24 * 60 + m < minMinutes;

  const updateTime = (newHour24: number, newMin: number) => {
    if (isBeforeMin(newHour24, newMin)) return;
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
            "flex items-center gap-2 px-3 py-1.5 rounded-md border border-slate-200 bg-white text-xs font-medium text-slate-800 shadow-2xs hover:bg-slate-50 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all cursor-pointer dark:bg-slate-900 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/80 text-left w-full",
            className
          )}
        >
          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span
            className={cn(
              "truncate flex-1 font-semibold font-mono",
              !value && "text-slate-400 font-sans font-medium"
            )}
          >
            {value ? formatTimeDisplay(value) : placeholder}
          </span>
        </button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-[296px] p-3.5 shadow-xl rounded-md border border-slate-200/90 dark:border-slate-800 z-50 bg-white dark:bg-slate-900"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
            Quick Preset Times
          </span>
          <span className="text-[11px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-md tabular-nums">
            {value ? formatTimeDisplay(value) : "Not set"}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 mb-3">
          {COMMON_TIME_PRESETS.map((p) => {
            const isSelected = value === p.value;
            const isDisabled = minMinutes >= 0 && toMinutesOfDay(p.value) < minMinutes;
            return (
              <button
                key={p.value}
                type="button"
                disabled={isDisabled}
                onClick={() => {
                  if (isDisabled) return;
                  onChange(p.value);
                  setIsOpen(false);
                }}
                className={cn(
                  "px-2 py-1.5 rounded-md text-xs font-semibold transition-all text-center border focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                  isDisabled
                    ? "bg-slate-50 text-slate-300 border-slate-100 opacity-50 cursor-not-allowed dark:bg-slate-900 dark:text-slate-700 dark:border-slate-800"
                    : isSelected
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs cursor-pointer"
                    : "bg-slate-50 text-slate-700 border-slate-200/70 hover:bg-primary/10 hover:text-primary hover:border-primary/30 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 cursor-pointer"
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Custom Hour / Minute stepper & AM/PM */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
          <div className="text-[10.5px] font-bold text-slate-400 uppercase tracking-wider">
            Custom Time
          </div>

          <div className="flex items-center justify-between gap-1.5">
            {/* Hour Stepper */}
            <div className="flex items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 p-0.5 flex-1 justify-between">
              <button
                type="button"
                onClick={() => handleHourChange(hour12 === 1 ? 12 : hour12 - 1)}
                className="h-7 w-7 rounded-md text-xs font-bold text-slate-600 hover:bg-white hover:text-primary hover:shadow-2xs transition-all cursor-pointer focus:outline-none"
                aria-label="Decrease hour"
              >
                −
              </button>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {hour12}h
              </span>
              <button
                type="button"
                onClick={() => handleHourChange(hour12 === 12 ? 1 : hour12 + 1)}
                className="h-7 w-7 rounded-md text-xs font-bold text-slate-600 hover:bg-white hover:text-primary hover:shadow-2xs transition-all cursor-pointer focus:outline-none"
                aria-label="Increase hour"
              >
                +
              </button>
            </div>

            {/* Minute Stepper (1-minute precision) */}
            <div className="flex items-center gap-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800 p-0.5 flex-1 justify-between">
              <button
                type="button"
                onClick={() => {
                  const prevMin = minutes === 0 ? 59 : minutes - 1;
                  const prevH = minutes === 0 ? (hours === 0 ? 23 : hours - 1) : hours;
                  updateTime(prevH, prevMin);
                }}
                className="h-7 w-7 rounded-md text-xs font-bold text-slate-600 hover:bg-white hover:text-primary hover:shadow-2xs transition-all cursor-pointer focus:outline-none"
                aria-label="Decrease minute"
              >
                −
              </button>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {String(minutes).padStart(2, "0")}m
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextMin = minutes === 59 ? 0 : minutes + 1;
                  const nextH = minutes === 59 ? (hours + 1) % 24 : hours;
                  updateTime(nextH, nextMin);
                }}
                className="h-7 w-7 rounded-md text-xs font-bold text-slate-600 hover:bg-white hover:text-primary hover:shadow-2xs transition-all cursor-pointer focus:outline-none"
                aria-label="Increase minute"
              >
                +
              </button>
            </div>

            {/* AM / PM */}
            <div className="grid grid-cols-2 rounded-md border border-slate-200 overflow-hidden dark:border-slate-700 shrink-0 bg-slate-50/70 dark:bg-slate-800 p-0.5 gap-0.5">
              <button
                type="button"
                onClick={() => handlePeriodToggle("AM")}
                className={cn(
                  "px-2 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-all focus:outline-none",
                  period === "AM"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                )}
              >
                AM
              </button>
              <button
                type="button"
                onClick={() => handlePeriodToggle("PM")}
                className={cn(
                  "px-2 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-all focus:outline-none",
                  period === "PM"
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                )}
              >
                PM
              </button>
            </div>
          </div>

          {/* Minute Pills */}
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 15, 30, 45].map((m) => {
              const isDisabled = isBeforeMin(hours, m);
              return (
                <button
                  key={m}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => updateTime(hours, m)}
                  className={cn(
                    "py-1.5 rounded-md text-[11px] font-bold transition-all tabular-nums border focus:outline-none",
                    isDisabled
                      ? "bg-slate-50 text-slate-300 border-slate-100 opacity-50 cursor-not-allowed dark:bg-slate-900 dark:text-slate-700 dark:border-slate-800"
                      : minutes === m && value
                      ? "bg-primary text-primary-foreground border-primary shadow-2xs cursor-pointer"
                      : "bg-slate-50 text-slate-600 border-slate-200/70 hover:bg-primary/10 hover:text-primary hover:border-primary/30 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 cursor-pointer"
                  )}
                >
                  :{String(m).padStart(2, "0")}
                </button>
              );
            })}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
