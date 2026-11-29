"use client";

import { Button } from "@/components/ui/button";
import {
  Building2,
  ChefHat,
  FolderSearch,
  Plus,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
  Zap,
} from "lucide-react";

interface LeadTableEmptyProps {
  hasFilters: boolean;
  onReset: () => void;
  onAddLead?: () => void;
}

export function LeadTableEmpty({
  hasFilters,
  onReset,
  onAddLead,
}: LeadTableEmptyProps) {
  if (hasFilters) {
    return (
      <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-500 mb-4 dark:bg-slate-800 dark:text-slate-400">
          <FolderSearch className="h-7 w-7" />
        </div>
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
          No matching leads found
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-sm">
          No leads match your selected date, status, service, or search filters.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="mt-4 gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All Filters
        </Button>
      </div>
    );
  }

  // Zero State for Home Pipeline (0 Leads in the system)
  return (
    <div className="py-14 px-4 sm:px-8 text-center max-w-2xl mx-auto space-y-6">
      {/* Icon Badge */}
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 shadow-2xs">
        <UtensilsCrossed className="h-7 w-7" />
      </div>

      {/* Main Title */}
      <div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
          No restaurant leads in pipeline yet
        </h3>
        <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
          Add your first restaurant to start tracking onboarding status, follow-up calls, FSSAI licenses, and payment schedules.
        </p>
      </div>

      {/* Action Button */}
      {onAddLead && (
        <div className="flex items-center justify-center">
          <Button
            size="lg"
            onClick={onAddLead}
            className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-600/20 px-6 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Restaurant Lead</span>
          </Button>
        </div>
      )}

      {/* Services Supported Preview */}
      <div className="pt-6 border-t border-slate-200/80 dark:border-slate-800 text-left">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 text-center">
          Services You Can Offer & Track
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40 flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300">
              <ChefHat className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Swiggy & Zomato Onboarding</div>
              <div className="text-[11px] text-slate-400 truncate">Partner portal setup & menu launch</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40 flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/50 dark:text-sky-300">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Menu Setup & Photos</div>
              <div className="text-[11px] text-slate-400 truncate">Cataloging & high-converting items</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40 flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-300">
              <Building2 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">FSSAI License Registration</div>
              <div className="text-[11px] text-slate-400 truncate">Compliance, docs & certificate</div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40 flex items-center gap-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/50 dark:text-purple-300">
              <Zap className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">Account Handling & Growth</div>
              <div className="text-[11px] text-slate-400 truncate">Ads, discounts & daily order growth</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
