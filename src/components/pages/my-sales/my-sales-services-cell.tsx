"use client";

import { useState } from "react";
import { SERVICES_CONFIG } from "@/constants/lead.constants";
import type { MySalesServicesCellProps } from "./my-sales.types";
import type { ServiceType } from "@/components/pages/leads/leads.types";
import { MY_SALES_COPY, SERVICES_PREVIEW_LIMIT } from "./my-sales.constants";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function ServiceChip({ service, full = false }: { service: ServiceType; full?: boolean }) {
  const cfg = SERVICES_CONFIG[service];
  return (
    <span
      className={`inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10.5px] font-semibold border-0 whitespace-nowrap ${
        cfg?.color || "bg-slate-100 text-slate-700"
      }`}
    >
      {full ? cfg?.label || service : cfg?.short || service}
    </span>
  );
}

export function MySalesServicesCell({ services }: MySalesServicesCellProps) {
  const [open, setOpen] = useState(false);

  if (!services || services.length === 0) {
    return <span className="text-xs text-slate-300">—</span>;
  }

  const visible = services.slice(0, SERVICES_PREVIEW_LIMIT);
  const remaining = services.length - visible.length;

  return (
    <div
      className="flex items-center flex-wrap gap-1"
      onClick={(e) => e.stopPropagation()}
    >
      {visible.map((service) => (
        <ServiceChip key={service} service={service} />
      ))}

      {remaining > 0 && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="inline-flex items-center rounded-sm px-1.5 py-0.5 text-[10.5px] font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-600 dark:bg-zinc-800 dark:hover:bg-zinc-700 dark:text-zinc-300 whitespace-nowrap transition-colors cursor-pointer"
            >
              {MY_SALES_COPY.formatMoreServices(remaining)}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-60 p-2.5 rounded-sm space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              {MY_SALES_COPY.SERVICES_POPOVER_TITLE} ({services.length})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {services.map((service) => (
                <ServiceChip key={service} service={service} full />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}
