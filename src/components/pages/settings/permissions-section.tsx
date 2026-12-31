"use client";

import { GlobalBadge, GlobalButton, SectionHeader } from "@/components/global";
import { SETTINGS_COPY, SETTINGS_FORMATTERS } from "./settings.constants";
import type { PermissionIconKey, PermissionsSectionProps } from "./settings.types";
import { BatteryCharging, Check, ChevronRight, ExternalLink, FileAudio, History, Layers, PhoneCall, ShieldCheck, Smartphone } from "lucide-react";

const PERMISSION_ICON_MAP: Record<PermissionIconKey, typeof PhoneCall> = {
  phoneCall: PhoneCall,
  smartphone: Smartphone,
  history: History,
  fileAudio: FileAudio,
  layers: Layers,
  battery: BatteryCharging,
};

export function PermissionsSection({
  permStatus,
  rows,
  missingCount,
  onRequestAll,
  onOpenAppInfo,
}: PermissionsSectionProps) {
  return (
    <>
      <SectionHeader
        title={SETTINGS_COPY.PERMISSIONS_SECTION}
        bordered
        badge={
          permStatus && (
            <span
              className={`text-[10px] font-semibold ${
                missingCount === 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-amber-600 dark:text-amber-400"
              }`}
            >
              {missingCount === 0
                ? SETTINGS_COPY.PERMISSIONS_ALL_GRANTED
                : SETTINGS_FORMATTERS.pendingPermissions(missingCount)}
            </span>
          )
        }
      />

      <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-950">
        {rows.map((row) => {
          const Icon = PERMISSION_ICON_MAP[row.icon];
          return (
            <button
              key={row.key}
              type="button"
              onClick={row.onTap}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900/60"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${
                    row.granted
                      ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                      : "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                  }`}
                >
                  <Icon className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                    {row.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                    {row.subtitle}
                  </div>
                </div>
              </div>

              {row.granted ? (
                <GlobalBadge
                  size="xs"
                  variant="success"
                  className="shrink-0 border-transparent"
                  icon={<Check className="size-3" />}
                  text={SETTINGS_COPY.PERMISSION_ALLOWED}
                />
              ) : (
                <GlobalBadge
                  size="xs"
                  variant="warning"
                  className="shrink-0 border-transparent"
                  rightIcon={<ChevronRight className="size-3" />}
                  text={SETTINGS_COPY.PERMISSION_ALLOW}
                />
              )}
            </button>
          );
        })}

        <div className="px-4 py-3 flex items-center gap-2 bg-white dark:bg-zinc-950">
          <GlobalButton
            variant="default"
            size="sm"
            className="flex-1 rounded-sm"
            leftIcon={<ShieldCheck className="size-3.5" />}
            text={SETTINGS_COPY.GRANT_ALL_PERMISSIONS}
            action={onRequestAll}
          />
          <GlobalButton
            variant="outline"
            size="sm"
            className="rounded-sm"
            leftIcon={<ExternalLink className="size-3.5" />}
            text={SETTINGS_COPY.APP_INFO}
            action={onOpenAppInfo}
          />
        </div>
      </div>
    </>
  );
}
