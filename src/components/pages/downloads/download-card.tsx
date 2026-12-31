"use client";

import { cn } from "@/lib/utils";
import { Download } from "lucide-react";
import { getDownloadItemIcon } from "./downloads.helper";
import type { DownloadCardProps } from "./downloads.types";
import { GlobalBadge, GlobalButton } from "@/components/global";

export function DownloadCard({ item }: DownloadCardProps) {
  return (
    <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-2.5 shadow-sm flex flex-col justify-between gap-2.5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-sm",
                item.iconBoxClassName
              )}
            >
              {getDownloadItemIcon(item.icon)}
            </div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
              {item.title}
            </h2>
          </div>

          <GlobalBadge size="xs" variant="neutral" text={item.badgeText} />
        </div>

        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
          {item.description}
        </p>
      </div>

      <GlobalButton
        fullWidth
        variant={item.buttonVariant}
        size="default"
        className="rounded-sm"
        href={item.href}
        download={item.fileName}
        leftIcon={<Download className="size-4" />}
        text={item.buttonText}
      />
    </div>
  );
}
