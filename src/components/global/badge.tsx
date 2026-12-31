import * as React from "react";
import { cn } from "@/lib/utils";
import { cva, type VariantProps } from "class-variance-authority";

export const globalBadgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-sm border font-semibold whitespace-nowrap transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200",
        success:
          "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300",
        error:
          "bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300",
        warning:
          "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400",
        info:
          "bg-sky-50 dark:bg-sky-950/40 border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300",
        neutral:
          "bg-slate-100 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300",
      },
      size: {
        xs: "px-2 py-1 text-[10.5px]",
        sm: "px-2.5 py-1 text-[11px]",
        md: "px-3 py-1.5 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "sm",
    },
  }
);

export interface GlobalBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof globalBadgeVariants> {
  text?: React.ReactNode;
  icon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  count?: React.ReactNode;
  iconBoxClassName?: string;
}

export function GlobalBadge({
  className,
  variant,
  size,
  text,
  children,
  icon,
  rightIcon,
  count,
  iconBoxClassName,
  ...props
}: GlobalBadgeProps) {
  const label = text ?? children;

  return (
    <span
      className={cn(globalBadgeVariants({ variant, size }), className)}
      {...props}
    >
      {icon &&
        (iconBoxClassName ? (
          <span
            className={cn(
              "inline-flex size-4 shrink-0 items-center justify-center rounded-[3px]",
              iconBoxClassName
            )}
          >
            {icon}
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center">{icon}</span>
        ))}
      {label != null && <span>{label}</span>}
      {count != null && (
        <span className="rounded-full bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-bold leading-none text-slate-700 dark:text-zinc-200">
          {count}
        </span>
      )}
      {rightIcon && (
        <span className="inline-flex shrink-0 items-center">{rightIcon}</span>
      )}
    </span>
  );
}
