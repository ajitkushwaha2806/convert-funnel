"use client";

import { useMemo } from "react";
import { Link2, RefreshCw, RotateCcw } from "lucide-react";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { DateStripBar, EmployeeSelector, GlobalButton, GlobalTable } from "@/components/global";
import { PAYMENTS_COPY, PaymentKpiCards, PaymentMobileCard, buildPaymentTableColumns, usePaymentsPage } from "@/components/pages/payments";

export default function AdminPaymentsPage() {
  const {
    canViewPayments,
    summary,
    items,
    employees,
    pagination,
    paymentTabs,
    hasActiveFilters,
    resetFilters,
    statusFilter,
    setStatusFilter,
    selectedDate,
    setSelectedDate,
    selectedEmployees,
    setSelectedEmployees,
    search,
    setSearch,
    setPage,
    setPageSize,
    isLoading,
    isRefreshing,
    copiedId,
    resendingId,
    resentId,
    refetch,
    handleCopy,
    handleResend,
  } = usePaymentsPage();

  const columns = useMemo(
    () =>
      buildPaymentTableColumns({
        copiedId,
        resendingId,
        resentId,
        onCopy: handleCopy,
        onResend: handleResend,
      }),
    [copiedId, resendingId, resentId, handleCopy, handleResend]
  );

  return (
    <WorkspaceShell>
      {!canViewPayments ? (
        <div className="p-8 text-center text-xs text-slate-400">
          {PAYMENTS_COPY.NO_ACCESS}
        </div>
      ) : (
        <GlobalTable
          data={items}
          columns={columns}
          getRowKey={(item) => item.id}
          isLoading={isLoading}
          loadingRows={4}
          search={{
            value: search,
            onChange: setSearch,
            placeholder: PAYMENTS_COPY.SEARCH_PLACEHOLDER,
          }}
          filterActions={
            <>
              <DateStripBar
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                embedded
                size="md"
              />
              <EmployeeSelector
                employees={employees}
                selectedValues={selectedEmployees}
                onChange={setSelectedEmployees}
                tooltip={PAYMENTS_COPY.EMPLOYEE_FILTER_TOOLTIP}
                allLabel={PAYMENTS_COPY.ALL_EMPLOYEES}
                searchPlaceholder={PAYMENTS_COPY.SEARCH_EMPLOYEES}
                align="end"
                className="h-9 w-9"
              />
              <GlobalButton
                variant="outline"
                size="icon"
                className="h-9 w-9 rounded-sm shrink-0"
                leftIcon={
                  <RefreshCw
                    className={`size-4 ${isRefreshing ? "animate-spin" : ""}`}
                  />
                }
                aria-label={PAYMENTS_COPY.REFRESH_ARIA}
                disabled={isRefreshing}
                action={refetch}
              />
            </>
          }
          topSlot={<PaymentKpiCards summary={summary} />}
          tabs={{
            items: paymentTabs,
            activeId: statusFilter,
            onChange: setStatusFilter,
          }}
          renderMobileCard={(item) => (
            <PaymentMobileCard
              item={item}
              copiedId={copiedId}
              resendingId={resendingId}
              resentId={resentId}
              onCopy={handleCopy}
              onResend={handleResend}
            />
          )}
          emptyState={{
            icon: <Link2 className="size-5" />,
            title: PAYMENTS_COPY.EMPTY_STATE,
            description: PAYMENTS_COPY.EMPTY_STATE_DESC,
            action: hasActiveFilters ? (
              <GlobalButton
                variant="outline"
                size="sm"
                className="rounded-sm"
                leftIcon={<RotateCcw className="size-3.5" />}
                text={PAYMENTS_COPY.BTN_RESET_FILTERS}
                action={resetFilters}
              />
            ) : undefined,
          }}
          pagination={{
            meta: pagination,
            onPageChange: setPage,
            onPageSizeChange: setPageSize,
            isLoading: isRefreshing,
          }}
        />
      )}
    </WorkspaceShell>
  );
}
