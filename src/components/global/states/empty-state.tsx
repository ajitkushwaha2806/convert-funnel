"use client";

import { cn } from "@/lib/utils";
import { Inbox } from "lucide-react";
import type { ReactNode } from "react";

export interface GlobalEmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  size?: "sm" | "md";
  iconClassName?: string;
  className?: string;
}

export function GlobalEmptyState({
  icon,
  title,
  description,
  action,
  size = "md",
  iconClassName,
  className,
}: GlobalEmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        size === "sm" ? "px-3 py-6" : "px-4 py-12",
        className
      )}
    >
      <div
        className={cn(
          "flex items-center justify-center rounded-sm bg-primary/10 text-primary mb-3",
          size === "sm" ? "size-9" : "size-11",
          iconClassName
        )}
      >
        {icon || <Inbox className={size === "sm" ? "size-4" : "size-5"} />}
      </div>
      <p
        className={cn(
          "font-bold text-slate-800 dark:text-zinc-100",
          size === "sm" ? "text-xs" : "text-sm"
        )}
      >
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-xs text-xs text-slate-400 dark:text-zinc-500">
          {description}
        </p>
      )}
      {action && <div className="mt-3.5">{action}</div>}
    </div>
  );
}

export { GlobalEmptyState as EmptyState };
