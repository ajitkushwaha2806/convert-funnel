"use client";

import { GlobalButton, GlobalEmptyState } from "@/components/global";
import { FolderSearch, Plus, RotateCcw, UtensilsCrossed } from "lucide-react";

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
      <GlobalEmptyState
        icon={<FolderSearch className="size-5" />}
        title="No matching leads found"
        description="No leads match your selected date, status, service, or search filters."
        action={
          <GlobalButton
            variant="outline"
            size="sm"
            className="rounded-sm"
            leftIcon={<RotateCcw className="size-3.5" />}
            text="Reset All Filters"
            action={onReset}
          />
        }
      />
    );
  }

  return (
    <GlobalEmptyState
      icon={<UtensilsCrossed className="size-5" />}
      title="No restaurant leads yet"
      description="Add your first restaurant lead to start tracking onboarding, follow-ups, and payments."
      action={
        onAddLead ? (
          <GlobalButton
            variant="default"
            size="sm"
            className="rounded-sm h-9 px-4"
            leftIcon={<Plus className="size-3.5" />}
            text="Add Restaurant Lead"
            action={onAddLead}
          />
        ) : undefined
      }
    />
  );
}
