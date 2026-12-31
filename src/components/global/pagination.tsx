"use client";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PaginationMeta } from "@/components/pages/leads/leads.types";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

const DEFAULT_PAGE_SIZE_OPTIONS = [10, 20, 50, 100] as const;

interface LeadTablePaginationProps {
  pagination: PaginationMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isLoading: boolean;
  pageSizeOptions?: readonly number[];
}

export function LeadTablePagination({
  pagination,
  onPageChange,
  onPageSizeChange,
  isLoading,
  pageSizeOptions = DEFAULT_PAGE_SIZE_OPTIONS,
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
    <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs">
      {/* Left: Record summary (desktop only) & Per page */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden sm:block text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap tabular-nums">
          Showing{" "}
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
            {pageSizeOptions.map((size: number) => (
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

        <span className="sm:hidden px-2 text-xs font-semibold text-slate-700 dark:text-zinc-200 tabular-nums whitespace-nowrap">
          {page} / {Math.max(1, totalPages)}
        </span>

        <div className="hidden sm:flex items-center gap-1">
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
        </div>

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

