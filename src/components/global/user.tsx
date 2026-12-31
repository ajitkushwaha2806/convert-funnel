"use client";

import { cn } from "@/lib/utils";
import { useState } from "react";

const AVATAR_SIZE_CLASSES = {
  xs: "size-5 text-[9px]",
  sm: "size-7 text-[10px]",
  md: "size-8 text-[11px]",
} as const;

const NAME_SIZE_CLASSES = {
  xs: "text-[11px]",
  sm: "text-xs",
  md: "text-xs",
} as const;

function computeInitials(name: string, fallback?: string): string {
  if (fallback && fallback.trim()) {
    return fallback.trim().slice(0, 2).toUpperCase();
  }
  const clean = String(name || "").trim();
  if (!clean) return "U";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export interface GlobalUserProps {
  name: string;
  avatar?: string;
  initials?: string;
  subtitle?: string;
  size?: keyof typeof AVATAR_SIZE_CLASSES;
  variant?: "inline" | "pill";
  className?: string;
}

export function GlobalUser({
  name,
  avatar,
  initials,
  subtitle,
  size = "sm",
  variant = "inline",
  className,
}: GlobalUserProps) {
  const [imgError, setImgError] = useState(false);
  const resolvedInitials = computeInitials(name, initials);
  const showImage = Boolean(avatar && !imgError);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 min-w-0",
        variant === "pill" &&
          "rounded-sm bg-white dark:bg-zinc-900 pl-1.5 pr-2.5 py-1 shadow-xs",
        className
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-sm overflow-hidden bg-primary/10 text-primary font-bold select-none",
          AVATAR_SIZE_CLASSES[size]
        )}
      >
        {showImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt={name}
            onError={() => setImgError(true)}
            className="size-full object-cover"
          />
        ) : (
          <span>{resolvedInitials}</span>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div
          className={cn(
            "font-semibold text-slate-800 dark:text-zinc-200 truncate leading-tight",
            NAME_SIZE_CLASSES[size]
          )}
        >
          {name}
        </div>
        {subtitle && (
          <div className="text-[10.5px] text-slate-400 dark:text-zinc-500 truncate leading-tight mt-0.5">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
