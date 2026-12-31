import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

export interface SectionHeaderProps {
  title: string;
  badge?: ReactNode;
  bordered?: boolean;
  className?: string;
}

export function SectionHeader({
  title,
  badge,
  bordered = false,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        "px-4 pt-3 pb-2 flex items-center justify-between gap-2 bg-slate-50/60 dark:bg-zinc-900/40",
        bordered && "border-t border-slate-100 dark:border-zinc-800 pt-3.5",
        className
      )}
    >
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
        {title}
      </span>
      {badge}
    </div>
  );
}
