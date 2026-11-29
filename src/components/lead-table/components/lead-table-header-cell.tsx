"use client";

import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { TableColumnConfig } from "@/types/lead";
import { SortOrder } from "@/types/lead";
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
    return <span className="font-bold text-[11px] tracking-wider uppercase text-slate-500 dark:text-slate-400">{column.label}</span>;
  }

  const isSorted = currentSortBy === column.accessorKey;

  return (
    <button
      type="button"
      onClick={() => onSort(column.accessorKey as string)}
      className={cn(
        "flex items-center gap-1.5 py-1 text-[11px] font-bold tracking-wider uppercase transition-colors cursor-pointer group select-none",
        isSorted ? "text-indigo-600 dark:text-indigo-400" : "text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
      )}
      title={`Sort by ${column.label}`}
    >
      <span>{column.label}</span>
      <span className="flex items-center justify-center">
        {isSorted ? (
          currentSortOrder === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <ArrowDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
          )
        ) : (
          <ArrowUpDown className="h-3.5 w-3.5 opacity-30 group-hover:opacity-100 group-hover:text-indigo-600 transition-opacity" />
        )}
      </span>
    </button>
  );
}

