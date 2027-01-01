"use client";

import { useMemo } from "react";
import { useMySalesPage } from "./use-my-sales-page";
import { MySalesKpiCards } from "./my-sales-kpi-cards";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import { buildWhatsAppUrl, getMySalesRowClassName } from "./my-sales.helper";
import { MySalesServicesCell } from "./my-sales-services-cell";
import { MySalesPaymentSheet } from "./my-sales-payment-sheet";
import type { CustomerLifecycleStatus, MySalesCustomerItem } from "@/components/pages/leads/leads.types";
import { DateStripBar, GlobalBadge, GlobalButton, GlobalTable, type GlobalTabItem, type GlobalTableColumn } from "@/components/global";
import { AlertCircle, CheckCircle2, Circle, MessageCircle, Pencil, PhoneOff, RefreshCw, RotateCcw, TrendingUp, UserCheck, UserMinus, UserX } from "lucide-react";
import { CUSTOMER_STATUS_META, MY_SALES_COPY, PAYMENT_STATUS_META, formatCurrencyINR, formatSalesDate, formatSalesDateTime } from "./my-sales.constants";

export function MySalesView() {
  const {
    activeOrgId,
    permissions,
    canEditLeads,
    timeRange,
    search,
    selectedService,
    selectedCustomerStatus,
    statusCounts,
    hasLocalFilters,
    summary,
    serviceBreakdown,
    availableDates,
    pagedItems,
    pagination,
    isLoading,
    isFetching,
    error,
    toast,
    editingCustomer,
    setEditingCustomer,
    isSavingPayment,
    togglingWorkDoneId,
    handleTimeRangeChange,
    handleServiceSelect,
    handleCustomerStatusSelect,
    handleSearchChange,
    handlePageSizeChange,
    setPage,
    resetFilters,
    handleSavePayment,
    handleSaveSales,
    handleToggleWorkDone,
    refetch,
  } = useMySalesPage();

  const lifecycleTabs = useMemo<GlobalTabItem[]>(
    () => [
      { id: "all", label: "All", badge: statusCounts.all },
      { id: "active", label: "Active", icon: <UserCheck className="size-3.5" />, badge: statusCounts.active },
      { id: "completed", label: "Completed", icon: <CheckCircle2 className="size-3.5" />, badge: statusCounts.completed },
      { id: "inactive", label: "Inactive", icon: <UserMinus className="size-3.5" />, badge: statusCounts.inactive },
      { id: "not_responding", label: "No Response", icon: <PhoneOff className="size-3.5" />, badge: statusCounts.not_responding },
      { id: "dropped_off", label: "Dropped Off", icon: <UserX className="size-3.5" />, badge: statusCounts.dropped_off },
    ],
    [statusCounts]
  );

  const columns = useMemo<GlobalTableColumn<MySalesCustomerItem>[]>(
    () => [
      {
        key: "customer",
        header: MY_SALES_COPY.COL_CUSTOMER,
        cellClassName: "py-2",
        render: (item) => (
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                {item.restaurantName}
              </span>
              {(item.sales?.length ?? 0) > 1 && (
                <GlobalBadge
                  size="xs"
                  variant="info"
                  className="border-0 shrink-0 tabular-nums"
                  text={`${item.sales!.length} sales`}
                />
              )}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400 truncate mt-0.5 flex items-center gap-1.5 flex-nowrap">
              <span className="truncate">{item.name}</span>
              {item.phone && (
                <>
                  <span className="text-slate-300 dark:text-zinc-600">·</span>
                  <span className="font-mono text-[10.5px] text-slate-400 dark:text-zinc-500 shrink-0">
                    {item.phone}
                  </span>
                </>
              )}
            </div>
          </div>
        ),
      },
      {
        key: "services",
        header: MY_SALES_COPY.COL_SERVICES,
        cellClassName: "py-2",
        render: (item) => <MySalesServicesCell services={item.services} />,
      },
      {
        key: "deal",
        header: MY_SALES_COPY.COL_DEAL,
        align: "right",
        cellClassName: "py-2",
        render: (item) => (
          <div className="leading-tight tabular-nums whitespace-nowrap">
            <div className="text-xs font-extrabold text-slate-900 dark:text-zinc-100">
              {formatCurrencyINR(item.dealAmount)}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 mt-0.5">
              <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {formatCurrencyINR(item.receivedAmount)}
              </span>
              {item.pendingAmount > 0 && (
                <>
                  {" · "}
                  <span className="text-amber-600 dark:text-amber-400 font-semibold">
                    {formatCurrencyINR(item.pendingAmount)} due
                  </span>
                </>
              )}
            </div>
          </div>
        ),
      },
      {
        key: "status",
        header: MY_SALES_COPY.COL_STATUS,
        cellClassName: "py-2",
        render: (item) => {
          const meta = PAYMENT_STATUS_META[item.paymentStatus] ?? PAYMENT_STATUS_META.unpaid;
          const totalServices = item.services.length;
          const doneServices = item.completedServices?.length ?? (item.workDone ? totalServices : 0);
          const lifecycle = item.customerStatus || "active";
          const lifecycleMeta = CUSTOMER_STATUS_META[lifecycle];
          if (!permissions.canView) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        You do not have permission to view My Sales.
      </div>
    );
  }

  return (
            <div className="flex items-center gap-1.5 flex-wrap">
              <GlobalBadge
                size="xs"
                variant={meta.variant}
                className="border-0"
                text={meta.label}
              />
              {lifecycle !== "active" && lifecycle !== "completed" && (
                <HoverTooltip
                  label={item.customerStatusNote || lifecycleMeta.label}
                >
                  <span>
                    <GlobalBadge
                      size="xs"
                      variant={lifecycleMeta.variant}
                      className="border-0"
                      text={lifecycleMeta.label}
                    />
                  </span>
                </HoverTooltip>
              )}
              {item.workDone ? (
                <GlobalBadge
                  size="xs"
                  variant="success"
                  className="border-0"
                  icon={<CheckCircle2 className="size-3" />}
                  text={MY_SALES_COPY.WORK_DONE}
                />
              ) : totalServices > 0 && doneServices > 0 ? (
                <GlobalBadge
                  size="xs"
                  variant="info"
                  className="border-0 tabular-nums"
                  text={`${doneServices}/${totalServices} done`}
                />
              ) : null}
            </div>
          );
        },
      },
      {
        key: "convertedAt",
        header: MY_SALES_COPY.COL_CONVERTED,
        align: "right",
        cellClassName: "py-2 text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap tabular-nums",
        render: (item) => (
          <div className="leading-tight">
            <div className="font-medium text-slate-700 dark:text-zinc-300">
              {formatSalesDate(item.convertedAt)}
            </div>
            {item.paymentDueDate && item.pendingAmount > 0 && (
              <div className="text-[10px] text-amber-600 dark:text-amber-400 mt-0.5">
                Due {formatSalesDate(item.paymentDueDate)}
              </div>
            )}
          </div>
        ),
      },
      {
        key: "actions",
        header: MY_SALES_COPY.COL_ACTIONS,
        align: "right" as const,
        cellClassName: "py-2",
        render: (item: MySalesCustomerItem) => {
          const isToggling = togglingWorkDoneId === item.id;
          const waUrl = buildWhatsAppUrl(item.phone);
          if (!permissions.canView) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        You do not have permission to view My Sales.
      </div>
    );
  }

  return (
            <div className="inline-flex items-center gap-1 whitespace-nowrap">
              {waUrl && (
                <HoverTooltip label="Open WhatsApp chat">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open WhatsApp chat"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex h-7 w-7 items-center justify-center rounded-sm bg-emerald-50 text-emerald-600 hover:bg-emerald-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/50 dark:bg-emerald-950/50 dark:text-emerald-400 dark:hover:bg-emerald-900/50 transition-colors"
                  >
                    <MessageCircle className="size-3.5" />
                  </a>
                </HoverTooltip>
              )}
              {permissions.canMarkWork && (
                <HoverTooltip
                  label={item.workDone ? "Mark as work pending" : "Mark as work done"}
                >
                  <span>
                    <GlobalButton
                      variant="outline"
                      size="icon"
                      className={`h-7 w-7 rounded-sm border-0 ${
                        item.workDone
                          ? "bg-emerald-100/80 text-emerald-700 hover:bg-emerald-200/70 dark:bg-emerald-950/50 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700 dark:bg-zinc-800 dark:text-zinc-300"
                      }`}
                      leftIcon={
                        item.workDone ? (
                          <CheckCircle2 className="size-3.5" />
                        ) : (
                          <Circle className="size-3.5" />
                        )
                      }
                      loading={isToggling}
                      disabled={isToggling}
                      aria-label={item.workDone ? MY_SALES_COPY.BTN_DONE : MY_SALES_COPY.BTN_MARK_DONE}
                      action={() => handleToggleWorkDone(item)}
                    />
                  </span>
                </HoverTooltip>
              )}
              <HoverTooltip label={canEditLeads ? "Manage sales & payments" : "View sales & history"}>
                <span>
                  <GlobalButton
                    variant="outline"
                    size="icon"
                    className="h-7 w-7 rounded-sm border-0 bg-primary/10 text-primary hover:bg-primary/20"
                    leftIcon={<Pencil className="size-3.5" />}
                    aria-label={canEditLeads ? "Manage sales & payments" : "View sales & history"}
                    action={() => setEditingCustomer(item)}
                  />
                </span>
              </HoverTooltip>
            </div>
          );
        },
      },
    ],
    [canEditLeads, handleToggleWorkDone, permissions.canMarkWork, setEditingCustomer, togglingWorkDoneId]
  );

  const filterActions = (
    <div className="flex items-center gap-1.5 shrink-0">
      {toast && (
        <GlobalBadge
          size="xs"
          variant={toast.type === "error" ? "error" : "success"}
          className="hidden md:inline-flex border-0"
          icon={
            toast.type === "error" ? (
              <AlertCircle className="size-3" />
            ) : (
              <CheckCircle2 className="size-3" />
            )
          }
          text={toast.text}
        />
      )}

      <DateStripBar
        embedded
        size="md"
        selectedDate={timeRange}
        onSelectDate={handleTimeRangeChange}
        availableDates={availableDates}
      />

      <GlobalButton
        variant="outline"
        size="icon"
        className="h-9 w-9 rounded-sm shrink-0"
        leftIcon={<RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />}
        aria-label={MY_SALES_COPY.REFRESH_ARIA}
        disabled={isFetching}
        action={refetch}
      />
    </div>
  );

  const topSlot = (
    <div>
      {error && (
        <div className="mx-2.5 mt-2.5 rounded-sm bg-rose-50 dark:bg-rose-950/40 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
          {error instanceof Error ? error.message : MY_SALES_COPY.TOAST_UPDATE_ERROR}
        </div>
      )}

      <MySalesKpiCards
        totalSales={summary.totalSales}
        totalReceived={summary.totalReceived}
        totalPending={summary.totalPending}
        convertedCount={summary.convertedCount}
        conversionRate={summary.conversionRate}
        avgDealSize={summary.avgDealSize}
        totalLeads={summary.totalLeads}
      />
    </div>
  );

  if (!permissions.canView) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        You do not have permission to view My Sales.
      </div>
    );
  }

  return (
    <>
      <GlobalTable
        data={pagedItems}
        columns={columns}
        getRowKey={(item) => item.id}
        getRowClassName={getMySalesRowClassName}
        isLoading={isLoading}
        loadingRows={4}
        search={{
          value: search,
          onChange: handleSearchChange,
          placeholder: MY_SALES_COPY.SEARCH_PLACEHOLDER,
        }}
        filterActions={filterActions}
        topSlot={topSlot}
        tabs={{
          items: lifecycleTabs,
          activeId: selectedCustomerStatus,
          onChange: (id) =>
            handleCustomerStatusSelect(id as CustomerLifecycleStatus | "all"),
        }}
        renderMobileCard={(item) => {
          const meta = PAYMENT_STATUS_META[item.paymentStatus] ?? PAYMENT_STATUS_META.unpaid;
          const isToggling = togglingWorkDoneId === item.id;
          if (!permissions.canView) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        You do not have permission to view My Sales.
      </div>
    );
  }

  return (
            <div className={`rounded-sm p-3 space-y-2 ${getMySalesRowClassName(item)}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                    {item.restaurantName}
                  </div>
                  <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    <span className="truncate">{item.name}</span>
                    {item.phone && (
                      <span className="font-mono text-[10.5px] text-slate-400">
                        {item.phone}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <GlobalBadge
                    size="xs"
                    variant={meta.variant}
                    className="border-0"
                    text={meta.label}
                  />
                  {item.workDone && (
                    <GlobalBadge
                      size="xs"
                      variant="success"
                      className="border-0"
                      text={MY_SALES_COPY.BTN_DONE}
                    />
                  )}
                </div>
              </div>

              <MySalesServicesCell services={item.services} />

              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/60 dark:border-zinc-800 text-[11px]">
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-xs font-extrabold text-slate-900 dark:text-zinc-100">
                    {formatCurrencyINR(item.dealAmount)}
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                    {formatCurrencyINR(item.receivedAmount)} paid
                  </span>
                  {item.pendingAmount > 0 && (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold">
                      {formatCurrencyINR(item.pendingAmount)} due
                    </span>
                  )}
                </div>
                <span className="text-[10.5px] text-slate-400 dark:text-zinc-500 shrink-0">
                  {formatSalesDateTime(item.convertedAt)}
                </span>
              </div>

              <div className="flex items-center justify-end gap-1.5 pt-1">
                {buildWhatsAppUrl(item.phone) && (
                  <a
                    href={buildWhatsAppUrl(item.phone)!}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open WhatsApp chat"
                    aria-label="Open WhatsApp chat"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-50 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-400 transition-colors"
                  >
                    <MessageCircle className="size-3.5" />
                  </a>
                )}
                {permissions.canMarkWork && (
                  <GlobalButton
                    variant="outline"
                    size="icon"
                    className={`h-8 w-8 rounded-sm border-0 ${
                      item.workDone
                        ? "bg-emerald-100/80 text-emerald-700 hover:bg-emerald-200/70"
                        : "bg-white/80 text-slate-700 hover:bg-emerald-50 hover:text-emerald-700"
                    }`}
                    leftIcon={
                      item.workDone ? (
                        <CheckCircle2 className="size-3.5" />
                      ) : (
                        <Circle className="size-3.5" />
                      )
                    }
                    loading={isToggling}
                    disabled={isToggling}
                    title={item.workDone ? MY_SALES_COPY.BTN_DONE : MY_SALES_COPY.BTN_MARK_DONE}
                    aria-label={item.workDone ? MY_SALES_COPY.BTN_DONE : MY_SALES_COPY.BTN_MARK_DONE}
                    action={() => handleToggleWorkDone(item)}
                  />
                )}
                <GlobalButton
                  variant="outline"
                  size="icon"
                  className="h-8 w-8 rounded-sm border-0 bg-primary/10 text-primary hover:bg-primary/20"
                  leftIcon={<Pencil className="size-3.5" />}
                  title={canEditLeads ? "Manage sales & payments" : "View sales & history"}
                  aria-label={canEditLeads ? "Manage sales & payments" : "View sales & history"}
                  action={() => setEditingCustomer(item)}
                />
              </div>
            </div>
          );
        }}
        emptyState={{
          icon: <TrendingUp className="size-5" />,
          title: hasLocalFilters
            ? MY_SALES_COPY.EMPTY_FILTERED_TITLE
            : MY_SALES_COPY.EMPTY_TITLE,
          description: hasLocalFilters
            ? MY_SALES_COPY.EMPTY_FILTERED_DESC
            : MY_SALES_COPY.EMPTY_DESC,
          action: hasLocalFilters ? (
            <GlobalButton
              variant="outline"
              size="sm"
              className="rounded-sm"
              leftIcon={<RotateCcw className="size-3.5" />}
              text={MY_SALES_COPY.BTN_RESET}
              action={resetFilters}
            />
          ) : undefined,
        }}
        pagination={{
          meta: pagination,
          onPageChange: setPage,
          onPageSizeChange: handlePageSizeChange,
          isLoading: isFetching,
        }}
      />

      <MySalesPaymentSheet
        customer={editingCustomer}
        organisationId={activeOrgId}
        permissions={permissions}
        isSaving={isSavingPayment}
        onClose={() => setEditingCustomer(null)}
        onSave={handleSavePayment}
        onSaveSales={handleSaveSales}
      />
    </>
  );
}
