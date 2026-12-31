"use client";

import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

export const globalLoaderVariants = cva(
  "flex flex-col items-center justify-center select-none",
  {
    variants: {
      variant: {
        inline: "py-6 gap-2.5",
        section: "w-full min-h-[160px] p-4 gap-3",
        fullscreen:
          "fixed inset-0 z-50 bg-white/85 dark:bg-zinc-950/85 backdrop-blur-xs gap-3",
      },
    },
    defaultVariants: {
      variant: "section",
    },
  }
);

const SPINNER_SIZE = {
  sm: "size-5 border-2",
  md: "size-7 border-[2.5px]",
  lg: "size-9 border-[3px]",
} as const;

export interface GlobalLoaderProps
  extends VariantProps<typeof globalLoaderVariants> {
  size?: keyof typeof SPINNER_SIZE;
  label?: string;
  rows?: number;
  hideLogo?: boolean;
  layout?: "list" | "grid";
  className?: string;
}

export function GlobalLoader({
  variant = "section",
  size = "md",
  label,
  rows = 0,
  layout = "list",
  className,
}: GlobalLoaderProps) {
  const showSkeleton = variant === "section" && rows > 0;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(globalLoaderVariants({ variant }), className)}
    >
      {!showSkeleton && (
        <span
          aria-hidden="true"
          className={cn(
            "rounded-full border-primary/20 border-t-primary animate-spin",
            SPINNER_SIZE[size]
          )}
        />
      )}

      {showSkeleton && layout === "grid" && (
        <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-3">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-3.5 space-y-3 animate-pulse"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-36 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
                  <div className="flex gap-1.5">
                    <div className="h-5 w-24 rounded-sm bg-slate-200/70 dark:bg-zinc-800" />
                    <div className="h-5 w-20 rounded-sm bg-slate-200/70 dark:bg-zinc-800" />
                  </div>
                </div>
                <div className="h-5 w-14 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
              </div>
              <div className="flex gap-1.5">
                <div className="h-6 w-24 rounded-sm bg-slate-200/70 dark:bg-zinc-800" />
                <div className="h-6 w-20 rounded-sm bg-slate-200/70 dark:bg-zinc-800" />
              </div>
              <div className="pt-2.5 border-t border-slate-200/70 dark:border-zinc-800 flex items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  <div className="h-8 w-24 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
                  <div className="h-8 w-16 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
                  <div className="h-8 w-16 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
                </div>
                <div className="size-8 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
              </div>
            </div>
          ))}
        </div>
      )}

      {showSkeleton && layout === "list" && (
        <div className="w-full space-y-2.5">
          {Array.from({ length: rows }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-3 rounded-sm bg-slate-50 dark:bg-zinc-900/50 px-3 py-3 animate-pulse"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="size-8 shrink-0 rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
                <div className="h-3.5 w-40 max-w-full rounded-sm bg-slate-200/80 dark:bg-zinc-800" />
              </div>
              <div className="h-5 w-10 shrink-0 rounded-full bg-slate-200/80 dark:bg-zinc-800" />
            </div>
          ))}
        </div>
      )}

      {label && (
        <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
          {label}
        </span>
      )}
    </div>
  );
}
