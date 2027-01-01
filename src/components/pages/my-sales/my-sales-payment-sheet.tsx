"use client";

import { useEffect, useState } from "react";
import { derivePaymentStatus } from "./my-sales.helper";
import { SERVICES_CONFIG } from "@/constants/lead.constants";
import { DatePicker } from "@/components/ui/custom-date-picker";
import type { MySalesPaymentSheetProps } from "./my-sales.types";
import type { CustomerLifecycleStatus, ServiceType } from "@/components/pages/leads/leads.types";
import { Calendar, CheckCircle2, Circle, IndianRupee, Save, UserCheck, Wallet } from "lucide-react";
import { GlobalBadge, GlobalButton, GlobalSheet, SwitchRow } from "@/components/global";
import { CUSTOMER_STATUS_OPTIONS, MY_SALES_COPY, PAYMENT_STATUS_META, formatCurrencyINR, toDateInputValue } from "./my-sales.constants";

const SUMMARY_BG_MAP = {
  paid: "bg-emerald-50/70 dark:bg-emerald-950/30",
  partial: "bg-amber-50/70 dark:bg-amber-950/30",
  unpaid: "bg-rose-50/60 dark:bg-rose-950/25",
} as const;

export function MySalesPaymentSheet({
  customer,
  organisationId,
  isSaving,
  onClose,
  onSave,
}: MySalesPaymentSheetProps) {
  const [dealAmount, setDealAmount] = useState("0");
  const [receivedAmount, setReceivedAmount] = useState("0");
  const [paymentDueDate, setPaymentDueDate] = useState("");
  const [convertedDate, setConvertedDate] = useState("");
  const [completedServices, setCompletedServices] = useState<ServiceType[]>([]);
  const [customerStatus, setCustomerStatus] = useState<CustomerLifecycleStatus>("active");
  const [customerStatusNote, setCustomerStatusNote] = useState("");
  const [workDone, setWorkDone] = useState(false);

  const optedServices = customer?.services ?? [];

  useEffect(() => {
    if (!customer) return;
    setDealAmount(String(customer.dealAmount ?? 0));
    setReceivedAmount(String(customer.receivedAmount ?? 0));
    setPaymentDueDate(toDateInputValue(customer.paymentDueDate));
    setConvertedDate(toDateInputValue(customer.convertedAt));
    const initialCompleted =
      customer.completedServices && customer.completedServices.length > 0
        ? customer.completedServices.filter((s) => customer.services.includes(s))
        : customer.workDone
        ? [...customer.services]
        : [];
    setCompletedServices(initialCompleted);
    const initialStatus =
      customer.workDone && (!customer.customerStatus || customer.customerStatus === "active")
        ? "completed"
        : customer.customerStatus || "active";
    setCustomerStatus(initialStatus);
    setCustomerStatusNote(customer.customerStatusNote || "");
    setWorkDone(Boolean(customer.workDone));
  }, [customer]);

  const parsedDeal = Math.max(0, Number(dealAmount) || 0);
  const parsedReceived = Math.max(0, Number(receivedAmount) || 0);
  const pendingBalance = Math.max(0, parsedDeal - parsedReceived);
  const nextStatus = derivePaymentStatus(parsedDeal, parsedReceived);
  const statusMeta = PAYMENT_STATUS_META[nextStatus];

  const handleToggleService = (service: ServiceType) => {
    setCompletedServices((prev) => {
      const next = prev.includes(service)
        ? prev.filter((s) => s !== service)
        : [...prev, service];
      const allDone = optedServices.length > 0 && next.length === optedServices.length;
      setWorkDone(allDone);
      setCustomerStatus((curr) =>
        allDone ? "completed" : curr === "completed" ? "active" : curr
      );
      return next;
    });
  };

  const handleToggleAllServices = () => {
    const allDone = optedServices.length > 0 && completedServices.length === optedServices.length;
    if (allDone) {
      setCompletedServices([]);
      setWorkDone(false);
      setCustomerStatus((curr) => (curr === "completed" ? "active" : curr));
    } else {
      setCompletedServices([...optedServices]);
      setWorkDone(optedServices.length > 0);
      if (optedServices.length > 0) setCustomerStatus("completed");
    }
  };

  const handleWorkDoneSwitch = (nextValue: boolean) => {
    setWorkDone(nextValue);
    if (optedServices.length > 0) {
      setCompletedServices(nextValue ? [...optedServices] : []);
    }
    setCustomerStatus((curr) =>
      nextValue ? "completed" : curr === "completed" ? "active" : curr
    );
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!customer) return;
    onSave({
      id: customer.id,
      organisationId,
      dealAmount: parsedDeal,
      receivedAmount: parsedReceived,
      paymentDueDate: paymentDueDate || undefined,
      convertedAt: convertedDate ? `${convertedDate}T12:00:00.000Z` : undefined,
      completedServices,
      customerStatus,
      customerStatusNote: customerStatusNote.trim(),
      workDone,
    });
  };

  const completedCount = completedServices.length;
  const totalCount = optedServices.length;
  const allServicesDone = totalCount > 0 && completedCount === totalCount;

  return (
    <GlobalSheet
      open={Boolean(customer)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={customer ? customer.restaurantName : MY_SALES_COPY.SHEET_TITLE}
      className="w-full sm:max-w-[380px]"
      footer={
        <div className="grid grid-cols-2 gap-2.5 w-full">
          <GlobalButton
            variant="outline"
            size="default"
            fullWidth
            className="h-10 py-2.5 rounded-sm"
            text={MY_SALES_COPY.BTN_CANCEL}
            disabled={isSaving}
            action={onClose}
          />
          <GlobalButton
            variant="default"
            size="default"
            fullWidth
            className="h-10 py-2.5 rounded-sm"
            leftIcon={<Save className="size-3.5" />}
            loading={isSaving}
            loadingText={MY_SALES_COPY.BTN_SAVING}
            text={MY_SALES_COPY.BTN_SAVE_PAYMENT}
            action={() => handleSubmit()}
          />
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div
          className={`rounded-sm px-3.5 py-3 flex items-center justify-between gap-2 ${SUMMARY_BG_MAP[nextStatus]}`}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              {MY_SALES_COPY.LABEL_PENDING_BALANCE}
            </div>
            <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-zinc-100 leading-tight mt-0.5">
              {formatCurrencyINR(pendingBalance)}
            </div>
            <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums mt-0.5">
              {formatCurrencyINR(parsedDeal)} deal · {formatCurrencyINR(parsedReceived)} received
            </div>
          </div>
          <GlobalBadge
            size="xs"
            variant={statusMeta.variant}
            className="border-0 shrink-0"
            text={statusMeta.label}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <IndianRupee className="size-3 text-slate-400" />
              Deal Amount
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min={0}
                value={dealAmount}
                onChange={(e) => setDealAmount(e.target.value)}
                className="w-full h-9.5 pl-6 pr-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                <Wallet className="size-3 text-emerald-600" />
                Received
              </label>
              {parsedDeal > 0 && pendingBalance > 0 && (
                <button
                  type="button"
                  onClick={() => setReceivedAmount(String(parsedDeal))}
                  className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
                >
                  Full paid
                </button>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min={0}
                value={receivedAmount}
                onChange={(e) => setReceivedAmount(e.target.value)}
                className="w-full h-9.5 pl-6 pr-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <Calendar className="size-3 text-slate-400" />
              {MY_SALES_COPY.LABEL_CONVERTED_DATE}
            </label>
            <DatePicker
              value={convertedDate}
              onChange={setConvertedDate}
              placeholder="Select converted date"
              showPresets={false}
              className="h-9.5 rounded-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <Calendar className="size-3 text-slate-400" />
              {MY_SALES_COPY.LABEL_DUE_DATE}
            </label>
            <DatePicker
              value={paymentDueDate}
              onChange={setPaymentDueDate}
              placeholder="Select due date"
              className="h-9.5 rounded-sm"
            />
          </div>
        </div>

        {totalCount > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
                  Services Completed
                </span>
                <GlobalBadge
                  size="xs"
                  variant={allServicesDone ? "success" : completedCount > 0 ? "info" : "neutral"}
                  className="border-0 tabular-nums"
                  text={`${completedCount}/${totalCount}`}
                />
              </div>
              <button
                type="button"
                onClick={handleToggleAllServices}
                className="text-[10.5px] font-semibold text-primary hover:underline cursor-pointer"
              >
                {allServicesDone ? "Clear all" : "Mark all done"}
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800 rounded-sm border border-slate-100 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
              {optedServices.map((service) => {
                const isDone = completedServices.includes(service);
                const cfg = SERVICES_CONFIG[service];
                return (
                  <button
                    key={service}
                    type="button"
                    onClick={() => handleToggleService(service)}
                    className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      isDone
                        ? "bg-emerald-50/60 dark:bg-emerald-950/25"
                        : "hover:bg-slate-50 dark:hover:bg-zinc-900/50"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isDone ? (
                        <CheckCircle2 className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Circle className="size-4 shrink-0 text-slate-300 dark:text-zinc-600" />
                      )}
                      <span
                        className={`text-xs font-medium truncate ${
                          isDone
                            ? "text-emerald-800 dark:text-emerald-300"
                            : "text-slate-700 dark:text-zinc-200"
                        }`}
                      >
                        {cfg?.label || service}
                      </span>
                    </div>
                    <span
                      className={`shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded-sm ${
                        isDone
                          ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300"
                          : "bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      {isDone ? "Done" : "Pending"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="space-y-2">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
            <UserCheck className="size-3 text-slate-400" />
            {MY_SALES_COPY.LABEL_CUSTOMER_STATUS}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {CUSTOMER_STATUS_OPTIONS.map((opt) => {
              const isSelected = customerStatus === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCustomerStatus(opt.id)}
                  className={`h-8 px-3 rounded-sm text-[11px] font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? opt.activeClass
                      : "bg-slate-100/90 text-slate-600 hover:bg-slate-200/70 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          {customerStatus !== "active" && customerStatus !== "completed" && (
            <input
              type="text"
              value={customerStatusNote}
              onChange={(e) => setCustomerStatusNote(e.target.value)}
              placeholder={MY_SALES_COPY.PLACEHOLDER_STATUS_NOTE}
              className="w-full h-9 px-3 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary"
            />
          )}
        </div>

        <div className="rounded-sm border border-slate-100 dark:border-zinc-800 overflow-hidden">
          <SwitchRow
            icon={<CheckCircle2 className="size-4 text-emerald-600" />}
            title={MY_SALES_COPY.LABEL_WORK_DONE}
            subtitle={MY_SALES_COPY.LABEL_WORK_DONE_DESC}
            checked={workDone}
            onToggle={handleWorkDoneSwitch}
          />
        </div>
      </form>
    </GlobalSheet>
  );
}
