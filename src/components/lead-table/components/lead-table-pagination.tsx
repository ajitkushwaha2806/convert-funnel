"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PAGE_SIZE_OPTIONS } from "../constants/lead-table.constants";
import { PaginationMeta } from "@/types/lead";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

interface LeadTablePaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isLoading: boolean;
}

export function LeadTablePagination({
  pagination,
  onPageChange,
  onPageSizeChange,
  isLoading,
}: LeadTablePaginationProps) {
  const { page, pageSize, totalCount, totalPages, hasNextPage, hasPreviousPage } =
    pagination;

  const startRecord = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRecord = Math.min(page * pageSize, totalCount);

  // Generate page numbers with ellipsis
  const getPageNumbers = () => {
    const pages: (number | "ellipsis")[] = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (page > 3) pages.push("ellipsis");

      const start = Math.max(2, page - 1);
      const end = Math.min(totalPages - 1, page + 1);

      for (let i = start; i <= end; i++) {
        pages.push(i);
      }

      if (page < totalPages - 2) pages.push("ellipsis");
      pages.push(totalPages);
    }
    return pages;
  };

  return (
    <div className="flex items-center justify-between gap-2 px-3.5 py-3 sm:px-4 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs overflow-x-auto scrollbar-none">
      {/* Left: Record summary & Per page */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap tabular-nums">
          <span className="hidden sm:inline">Showing </span>
          <span className="font-semibold text-slate-900 dark:text-zinc-100">
            {startRecord}–{endRecord}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-900 dark:text-zinc-100">
            {totalCount}
          </span>
        </div>

        <Select
          value={String(pageSize)}
          onValueChange={(val) => onPageSizeChange(Number(val))}
          disabled={isLoading}
        >
          <SelectTrigger className="h-8 w-auto min-w-[68px] gap-1 px-2.5 text-xs font-medium rounded-sm bg-slate-50/80 dark:bg-zinc-800/70 border-slate-200/80 dark:border-zinc-700">
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="start">
            {PAGE_SIZE_OPTIONS.map((size: number) => (
              <SelectItem key={size} value={String(size)} className="text-xs">
                {size} / page
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Right: < 1 2 3 ... > */}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPreviousPage || isLoading}
          className="h-8 w-8 rounded-sm border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-900 cursor-pointer"
          title="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {getPageNumbers().map((p, idx) =>
          p === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 text-xs text-slate-400 select-none"
            >
              …
            </span>
          ) : (
            <Button
              key={`page-${p}`}
              variant={p === page ? "default" : "outline"}
              size="icon"
              onClick={() => onPageChange(p)}
              disabled={isLoading}
              className={`h-8 w-8 rounded-sm text-xs font-semibold tabular-nums cursor-pointer ${
                p === page
                  ? "bg-primary text-primary-foreground shadow-2xs"
                  : "border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300"
              }`}
            >
              {p}
            </Button>
          )
        )}

        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page + 1)}
          disabled={!hasNextPage || isLoading}
          className="h-8 w-8 rounded-sm border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-900 cursor-pointer"
          title="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

