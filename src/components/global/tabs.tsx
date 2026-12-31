"use client";

import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface GlobalTabItem {
  id: string;
  label: string;
  icon?: ReactNode;
  iconBoxClassName?: string;
  badge?: ReactNode;
  disabled?: boolean;
}

export interface GlobalTabsProps {
  items: GlobalTabItem[];
  activeId: string;
  onChange: (id: string) => void;
  rightContent?: ReactNode;
  className?: string;
}

export function GlobalTabs({
  items,
  activeId,
  onChange,
  rightContent,
  className,
}: GlobalTabsProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-zinc-950 p-2 rounded-sm border border-slate-200/80 dark:border-zinc-800 shadow-sm",
        className
      )}
    >
      <div
        role="tablist"
        className="flex items-center gap-2 overflow-x-auto min-w-0 flex-1"
      >
        {items.map((item) => {
          const isActive = item.id === activeId;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              disabled={item.disabled}
              onClick={() => onChange(item.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-2 rounded-sm border px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30",
                isActive
                  ? "bg-primary text-white border-primary shadow-sm"
                  : "bg-white dark:bg-zinc-950 text-slate-700 dark:text-zinc-200 border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-900/60",
                item.disabled && "opacity-50 pointer-events-none"
              )}
            >
              {item.icon &&
                (item.iconBoxClassName ? (
                  <span
                    className={cn(
                      "inline-flex size-5 shrink-0 items-center justify-center rounded-sm text-white",
                      item.iconBoxClassName
                    )}
                  >
                    {item.icon}
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center">
                    {item.icon}
                  </span>
                ))}
              <span>{item.label}</span>
              {item.badge != null && (
                <span
                  className={cn(
                    "rounded-sm px-1.5 py-0.5 text-[11px] font-bold leading-none",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300"
                  )}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {rightContent && (
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {rightContent}
        </div>
      )}
    </div>
  );
}
