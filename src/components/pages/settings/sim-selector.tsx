"use client";

import { Check, Phone } from "lucide-react";
import { SectionHeader } from "@/components/global";
import type { SimSelectorProps } from "./settings.types";
import { SETTINGS_COPY, SETTINGS_FORMATTERS } from "./settings.constants";

export function SimSelector({
  options,
  preferredSimSlot,
  disabled = false,
  onSelect,
}: SimSelectorProps) {
  return (
    <>
      <SectionHeader
        title={SETTINGS_COPY.SIM_SECTION}
        bordered
        badge={
          <span className="text-[11px] font-medium text-slate-400 dark:text-zinc-500">
            {SETTINGS_FORMATTERS.simSlotBadge(preferredSimSlot)}
          </span>
        }
      />

      <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-950">
        {options.map((opt) => {
          const selected = preferredSimSlot === opt.slotIndex;
          return (
            <button
              key={opt.slotIndex}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(opt.slotIndex)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-zinc-900/60"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div
                  className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${
                    selected
                      ? "bg-primary/15 text-primary"
                      : "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400"
                  }`}
                >
                  <Phone className="size-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100 truncate">
                    {opt.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                    {opt.subtitle}
                  </div>
                </div>
              </div>
              <div
                className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                  selected
                    ? "border-primary bg-primary text-white"
                    : "border-slate-300 dark:border-zinc-700"
                }`}
              >
                {selected && <Check className="size-3" strokeWidth={3} />}
              </div>
            </button>
          );
        })}
      </div>
    </>
  );
}
