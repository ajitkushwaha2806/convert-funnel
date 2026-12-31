"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableColumnConfig } from "@/components/pages/leads/leads.types";
import { SortOrder } from "@/components/pages/leads/leads.types";
import { cn } from "@/lib/utils";

interface LeadTableHeaderCellProps {
  column: TableColumnConfig;
  currentSortBy: string;
  currentSortOrder: SortOrder;
  onSort: (columnKey: string) => void;
}

export function LeadTableHeaderCell({
  column,
  currentSortBy,
  currentSortOrder,
  onSort,
}: LeadTableHeaderCellProps) {
  if (!column.sortable) {
    return <span className="font-medium text-xs text-slate-500 dark:text-zinc-400">{column.label}</span>;
  }

  const isSorted = currentSortBy === column.accessorKey;

  return (
    <button
      type="button"
      onClick={() => onSort(column.accessorKey as string)}
      className={cn(
        "flex items-center gap-1.5 py-1 text-xs font-medium transition-colors cursor-pointer group select-none",
        isSorted ? "text-primary font-semibold" : "text-slate-500 hover:text-primary dark:text-zinc-400 dark:hover:text-primary"
      )}
      title={`Sort by ${column.label}`}
    >
      <span>{column.label}</span>
      <span className="flex items-center justify-center">
        {isSorted ? (
          currentSortOrder === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5 text-primary" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 text-primary" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 opacity-35 group-hover:opacity-100 group-hover:text-primary transition-opacity" />
        )}
      </span>
    </button>
  );
}

