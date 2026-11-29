/**
 * Date and Time Formatting Helpers
 */

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(d);
  } catch {
    return "—";
  }
}

export function formatTime(dateStr?: string | null): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat("en-IN", {
      hour: "numeric",
      minute: "numeric",
      hour12: true,
    }).format(d);
  } catch {
    return "";
  }
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return "—";
  return `${formatDate(dateStr)} at ${formatTime(dateStr)}`;
}

export function getDueDateStatus(dueDateStr?: string): {
  text: string;
  isUrgent: boolean;
  isPast: boolean;
  isToday: boolean;
  timeText?: string;
} {
  if (!dueDateStr) {
    return { text: "Not scheduled", isUrgent: false, isPast: false, isToday: false };
  }

  const now = new Date();
  const due = new Date(dueDateStr);
  const timeStr = formatTime(dueDateStr);

  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const dueMid = new Date(due.getFullYear(), due.getMonth(), due.getDate(), 0, 0, 0, 0);

  const diffDays = Math.round((dueMid.getTime() - todayMid.getTime()) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      text: `Overdue by ${Math.abs(diffDays)}d (${formatDate(dueDateStr)}${timeStr ? ` at ${timeStr}` : ""})`,
      isUrgent: true,
      isPast: true,
      isToday: false,
      timeText: timeStr,
    };
  } else if (diffDays === 0) {
    const isPastTime = due.getTime() < now.getTime();
    return {
      text: isPastTime
        ? `Overdue today (${timeStr || "Today"})`
        : `Follow-up Today (${timeStr || "Today"})`,
      isUrgent: true,
      isPast: isPastTime,
      isToday: true,
      timeText: timeStr,
    };
  } else if (diffDays === 1) {
    return {
      text: `Tomorrow (${timeStr || formatDate(dueDateStr)})`,
      isUrgent: true,
      isPast: false,
      isToday: false,
      timeText: timeStr,
    };
  } else {
    return {
      text: `${formatDate(dueDateStr)}${timeStr ? ` at ${timeStr}` : ""}`,
      isUrgent: false,
      isPast: false,
      isToday: false,
      timeText: timeStr,
    };
  }
}

