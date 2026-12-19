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
    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 sm:px-4 sm:py-3 border-t border-slate-200/80 bg-slate-50/50 text-xs dark:bg-slate-900/40 dark:border-slate-800 overflow-x-auto scrollbar-none">
      {/* Left: Record summary & Per page */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="text-xs text-muted-foreground whitespace-nowrap">
          Showing{" "}
          <span className="font-semibold text-foreground">{startRecord}</span>–
          <span className="font-semibold text-foreground">{endRecord}</span> of{" "}
          <span className="font-semibold text-foreground">{totalCount}</span>
        </div>

        <div className="h-3.5 w-px bg-slate-200 dark:bg-zinc-700" />

        <div className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground whitespace-nowrap hidden sm:inline">
            Rows per page
          </span>
          <Select
            value={String(pageSize)}
            onValueChange={(val) => onPageSizeChange(Number(val))}
            disabled={isLoading}
          >
            <SelectTrigger className="h-7 sm:h-8 w-16 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent align="end">
              {PAGE_SIZE_OPTIONS.map((size: number) => (
                <SelectItem key={size} value={String(size)}>
                  {size}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Right: < 1 2 3 4 5 > */}
      <div className="flex items-center gap-1 shrink-0">
        <Button
          variant="outline"
          size="icon"
          onClick={() => onPageChange(page - 1)}
          disabled={!hasPreviousPage || isLoading}
          className="h-7 w-7 sm:h-8 sm:w-8 cursor-pointer"
          title="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        {getPageNumbers().map((p, idx) =>
          p === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 text-xs text-muted-foreground select-none"
            >
              ...
            </span>
          ) : (
            <Button
              key={`page-${p}`}
              variant={p === page ? "default" : "outline"}
              size="icon"
              onClick={() => onPageChange(p)}
              disabled={isLoading}
              className="h-7 w-7 sm:h-8 sm:w-8 text-xs cursor-pointer"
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
          className="h-7 w-7 sm:h-8 sm:w-8 cursor-pointer"
          title="Next page"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

