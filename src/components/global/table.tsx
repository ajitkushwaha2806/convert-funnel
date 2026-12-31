"use client";

import { Fragment, type ReactNode } from "react";
import { Inbox, Search, X } from "lucide-react";
import type { PaginationMeta } from "@/components/pages/leads/leads.types";
import { GlobalLoader } from "./loader";
import { LeadTablePagination } from "./pagination";
import { GlobalTabs, type GlobalTabItem } from "./tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface GlobalTableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  headerClassName?: string;
  cellClassName?: string;
  render: (row: T) => ReactNode;
}

export interface GlobalTableSearchConfig {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}

export interface GlobalTableTabsConfig {
  items: GlobalTabItem[];
  activeId: string;
  onChange: (id: string) => void;
}

export interface GlobalTableEmptyStateConfig {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}

export interface GlobalTablePaginationConfig {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  isLoading?: boolean;
  pageSizeOptions?: readonly number[];
}

export interface GlobalTableProps<T> {
  data: T[];
  columns: GlobalTableColumn<T>[];
  getRowKey: (row: T) => string;
  renderMobileCard?: (row: T) => ReactNode;
  onRowClick?: (row: T) => void;
  expandedRowKey?: string | null;
  renderExpandedRow?: (row: T) => ReactNode;
  search?: GlobalTableSearchConfig;
  filterActions?: ReactNode;
  topSlot?: ReactNode;
  tabs?: GlobalTableTabsConfig;
  isLoading?: boolean;
  loadingRows?: number;
  emptyState: GlobalTableEmptyStateConfig;
  pagination?: GlobalTablePaginationConfig;
}

const ALIGN_CLASS_MAP = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export function GlobalTable<T>({
  data,
  columns,
  getRowKey,
  renderMobileCard,
  onRowClick,
  expandedRowKey,
  renderExpandedRow,
  search,
  filterActions,
  topSlot,
  tabs,
  isLoading = false,
  loadingRows = 4,
  emptyState,
  pagination,
}: GlobalTableProps<T>) {
  const showToolbar = Boolean(search || filterActions);

  return (
    <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 overflow-hidden">
      {showToolbar && (
        <div className="px-3 py-2.5 sm:px-3.5 sm:py-3 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-1.5 sm:gap-2 bg-white dark:bg-zinc-950">
          {search ? (
            <div className="relative flex-1 min-w-0 sm:max-w-xs">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search.value}
                onChange={(e) => search.onChange(e.target.value)}
                placeholder={search.placeholder || "Search..."}
                className="w-full h-9 pl-8.5 pr-8 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-primary"
              />
              {search.value && (
                <button
                  type="button"
                  onClick={() => search.onChange("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          {filterActions && (
            <div className="flex items-center gap-1.5 shrink-0">
              {filterActions}
            </div>
          )}
        </div>
      )}

      {topSlot}

      {tabs && (
        <GlobalTabs
          items={tabs.items}
          activeId={tabs.activeId}
          onChange={tabs.onChange}
          className="rounded-none border-0 border-y border-slate-100 dark:border-zinc-800 shadow-none bg-slate-50/70 dark:bg-zinc-900/40 px-3 py-2"
        />
      )}

      {isLoading ? (
        <GlobalLoader variant="section" rows={loadingRows} />
      ) : data.length === 0 ? (
        <div className="px-4 py-12 flex flex-col items-center justify-center text-center bg-white dark:bg-zinc-950">
          <div className="flex size-11 items-center justify-center rounded-sm bg-primary/10 text-primary mb-3">
            {emptyState.icon || <Inbox className="size-5" />}
          </div>
          <p className="text-sm font-bold text-slate-800 dark:text-zinc-100">
            {emptyState.title}
          </p>
          {emptyState.description && (
            <p className="mt-1 max-w-xs text-xs text-slate-400 dark:text-zinc-500">
              {emptyState.description}
            </p>
          )}
          {emptyState.action && <div className="mt-3.5">{emptyState.action}</div>}
        </div>
      ) : (
        <>
          {renderMobileCard && (
            <div className="md:hidden p-2.5 space-y-2.5 bg-white dark:bg-zinc-950">
              {data.map((row) => (
                <div key={getRowKey(row)}>{renderMobileCard(row)}</div>
              ))}
            </div>
          )}

          <div
            className={`${
              renderMobileCard ? "hidden md:block" : "block"
            } relative w-full overflow-x-auto`}
          >
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/70 dark:bg-zinc-900/50 hover:bg-slate-50/70">
                  {columns.map((col) => (
                    <TableHead
                      key={col.key}
                      className={`text-[11px] font-bold uppercase tracking-wider text-slate-500 ${
                        ALIGN_CLASS_MAP[col.align || "left"]
                      } ${col.headerClassName || ""}`}
                    >
                      {col.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((row) => {
                  const rowKey = getRowKey(row);
                  const isExpanded = Boolean(
                    renderExpandedRow && expandedRowKey === rowKey
                  );
                  return (
                    <Fragment key={rowKey}>
                      <TableRow
                        onClick={onRowClick ? () => onRowClick(row) : undefined}
                        className={`hover:bg-slate-50/60 dark:hover:bg-zinc-900/40 ${
                          onRowClick ? "cursor-pointer" : ""
                        } ${isExpanded ? "bg-slate-50/80 dark:bg-zinc-900/50 border-b-0" : ""}`}
                      >
                        {columns.map((col) => (
                          <TableCell
                            key={col.key}
                            className={`${ALIGN_CLASS_MAP[col.align || "left"]} ${
                              col.cellClassName || ""
                            }`}
                          >
                            {col.render(row)}
                          </TableCell>
                        ))}
                      </TableRow>
                      {isExpanded && renderExpandedRow && (
                        <TableRow className="hover:bg-transparent bg-slate-50/50 dark:bg-zinc-900/30">
                          <TableCell
                            colSpan={columns.length}
                            className="p-0 border-t-0 border-b border-slate-200/80 dark:border-zinc-800"
                          >
                            {renderExpandedRow(row)}
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {pagination && (
        <LeadTablePagination
          pagination={pagination.meta}
          onPageChange={pagination.onPageChange}
          onPageSizeChange={pagination.onPageSizeChange}
          isLoading={Boolean(pagination.isLoading)}
          pageSizeOptions={pagination.pageSizeOptions}
        />
      )}
    </div>
  );
}
