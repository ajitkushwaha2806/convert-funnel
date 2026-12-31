"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface SwitchRowProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  checked: boolean;
  disabled?: boolean;
  onToggle: (nextValue: boolean) => void;
  className?: string;
}

export function SwitchRow({
  icon,
  title,
  subtitle,
  checked,
  disabled = false,
  onToggle,
  className,
}: SwitchRowProps) {
  return (
    <div
      className={cn(
        "flex items-center justify-between gap-3 px-4 py-3.5 bg-white dark:bg-zinc-950 border-b border-slate-100 dark:border-zinc-800/80 last:border-b-0",
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {icon && (
          <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
            {title}
          </div>
          {subtitle && (
            <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
              {subtitle}
            </div>
          )}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onToggle(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none",
          checked ? "bg-primary" : "bg-slate-200 dark:bg-zinc-700",
          disabled && "opacity-60 cursor-not-allowed"
        )}
      >
        <span
          className={cn(
            "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition duration-200",
            checked ? "translate-x-5" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}
