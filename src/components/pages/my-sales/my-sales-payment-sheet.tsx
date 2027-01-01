"use client";

import { useEffect, useMemo, useState } from "react";
import { derivePaymentStatus } from "./my-sales.helper";
import { useServiceCatalog } from "@/components/pages/services";
import { DatePicker } from "@/components/ui/custom-date-picker";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import type { MySalesPaymentSheetProps } from "./my-sales.types";
import { MySalesHistoryTimeline } from "./my-sales-history-timeline";
import { GlobalBadge, GlobalButton, GlobalSheet } from "@/components/global";
import type { CustomerLifecycleStatus, LeadSaleCard, SalePaymentEntry, SaleServiceItem, ServiceType } from "@/components/pages/leads/leads.types";
import { ArrowLeft, Calendar, CheckCircle2, Circle, Clock, IndianRupee, Layers, Minus, Pencil, Plus, Receipt, Save, Trash2, UserCheck, Wallet } from "lucide-react";
import { CUSTOMER_STATUS_META, CUSTOMER_STATUS_OPTIONS, MY_SALES_COPY, PAYMENT_STATUS_META, formatCurrencyINR, formatSalesDate, toDateInputValue } from "./my-sales.constants";

const SUMMARY_THEME = {
  paid: {
    bg: "bg-emerald-50/75 dark:bg-emerald-950/30",
    bar: "bg-emerald-500",
    track: "bg-emerald-200/60 dark:bg-emerald-900/50",
  },
  partial: {
    bg: "bg-amber-50/75 dark:bg-amber-950/30",
    bar: "bg-amber-500",
    track: "bg-amber-200/60 dark:bg-amber-900/50",
  },
  unpaid: {
    bg: "bg-rose-50/65 dark:bg-rose-950/25",
    bar: "bg-rose-500",
    track: "bg-rose-200/60 dark:bg-rose-900/50",
  },
} as const;

function normalizeServiceItems(card: LeadSaleCard): SaleServiceItem[] {
  const svcs = Array.isArray(card.services) ? card.services : [];
  if (Array.isArray(card.serviceItems) && card.serviceItems.length > 0) {
    const byKey = new Map<string, SaleServiceItem>();
    for (const it of card.serviceItems) {
      if (!it?.service) continue;
      const qty = Math.max(1, Math.round(Number(it.qty) || 1));
      const completedQty = Math.min(qty, Math.max(0, Math.round(Number(it.completedQty) || 0)));
      byKey.set(it.service, { service: it.service, qty, completedQty });
    }
    return svcs.map((svc) =>
      byKey.get(svc) ?? {
        service: svc,
        qty: 1,
        completedQty:
          (card.completedServices || []).includes(svc) ||
          (Boolean(card.workDone) && (card.completedServices?.length ?? 0) === 0)
            ? 1
            : 0,
      }
    );
  }
  return svcs.map((svc) => ({
    service: svc,
    qty: 1,
    completedQty:
      (card.completedServices || []).includes(svc) ||
      (Boolean(card.workDone) && (card.completedServices?.length ?? 0) === 0)
        ? 1
        : 0,
  }));
}

function createBlankSaleCard(nextNumber: number): LeadSaleCard {
  return {
    id: `sale-${Date.now()}-${nextNumber}`,
    title: `Sale ${nextNumber}`,
    services: [],
    completedServices: [],
    serviceItems: [],
    dealAmount: 0,
    receivedAmount: 0,
    pendingAmount: 0,
    paymentStatus: "unpaid",
    customerStatus: "active",
    customerStatusNote: "",
    convertedAt: new Date().toISOString(),
    paymentDueDate: undefined,
    workDone: false,
    payments: [],
  };
}

