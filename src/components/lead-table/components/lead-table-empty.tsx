"use client";

import { Button } from "@/components/ui/button";
import {
  FolderSearch,
  Plus,
  RotateCcw,
  UtensilsCrossed,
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
      <div className="flex flex-col items-center justify-center py-14 px-4 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10 border border-primary/20 text-primary mb-3.5">
          <FolderSearch className="h-5 w-5" />
        </div>
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
          No matching leads found
        </h3>
        <p className="mt-1 text-xs text-slate-500 max-w-sm">
          No leads match your selected date, status, service, or search filters.
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={onReset}
          className="mt-4 gap-1.5 text-xs font-semibold rounded-md cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset All Filters
        </Button>
      </div>
    );
  }

  // Zero State for Home Pipeline (0 Leads in the system)
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-md bg-primary/10 border border-primary/20 text-primary mb-3.5">
        <UtensilsCrossed className="h-5 w-5" />
      </div>
      <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
        No restaurant leads yet
      </h3>
      <p className="mt-1 text-xs text-slate-500 max-w-sm">
        Add your first restaurant lead to start tracking onboarding, follow-ups, and payments.
      </p>
      {onAddLead && (
        <Button
          size="sm"
          onClick={onAddLead}
          className="mt-4 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs px-4 h-9 rounded-md shadow-2xs cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Restaurant Lead</span>
        </Button>
      )}
    </div>
  );
}