export function MySalesPaymentSheet({
  customer,
  organisationId,
  permissions,
  isSaving,
  onClose,
  onSaveSales,
}: MySalesPaymentSheetProps) {
  const { activeServices, getServiceMeta } = useServiceCatalog(organisationId);

  const [activeTab, setActiveTab] = useState<"sales" | "history">("sales");
  const [editingSaleId, setEditingSaleId] = useState<string | null>(null);
  const [isAddingNew, setIsAddingNew] = useState(false);

  // Quick inline "+ Add Payment" state directly on a Sale Card
  const [quickPayCardId, setQuickPayCardId] = useState<string | null>(null);
  const [quickPayAmount, setQuickPayAmount] = useState("");
  const [quickPayDate, setQuickPayDate] = useState("");
  const [quickPayNote, setQuickPayNote] = useState("");

  // Draft fields for the currently edited Sale Card
  const [title, setTitle] = useState("Sale 1");
  const [dealAmount, setDealAmount] = useState("0");
  const [receivedAmount, setReceivedAmount] = useState("0");
  const [paymentDueDate, setPaymentDueDate] = useState("");
  const [convertedDate, setConvertedDate] = useState("");
  const [optedServices, setOptedServices] = useState<ServiceType[]>([]);
  const [completedServices, setCompletedServices] = useState<ServiceType[]>([]);
  const [serviceItems, setServiceItems] = useState<SaleServiceItem[]>([]);
  const [customerStatus, setCustomerStatus] = useState<CustomerLifecycleStatus>("active");
  const [customerStatusNote, setCustomerStatusNote] = useState("");
  const [workDone, setWorkDone] = useState(false);
  const [payments, setPayments] = useState<SalePaymentEntry[]>([]);
  const [showAddPayment, setShowAddPayment] = useState(false);
  const [newPayAmount, setNewPayAmount] = useState("");
  const [newPayDate, setNewPayDate] = useState("");
  const [newPayNote, setNewPayNote] = useState("");

  const salesList = useMemo<LeadSaleCard[]>(() => {
    if (!customer) return [];
    if (customer.sales && customer.sales.length > 0) return customer.sales;
    return [
      {
        id: `${customer.id}-sale-1`,
        title: "Sale 1",
        services: customer.services,
        completedServices: customer.completedServices || (customer.workDone ? customer.services : []),
        dealAmount: customer.dealAmount,
        receivedAmount: customer.receivedAmount,
        pendingAmount: customer.pendingAmount,
        paymentStatus: customer.paymentStatus,
        customerStatus: customer.customerStatus || "active",
        customerStatusNote: customer.customerStatusNote || "",
        convertedAt: customer.convertedAt,
        paymentDueDate: customer.paymentDueDate,
        workDone: customer.workDone,
      },
    ];
  }, [customer]);

  // Reset to list view whenever switching customers
  useEffect(() => {
    if (!customer) return;
    setActiveTab("sales");
    setEditingSaleId(null);
    setIsAddingNew(false);
    setQuickPayCardId(null);
  }, [customer?.id]);

  const handleOpenQuickPay = (card: LeadSaleCard) => {
    setQuickPayCardId(card.id);
    setQuickPayAmount(card.pendingAmount > 0 ? String(card.pendingAmount) : "");
    setQuickPayDate(toDateInputValue(new Date().toISOString()));
    setQuickPayNote("");
  };

  const handleToggleCardService = (card: LeadSaleCard, service: ServiceType) => {
    if (!customer) return;
    const currentItems = normalizeServiceItems(card);
    let nextLabel = "done";
    const nextItems = currentItems.map((it) => {
      if (it.service !== service) return it;
      const nextCompletedQty =
        it.completedQty >= it.qty ? 0 : it.completedQty + 1;
      nextLabel =
        it.qty > 1
          ? `${nextCompletedQty}/${it.qty} done`
          : nextCompletedQty >= it.qty
          ? "done"
          : "pending";
      return { ...it, completedQty: nextCompletedQty };
    });

    const nextDone = nextItems
      .filter((it) => it.completedQty >= it.qty)
      .map((it) => it.service);
    const allDone =
      nextItems.length > 0 && nextItems.every((it) => it.completedQty >= it.qty);
    const currentLife = card.customerStatus || "active";
    const nextLife: CustomerLifecycleStatus = allDone
      ? "completed"
      : currentLife === "completed"
      ? "active"
      : currentLife;

    const nextSales = salesList.map((s) =>
      s.id === card.id
        ? {
            ...s,
            serviceItems: nextItems,
            completedServices: nextDone,
            workDone: allDone,
            customerStatus: nextLife,
          }
        : s
    );

    const svcMeta = getServiceMeta(service);
    onSaveSales({
      id: customer.id,
      organisationId,
      sales: nextSales,
      actionNote: `${card.title}: ${svcMeta.label} marked ${nextLabel}`,
    });
  };

  const handleSaveQuickPay = (card: LeadSaleCard) => {
    if (!customer) return;
    const amt = Math.max(0, Number(quickPayAmount) || 0);
    const maxAllowed = Math.max(0, Number(card.pendingAmount) || 0);
    if (amt <= 0 || amt > maxAllowed) return;

    const existingPayments = Array.isArray(card.payments) ? [...card.payments] : [];
    // Preserve prior un-itemized receivedAmount as Payment #1 so nothing is lost
    if (existingPayments.length === 0 && (card.receivedAmount || 0) > 0) {
      existingPayments.push({
        id: `pay-seed-${Date.now()}`,
        amount: card.receivedAmount,
        paidAt: card.convertedAt || new Date().toISOString(),
        note: "Initial payment",
      });
    }

    const paidAt = quickPayDate
      ? `${quickPayDate}T12:00:00.000Z`
      : new Date().toISOString();

    const nextPayments: SalePaymentEntry[] = [
      ...existingPayments,
      {
        id: `pay-${Date.now()}`,
        amount: amt,
        paidAt,
        note: quickPayNote.trim(),
      },
    ].sort((a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime());

    const nextReceived = nextPayments.reduce((sum, p) => sum + p.amount, 0);
    const nextPending = Math.max(0, (card.dealAmount || 0) - nextReceived);
    const nextPayStatus = derivePaymentStatus(card.dealAmount || 0, nextReceived);

    const nextSales = salesList.map((s) =>
      s.id === card.id
        ? {
            ...s,
            payments: nextPayments,
            receivedAmount: nextReceived,
            pendingAmount: nextPending,
            paymentStatus: nextPayStatus,
          }
        : s
    );

    onSaveSales({
      id: customer.id,
      organisationId,
      sales: nextSales,
      actionNote: `Payment received for ${card.title}: ${formatCurrencyINR(amt)}${
        quickPayNote.trim() ? ` (${quickPayNote.trim()})` : ""
      }`,
    });

    setQuickPayCardId(null);
    setQuickPayAmount("");
    setQuickPayNote("");
  };

  const loadCardIntoDraft = (card: LeadSaleCard) => {
    setTitle(card.title || "Sale");
    setDealAmount(String(card.dealAmount ?? 0));
    setReceivedAmount(String(card.receivedAmount ?? 0));
    setPaymentDueDate(toDateInputValue(card.paymentDueDate));
    setConvertedDate(toDateInputValue(card.convertedAt));
    setOptedServices([...(card.services || [])]);
    const normalizedItems = normalizeServiceItems(card);
    setServiceItems(normalizedItems);
    setCompletedServices(
      normalizedItems.filter((it) => it.completedQty >= it.qty).map((it) => it.service)
    );
    const initialStatus =
      card.workDone && (!card.customerStatus || card.customerStatus === "active")
        ? "completed"
        : card.customerStatus || "active";
    setCustomerStatus(initialStatus);
    setCustomerStatusNote(card.customerStatusNote || "");
    setWorkDone(Boolean(card.workDone));
    setPayments(Array.isArray(card.payments) ? [...card.payments] : []);
    setShowAddPayment(false);
    setNewPayAmount("");
    setNewPayDate(toDateInputValue(new Date().toISOString()));
    setNewPayNote("");
  };

  const handleEditCard = (card: LeadSaleCard) => {
    loadCardIntoDraft(card);
    setIsAddingNew(false);
    setEditingSaleId(card.id);
  };

  const handleAddNewCard = () => {
    const blank = createBlankSaleCard(salesList.length + 1);
    loadCardIntoDraft(blank);
    setIsAddingNew(true);
    setEditingSaleId(blank.id);
  };

  const handleBackToList = () => {
    setEditingSaleId(null);
    setIsAddingNew(false);
  };

  const handleDeleteCard = (card: LeadSaleCard) => {
    if (!customer) return;
    const isLast = salesList.length <= 1;
    const msg = isLast
      ? `Delete "${card.title}"? This is the only sale card and will clear its deal and payment totals.`
      : `Delete "${card.title}"?`;
    if (!window.confirm(msg)) return;
    const nextSales = salesList.filter((s) => s.id !== card.id);
    onSaveSales({
      id: customer.id,
      organisationId,
      sales: nextSales,
      actionNote: `${card.title} removed`,
    });
  };

  const availableServiceKeys = useMemo(() => {
    const keys = new Set<string>(optedServices);
    for (const s of activeServices) keys.add(s.key);
    return Array.from(keys) as ServiceType[];
  }, [activeServices, optedServices]);

  const parsedDeal = Math.max(0, Number(dealAmount) || 0);
  const parsedReceived = Math.max(0, Number(receivedAmount) || 0);
  const pendingBalance = Math.max(0, parsedDeal - parsedReceived);
  const collectedPct =
    parsedDeal > 0 ? Math.min(100, Math.round((parsedReceived / parsedDeal) * 100)) : 0;
  const nextStatus = derivePaymentStatus(parsedDeal, parsedReceived);
  const statusMeta = PAYMENT_STATUS_META[nextStatus];
  const theme = SUMMARY_THEME[nextStatus];

  // Overall lifetime rollup across all cards
  const totalDealAll = salesList.reduce((sum, s) => sum + (Number(s.dealAmount) || 0), 0);
  const totalPaidAll = salesList.reduce((sum, s) => sum + (Number(s.receivedAmount) || 0), 0);
  const totalDueAll = Math.max(0, totalDealAll - totalPaidAll);
  const overallPct =
    totalDealAll > 0 ? Math.min(100, Math.round((totalPaidAll / totalDealAll) * 100)) : 0;
  const overallPayStatus = derivePaymentStatus(totalDealAll, totalPaidAll);
  const overallMeta = PAYMENT_STATUS_META[overallPayStatus];
  const overallTheme = SUMMARY_THEME[overallPayStatus];

  const syncFromServiceItems = (nextItems: SaleServiceItem[]) => {
    setServiceItems(nextItems);
    const doneKeys = nextItems
      .filter((it) => it.completedQty >= it.qty)
      .map((it) => it.service);
    setCompletedServices(doneKeys);
    const allDone = nextItems.length > 0 && nextItems.every((it) => it.completedQty >= it.qty);
    setWorkDone(allDone);
    setCustomerStatus((curr) =>
      allDone ? "completed" : curr === "completed" ? "active" : curr
    );
  };

  const handleToggleOptedService = (service: ServiceType) => {
    const exists = optedServices.includes(service);
    const nextOpted = exists
      ? optedServices.filter((s) => s !== service)
      : [...optedServices, service];
    setOptedServices(nextOpted);

    const nextItems = exists
      ? serviceItems.filter((it) => it.service !== service)
      : [...serviceItems, { service, qty: 1, completedQty: 0 }];
    syncFromServiceItems(nextItems);
  };

  const handleChangeServiceQty = (service: ServiceType, delta: number) => {
    const nextItems = serviceItems.map((it) => {
      if (it.service !== service) return it;
      const qty = Math.max(1, it.qty + delta);
      return { ...it, qty, completedQty: Math.min(it.completedQty, qty) };
    });
    syncFromServiceItems(nextItems);
  };

  const handleChangeServiceCompletedQty = (service: ServiceType, delta: number) => {
    const nextItems = serviceItems.map((it) => {
      if (it.service !== service) return it;
      const completedQty = Math.min(it.qty, Math.max(0, it.completedQty + delta));
      return { ...it, completedQty };
    });
    syncFromServiceItems(nextItems);
  };

  const handleToggleService = (service: ServiceType) => {
    const nextItems = serviceItems.map((it) => {
      if (it.service !== service) return it;
      const isDone = it.completedQty >= it.qty;
      return { ...it, completedQty: isDone ? 0 : it.qty };
    });
    syncFromServiceItems(nextItems);
  };

  const handleToggleAllServices = () => {
    const allDone =
      serviceItems.length > 0 && serviceItems.every((it) => it.completedQty >= it.qty);
    const nextItems = serviceItems.map((it) => ({
      ...it,
      completedQty: allDone ? 0 : it.qty,
    }));
    syncFromServiceItems(nextItems);
  };

  const handleSelectCustomerStatus = (nextLifecycle: CustomerLifecycleStatus) => {
    setCustomerStatus(nextLifecycle);
    if (nextLifecycle === "completed" && serviceItems.length > 0) {
      syncFromServiceItems(serviceItems.map((it) => ({ ...it, completedQty: it.qty })));
    } else if (nextLifecycle === "active" && workDone) {
      setWorkDone(false);
    }
  };

  const handleOpenAddPayment = () => {
    // If card already has receivedAmount with no itemized entries yet, seed it as Payment #1
    if (payments.length === 0 && parsedReceived > 0) {
      setPayments([
        {
          id: `pay-seed-${Date.now()}`,
          amount: parsedReceived,
          paidAt: convertedDate
            ? `${convertedDate}T12:00:00.000Z`
            : new Date().toISOString(),
          note: "Initial payment",
        },
      ]);
      setNewPayAmount(String(Math.max(0, parsedDeal - parsedReceived) || ""));
    } else {
      setNewPayAmount(String(pendingBalance > 0 ? pendingBalance : ""));
    }
    setNewPayDate(toDateInputValue(new Date().toISOString()));
    setNewPayNote("");
    setShowAddPayment(true);
  };

  const handleConfirmAddPayment = () => {
    const amt = Math.max(0, Number(newPayAmount) || 0);
    if (amt <= 0 || amt > pendingBalance) return;
    const paidAt = newPayDate
      ? `${newPayDate}T12:00:00.000Z`
      : new Date().toISOString();
    const nextPayments: SalePaymentEntry[] = [
      ...payments,
      {
        id: `pay-${Date.now()}`,
        amount: amt,
        paidAt,
        note: newPayNote.trim(),
      },
    ].sort((a, b) => new Date(a.paidAt).getTime() - new Date(b.paidAt).getTime());

    setPayments(nextPayments);
    const totalReceived = nextPayments.reduce((sum, p) => sum + p.amount, 0);
    setReceivedAmount(String(totalReceived));
    setShowAddPayment(false);
    setNewPayAmount("");
    setNewPayNote("");
  };

  const handleRemovePayment = (paymentId: string) => {
    const nextPayments = payments.filter((p) => p.id !== paymentId);
    setPayments(nextPayments);
    const totalReceived = nextPayments.reduce((sum, p) => sum + p.amount, 0);
    setReceivedAmount(String(totalReceived));
  };

  const handleSaveCard = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!customer || !editingSaleId) return;

    const updatedCard: LeadSaleCard = {
      id: editingSaleId,
      title: title.trim() || `Sale ${salesList.length + (isAddingNew ? 1 : 0)}`,
      services: optedServices,
      completedServices,
      serviceItems,
      dealAmount: parsedDeal,
      receivedAmount: parsedReceived,
      pendingAmount: pendingBalance,
      paymentStatus: nextStatus,
      customerStatus,
      customerStatusNote: customerStatusNote.trim(),
      convertedAt: convertedDate
        ? `${convertedDate}T12:00:00.000Z`
        : new Date().toISOString(),
      paymentDueDate: paymentDueDate ? `${paymentDueDate}T12:00:00.000Z` : undefined,
      workDone,
      payments,
    };

    const nextSales = isAddingNew
      ? [...salesList, updatedCard]
      : salesList.map((s) => (s.id === editingSaleId ? updatedCard : s));

    onSaveSales({
      id: customer.id,
      organisationId,
      sales: nextSales,
      actionNote: isAddingNew
        ? `${updatedCard.title} added (${formatCurrencyINR(parsedDeal)} deal, ${formatCurrencyINR(parsedReceived)} paid)`
        : `${updatedCard.title} updated (${formatCurrencyINR(parsedDeal)} deal, ${formatCurrencyINR(parsedReceived)} paid)`,
    });

    setEditingSaleId(null);
    setIsAddingNew(false);
  };

  const isEditingCard = Boolean(editingSaleId);
  const completedCount = completedServices.length;
  const totalCount = optedServices.length;
  const allServicesDone = totalCount > 0 && completedCount === totalCount;
  const historyList = customer?.history ?? [];

  return (
    <GlobalSheet
      open={Boolean(customer)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={customer ? customer.restaurantName : MY_SALES_COPY.SHEET_TITLE}
      className="w-full sm:max-w-[400px]"
      footer={
        isEditingCard ? (
          <div className="grid grid-cols-2 gap-2.5 w-full">
            <GlobalButton
              variant="outline"
              size="default"
              fullWidth
              className="h-10 py-2.5 rounded-sm"
              leftIcon={<ArrowLeft className="size-3.5" />}
              text="Back"
              disabled={isSaving}
              action={handleBackToList}
            />
            <GlobalButton
              variant="default"
              size="default"
              fullWidth
              className="h-10 py-2.5 rounded-sm"
              leftIcon={<Save className="size-3.5" />}
              loading={isSaving}
              loadingText={MY_SALES_COPY.BTN_SAVING}
              text={isAddingNew ? "Add Sale" : "Save Sale"}
              action={() => handleSaveCard()}
            />
          </div>
        ) : permissions.canAddSale ? (
          <div className="grid grid-cols-2 gap-2.5 w-full">
            <GlobalButton
              variant="outline"
              size="default"
              fullWidth
              className="h-10 py-2.5 rounded-sm"
              text="Close"
              action={onClose}
            />
            <GlobalButton
              variant="default"
              size="default"
              fullWidth
              className="h-10 py-2.5 rounded-sm"
              leftIcon={<Plus className="size-3.5" />}
              text="Add Sale"
              action={handleAddNewCard}
            />
          </div>
        ) : (
          <GlobalButton
            variant="outline"
            size="default"
            fullWidth
            className="h-10 py-2.5 rounded-sm"
            text="Close"
            action={onClose}
          />
        )
      }
    >
      <div className="space-y-4">
        {/* Top Mode Tabs */}
        {!isEditingCard && (
          <div className="grid grid-cols-2 gap-1 p-1 rounded-sm bg-slate-100/90 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setActiveTab("sales")}
              className={`h-8 rounded-sm text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === "sales"
                  ? "bg-white dark:bg-zinc-800 text-primary shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
              }`}
            >
              <Receipt className="size-3.5" />
              <span>Sales</span>
              <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold tabular-nums leading-none bg-slate-200/70 dark:bg-zinc-700 text-slate-600 dark:text-zinc-200">
                {salesList.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`h-8 rounded-sm text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeTab === "history"
                  ? "bg-white dark:bg-zinc-800 text-primary shadow-2xs"
                  : "text-slate-500 hover:text-slate-800 dark:text-zinc-400"
              }`}
            >
              <Clock className="size-3.5" />
              <span>History</span>
              <span className="px-1.5 py-0.5 rounded-sm text-[10px] font-bold tabular-nums leading-none bg-slate-200/70 dark:bg-zinc-700 text-slate-600 dark:text-zinc-200">
                {historyList.length}
              </span>
            </button>
          </div>
        )}

        {isEditingCard ? (
          /* Edit / Create Single Sale Card Form */
          <form onSubmit={handleSaveCard} className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                <ArrowLeft className="size-3.5" />
                <span>All sales ({salesList.length})</span>
              </button>
              <GlobalBadge
                size="xs"
                variant={isAddingNew ? "info" : "neutral"}
                className="border-0"
                text={isAddingNew ? "New Sale Card" : title}
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
                Sale Label
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Sale 1, Month 2 Renewal..."
                className="w-full h-9 px-3 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary"
              />
            </div>

            {/* Card Payment Summary */}
            <div className={`rounded-sm px-3.5 py-3 space-y-2 ${theme.bg}`}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    {MY_SALES_COPY.LABEL_PENDING_BALANCE}
                  </div>
                  <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-zinc-100 leading-tight mt-0.5">
                    {formatCurrencyINR(pendingBalance)}
                  </div>
                </div>
                <GlobalBadge
                  size="xs"
                  variant={statusMeta.variant}
                  className="border-0 shrink-0"
                  text={statusMeta.label}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
                  <span>
                    {formatCurrencyINR(parsedDeal)} deal · {formatCurrencyINR(parsedReceived)} paid
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">
                    {collectedPct}%
                  </span>
                </div>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${theme.track}`}>
                  <div
                    style={{ width: `${collectedPct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${theme.bar}`}
                  />
                </div>
              </div>
            </div>

            {/* Amounts */}
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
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
                    className="w-full h-9 pl-6 pr-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>

              <div className="space-y-1">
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
                    className="w-full h-9 pl-6 pr-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
              </div>
            </div>

            {/* Payment Transactions */}
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                    <Receipt className="size-3 text-slate-400" />
                    Payment Transactions
                  </span>
                  <GlobalBadge
                    size="xs"
                    variant="neutral"
                    className="border-0 tabular-nums"
                    text={`${payments.length}`}
                  />
                </div>
                {!showAddPayment && pendingBalance > 0 && (
                  <button
                    type="button"
                    onClick={handleOpenAddPayment}
                    className="inline-flex items-center gap-1 rounded-sm bg-primary/10 hover:bg-primary/20 px-2 py-0.5 text-[10.5px] font-semibold text-primary transition-colors cursor-pointer"
                  >
                    <Plus className="size-3" />
                    <span>Add Payment</span>
                  </button>
                )}
              </div>

              {showAddPayment && (
                <div className="rounded-sm bg-slate-50 dark:bg-zinc-900/70 p-2.5 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                        ₹
                      </span>
                      <input
                        type="number"
                        min={1}
                        max={pendingBalance > 0 ? pendingBalance : undefined}
                        value={newPayAmount}
                        onChange={(e) => setNewPayAmount(e.target.value)}
                        placeholder={`Max ${pendingBalance}`}
                        className="w-full h-8.5 pl-6 pr-2 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                      />
                    </div>
                    <DatePicker
                      value={newPayDate}
                      onChange={setNewPayDate}
                      placeholder="Date"
                      showPresets={false}
                      align="end"
                      className="h-8.5 rounded-sm text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    value={newPayNote}
                    onChange={(e) => setNewPayNote(e.target.value)}
                    placeholder="Mode / note (e.g. UPI, Cash, Bank)"
                    className="w-full h-8.5 px-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary"
                  />
                  {(Number(newPayAmount) || 0) > pendingBalance && (
                    <p className="text-[10.5px] font-medium text-rose-600 dark:text-rose-400">
                      Amount cannot exceed pending balance ({formatCurrencyINR(pendingBalance)}).
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowAddPayment(false)}
                      className="h-7 px-2.5 rounded-sm text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleConfirmAddPayment}
                      disabled={
                        (Number(newPayAmount) || 0) <= 0 ||
                        (Number(newPayAmount) || 0) > pendingBalance
                      }
                      className="h-7 px-3 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      Add
                    </button>
                  </div>
                </div>
              )}

              {payments.length > 0 ? (
                <div className="divide-y divide-slate-100 dark:divide-zinc-800 rounded-sm border border-slate-100 dark:border-zinc-800 overflow-hidden bg-white dark:bg-zinc-950">
                  {payments.map((pay) => (
                    <div
                      key={pay.id}
                      className="px-3 py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatCurrencyINR(pay.amount)}
                          </span>
                          <span className="text-[10.5px] text-slate-400 tabular-nums">
                            {formatSalesDate(pay.paidAt)}
                          </span>
                        </div>
                        {pay.note && (
                          <div className="text-[10.5px] text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                            {pay.note}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemovePayment(pay.id)}
                        aria-label="Remove payment"
                        className="inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                !showAddPayment && (
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                    Record each installment with its payment date and mode.
                  </p>
                )
              )}
            </div>

            {/* Dates */}
            <div className="space-y-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                  <Calendar className="size-3 text-slate-400" />
                  {MY_SALES_COPY.LABEL_CONVERTED_DATE}
                </label>
                <DatePicker
                  value={convertedDate}
                  onChange={setConvertedDate}
                  placeholder="Select converted date"
                  showPresets={false}
                  className="h-9 rounded-sm"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                  <Calendar className="size-3 text-slate-400" />
                  {MY_SALES_COPY.LABEL_DUE_DATE}
                </label>
                <DatePicker
                  value={paymentDueDate}
                  onChange={setPaymentDueDate}
                  placeholder="Select due date"
                  className="h-9 rounded-sm"
                />
              </div>
            </div>

            {/* Services Opted For */}
            {availableServiceKeys.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                    <Layers className="size-3 text-slate-400" />
                    Services Opted For
                  </span>
                  <span className="text-[10.5px] text-slate-400 tabular-nums">
                    {optedServices.length} selected
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {availableServiceKeys.map((service) => {
                    const meta = getServiceMeta(service);
                    const selected = optedServices.includes(service);
                    return (
                      <button
                        key={service}
                        type="button"
                        onClick={() => handleToggleOptedService(service)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-sm text-[11px] transition-all cursor-pointer ${meta.badgeClass} ${
                          selected
                            ? "ring-2 ring-primary/60 font-bold shadow-2xs"
                            : "opacity-85 hover:opacity-100 font-medium"
                        }`}
                      >
                        {selected ? (
                          <CheckCircle2 className="size-3 shrink-0" />
                        ) : (
                          <Plus className="size-3 shrink-0 opacity-75" />
                        )}
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Services Completed + Quantity */}
            {serviceItems.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
                      Services & Quantity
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
                  {serviceItems.map((item) => {
                    const isDone = item.completedQty >= item.qty;
                    const meta = getServiceMeta(item.service);
                    return (
                      <div
                        key={item.service}
                        className={`px-3 py-2 space-y-1.5 transition-colors ${
                          isDone ? "bg-emerald-50/50 dark:bg-emerald-950/20" : ""
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleService(item.service)}
                            className="flex items-center gap-2 min-w-0 text-left cursor-pointer flex-1"
                          >
                            {isDone ? (
                              <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Circle className="size-3.5 shrink-0 text-slate-300 dark:text-zinc-600" />
                            )}
                            <span
                              className={`text-xs font-medium truncate ${
                                isDone
                                  ? "text-emerald-800 dark:text-emerald-300"
                                  : "text-slate-700 dark:text-zinc-200"
                              }`}
                            >
                              {meta.label}
                            </span>
                          </button>

                          {/* Quantity Stepper */}
                          <div className="inline-flex items-center gap-1 shrink-0 rounded-sm bg-slate-100/90 dark:bg-zinc-800 p-0.5">
                            <span className="text-[10px] font-medium text-slate-400 px-1">
                              Qty
                            </span>
                            <button
                              type="button"
                              onClick={() => handleChangeServiceQty(item.service, -1)}
                              disabled={item.qty <= 1}
                              aria-label={`Decrease quantity of ${meta.label}`}
                              className="inline-flex size-5 items-center justify-center rounded-sm bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 disabled:opacity-40 cursor-pointer"
                            >
                              <Minus className="size-3" />
                            </button>
                            <span className="min-w-[18px] text-center text-[11px] font-bold tabular-nums text-slate-900 dark:text-zinc-100">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleChangeServiceQty(item.service, 1)}
                              aria-label={`Increase quantity of ${meta.label}`}
                              className="inline-flex size-5 items-center justify-center rounded-sm bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 cursor-pointer"
                            >
                              <Plus className="size-3" />
                            </button>
                          </div>
                        </div>

                        {item.qty > 1 && (
                          <div className="flex items-center justify-between gap-2 pl-5.5 text-[10.5px]">
                            <span className="text-slate-500 dark:text-zinc-400">
                              Completed:
                            </span>
                            <div className="inline-flex items-center gap-1 rounded-sm bg-slate-100/90 dark:bg-zinc-800 p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  handleChangeServiceCompletedQty(item.service, -1)
                                }
                                disabled={item.completedQty <= 0}
                                className="inline-flex size-5 items-center justify-center rounded-sm bg-white dark:bg-zinc-900 text-slate-600 disabled:opacity-40 cursor-pointer"
                              >
                                <Minus className="size-3" />
                              </button>
                              <span
                                className={`min-w-[32px] text-center text-[10.5px] font-bold tabular-nums ${
                                  isDone
                                    ? "text-emerald-700 dark:text-emerald-400"
                                    : "text-slate-700 dark:text-zinc-200"
                                }`}
                              >
                                {item.completedQty}/{item.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleChangeServiceCompletedQty(item.service, 1)
                                }
                                disabled={item.completedQty >= item.qty}
                                className="inline-flex size-5 items-center justify-center rounded-sm bg-white dark:bg-zinc-900 text-slate-600 disabled:opacity-40 cursor-pointer"
                              >
                                <Plus className="size-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Status */}
            <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-zinc-800">
              <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
                <UserCheck className="size-3 text-slate-400" />
                {MY_SALES_COPY.LABEL_CUSTOMER_STATUS}
              </label>
              <div className="space-y-1.5">
                <div className="grid grid-cols-2 gap-1.5">
                  {CUSTOMER_STATUS_OPTIONS.slice(0, 2).map((opt) => {
                    const isSelected = customerStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectCustomerStatus(opt.id)}
                        className={`h-8.5 px-2.5 rounded-sm text-[11px] font-semibold transition-all cursor-pointer ${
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
                <div className="grid grid-cols-3 gap-1.5">
                  {CUSTOMER_STATUS_OPTIONS.slice(2).map((opt) => {
                    const isSelected = customerStatus === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectCustomerStatus(opt.id)}
                        className={`h-8.5 px-2 rounded-sm text-[11px] font-semibold whitespace-nowrap transition-all cursor-pointer ${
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
          </form>
        ) : activeTab === "history" ? (
          <MySalesHistoryTimeline
            history={historyList}
            organisationId={organisationId}
          />
        ) : (
          /* Sales Cards List View */
          <div className="space-y-3">
            {/* Total LTV Summary */}
            <div className={`rounded-sm px-3.5 py-3 space-y-2 ${overallTheme.bg}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
                    Total Pending ({salesList.length} {salesList.length === 1 ? "sale" : "sales"})
                  </div>
                  <div className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-zinc-100 leading-tight mt-0.5">
                    {formatCurrencyINR(totalDueAll)}
                  </div>
                </div>
                <GlobalBadge
                  size="xs"
                  variant={overallMeta.variant}
                  className="border-0 shrink-0"
                  text={overallMeta.label}
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-zinc-400 tabular-nums">
                  <span>
                    {formatCurrencyINR(totalDealAll)} total · {formatCurrencyINR(totalPaidAll)} paid
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">
                    {overallPct}%
                  </span>
                </div>
                <div className={`h-1.5 w-full rounded-full overflow-hidden ${overallTheme.track}`}>
                  <div
                    style={{ width: `${overallPct}%` }}
                    className={`h-full rounded-full transition-all duration-300 ${overallTheme.bar}`}
                  />
                </div>
              </div>
            </div>

            {/* Individual Sale Cards */}
            <div className="space-y-2.5">
              {salesList.map((card, idx) => {
                const cPayMeta = PAYMENT_STATUS_META[card.paymentStatus] ?? PAYMENT_STATUS_META.unpaid;
                const cLife = card.customerStatus || "active";
                const cLifeMeta = CUSTOMER_STATUS_META[cLife];
                const totalSvc = card.services?.length ?? 0;
                const showLifecyclePill = cLife !== "active" && cLife !== "completed";
                const displayPayments: SalePaymentEntry[] =
                  card.payments && card.payments.length > 0
                    ? card.payments
                    : (card.receivedAmount || 0) > 0
                    ? [
                        {
                          id: `${card.id}-initial`,
                          amount: card.receivedAmount,
                          paidAt: card.convertedAt || new Date().toISOString(),
                          note: "Initial payment",
                        },
                      ]
                    : [];

                return (
                  <div
                    key={card.id}
                    className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3 space-y-2"
                  >
                    {/* Header: Title + Date + Status + Actions */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                          {card.title || `Sale ${idx + 1}`}
                        </span>
                        <span className="text-[10.5px] text-slate-400 dark:text-zinc-500 tabular-nums">
                          {formatSalesDate(card.convertedAt)}
                        </span>
                        <GlobalBadge
                          size="xs"
                          variant={cPayMeta.variant}
                          className="border-0"
                          text={cPayMeta.label}
                        />
                        {showLifecyclePill && (
                          <GlobalBadge
                            size="xs"
                            variant={cLifeMeta.variant}
                            className="border-0"
                            text={cLifeMeta.label}
                          />
                        )}
                      </div>

                      {(permissions.canEditSale || permissions.canDeleteSale) && (
                        <div className="flex items-center gap-1 shrink-0">
                          {permissions.canEditSale && (
                            <HoverTooltip label="Edit sale">
                              <span>
                                <GlobalButton
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7 rounded-sm border-0 bg-primary/10 text-primary hover:bg-primary/20"
                                  leftIcon={<Pencil className="size-3" />}
                                  aria-label={`Edit ${card.title}`}
                                  action={() => handleEditCard(card)}
                                />
                              </span>
                            </HoverTooltip>
                          )}
                          {permissions.canDeleteSale && (
                            <HoverTooltip label="Delete sale">
                              <span>
                                <GlobalButton
                                  variant="outline"
                                  size="icon"
                                  className="h-7 w-7 rounded-sm border-0 bg-rose-50 text-rose-600 hover:bg-rose-100"
                                  leftIcon={<Trash2 className="size-3" />}
                                  aria-label={`Delete ${card.title}`}
                                  action={() => handleDeleteCard(card)}
                                />
                              </span>
                            </HoverTooltip>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Services (1-tap Done/Pending toggle) */}
                    {/* Services (1-tap Done/Pending or +1 qty toggle) */}
                    {totalSvc > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {normalizeServiceItems(card).map((item) => {
                          const meta = getServiceMeta(item.service);
                          const isDone = item.completedQty >= item.qty;
                          const labelSuffix =
                            item.qty > 1 ? ` · ${item.completedQty}/${item.qty}` : "";
                          return (
                            <HoverTooltip
                              key={item.service}
                              label={
                                item.qty > 1
                                  ? `${meta.label} (${item.completedQty}/${item.qty} done) — click to update`
                                  : isDone
                                  ? `${meta.label} — mark pending`
                                  : `${meta.label} — mark done`
                              }
                            >
                              <button
                                type="button"
                                disabled={isSaving || !permissions.canMarkWork}
                                onClick={() =>
                                  permissions.canMarkWork &&
                                  handleToggleCardService(card, item.service)
                                }
                                className={`inline-flex items-center gap-1 rounded-sm px-2 py-0.5 text-[10.5px] font-semibold transition-all disabled:opacity-60 ${
                                  permissions.canMarkWork ? "cursor-pointer" : "cursor-default"
                                } ${meta.badgeClass} ${
                                  isDone
                                    ? "ring-1 ring-emerald-500/40"
                                    : "opacity-80 hover:opacity-100"
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="size-3 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <Circle className="size-3 shrink-0 opacity-60" />
                                )}
                                <span className="tabular-nums">
                                  {meta.shortLabel}
                                  {labelSuffix}
                                </span>
                              </button>
                            </HoverTooltip>
                          );
                        })}
                      </div>
                    )}

                    {/* Payment Entries */}
                    {displayPayments.length > 0 && (
                      <div className="space-y-1 pt-1.5 border-t border-slate-100 dark:border-zinc-800/80">
                        {displayPayments.map((pay) => (
                          <div
                            key={pay.id}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 shrink-0">
                                +{formatCurrencyINR(pay.amount)}
                              </span>
                              {pay.note && (
                                <span className="text-slate-400 dark:text-zinc-500 truncate">
                                  {pay.note}
                                </span>
                              )}
                            </div>
                            <span className="text-[10.5px] text-slate-400 tabular-nums shrink-0">
                              {formatSalesDate(pay.paidAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Quick Add Payment Inline Form OR Compact Footer */}
                    {quickPayCardId === card.id ? (
                      <div className="rounded-sm bg-emerald-50/60 dark:bg-emerald-950/25 p-2.5 space-y-2">
                        <div className="grid grid-cols-2 gap-2">
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={card.pendingAmount > 0 ? card.pendingAmount : undefined}
                              value={quickPayAmount}
                              onChange={(e) => setQuickPayAmount(e.target.value)}
                              placeholder={`Max ${card.pendingAmount}`}
                              className="w-full h-8.5 pl-6 pr-2 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>
                          <DatePicker
                            value={quickPayDate}
                            onChange={setQuickPayDate}
                            placeholder="Date"
                            showPresets={false}
                            align="end"
                            className="h-8.5 rounded-sm text-xs"
                          />
                        </div>
                        <input
                          type="text"
                          value={quickPayNote}
                          onChange={(e) => setQuickPayNote(e.target.value)}
                          placeholder="Mode / note (e.g. UPI, Cash, Bank)"
                          className="w-full h-8.5 px-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary"
                        />
                        {(Number(quickPayAmount) || 0) > card.pendingAmount && (
                          <p className="text-[10.5px] font-medium text-rose-600 dark:text-rose-400">
                            Amount cannot exceed pending ({formatCurrencyINR(card.pendingAmount)}).
                          </p>
                        )}
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setQuickPayCardId(null)}
                            disabled={isSaving}
                            className="h-7 px-2.5 rounded-sm text-[11px] font-semibold text-slate-500 hover:bg-slate-200/70 dark:hover:bg-zinc-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveQuickPay(card)}
                            disabled={
                              isSaving ||
                              (Number(quickPayAmount) || 0) <= 0 ||
                              (Number(quickPayAmount) || 0) > card.pendingAmount
                            }
                            className="h-7 px-3 rounded-sm bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            {isSaving ? "Saving..." : "Save Payment"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800 text-[11px] tabular-nums">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900 dark:text-zinc-100">
                            {formatCurrencyINR(card.dealAmount)}
                          </span>
                          {card.pendingAmount > 0 ? (
                            <span className="font-semibold text-amber-600 dark:text-amber-400">
                              {formatCurrencyINR(card.pendingAmount)} due
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="size-3" />
                              Settled
                            </span>
                          )}
                        </div>
                        {card.pendingAmount > 0 && permissions.canAddPayment && (
                          <button
                            type="button"
                            onClick={() => handleOpenQuickPay(card)}
                            className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:hover:bg-emerald-900/50 px-2 py-1 text-[10.5px] font-semibold text-emerald-700 dark:text-emerald-300 transition-colors shrink-0 cursor-pointer"
                          >
                            <Plus className="size-3" />
                            <span>Add Payment</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </GlobalSheet>
  );
}
