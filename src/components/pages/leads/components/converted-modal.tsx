"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { GlobalBadge, GlobalButton } from "@/components/global";
import { useServiceCatalog } from "@/components/pages/services";
import { useOrganisation } from "@/contexts/organisation-context";
import { Lead, PaymentStatus, ServiceType } from "@/components/pages/leads/leads.types";
import { formatINR } from "../constants/lead-table.constants";
import { CheckCircle2, IndianRupee, Layers, Plus, X } from "lucide-react";

interface ConvertedModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}

function ConvertedForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}) {
  const { activeOrgId } = useOrganisation();
  const { activeServices, getServiceMeta } = useServiceCatalog(activeOrgId);
  const isAlreadyConverted = lead.status === "converted";

  const serviceKeys = useMemo(() => {
    const keys = new Set<string>(lead.services || []);
    for (const s of activeServices) keys.add(s.key);
    return Array.from(keys) as ServiceType[];
  }, [activeServices, lead.services]);

  const [mode, setMode] = useState<"initial" | "repeat" | "edit">(
    isAlreadyConverted ? "repeat" : "initial"
  );

  // Initial / Edit fields
  const [dealAmount, setDealAmount] = useState<number>(lead.dealAmount || 0);
  const [receivedAmount, setReceivedAmount] = useState<number>(lead.receivedAmount || 0);
  const [selectedServices, setSelectedServices] = useState<ServiceType[]>(
    lead.services || ["fssai_license"]
  );

  // Repeat / Top-up fields
  const [additionalDealAmount, setAdditionalDealAmount] = useState<number>(0);
  const [additionalReceivedAmount, setAdditionalReceivedAmount] = useState<number>(0);
  const [repeatServicesToAdd, setRepeatServicesToAdd] = useState<ServiceType[]>([]);
  const [repeatNotes, setRepeatNotes] = useState<string>("");

  const toggleInitialService = (serviceKey: ServiceType) => {
    setSelectedServices((prev) =>
      prev.includes(serviceKey) ? prev.filter((s) => s !== serviceKey) : [...prev, serviceKey]
    );
  };

  const toggleRepeatService = (serviceKey: ServiceType) => {
    setRepeatServicesToAdd((prev) =>
      prev.includes(serviceKey) ? prev.filter((s) => s !== serviceKey) : [...prev, serviceKey]
    );
  };

  const previousDeal = lead.dealAmount || 0;
  const previousReceived = lead.receivedAmount || 0;

  const combinedDealAmount =
    mode === "repeat" ? previousDeal + (additionalDealAmount || 0) : dealAmount || 0;
  const combinedReceivedAmount =
    mode === "repeat"
      ? previousReceived + (additionalReceivedAmount || 0)
      : receivedAmount || 0;
  const combinedPendingAmount = Math.max(0, combinedDealAmount - combinedReceivedAmount);

  const calculatedPaymentStatus: PaymentStatus =
    combinedReceivedAmount >= combinedDealAmount && combinedDealAmount > 0
      ? "paid"
      : combinedReceivedAmount > 0
      ? "partial"
      : "unpaid";

  const handleSave = () => {
    const combinedIso: string | undefined = lead.paymentDueDate;

    if (mode === "repeat") {
      const allServices = Array.from(new Set([...(lead.services || []), ...repeatServicesToAdd]));
      const addedLabels = repeatServicesToAdd
        .map((s) => getServiceMeta(s).label)
        .join(", ");

      const notesText = repeatNotes.trim()
        ? repeatNotes.trim()
        : addedLabels
        ? `Repeat deal converted: ${addedLabels} for ${formatINR(additionalDealAmount || 0)}.`
        : `Repeat deal converted for ${formatINR(additionalDealAmount || 0)}.`;

      onConfirm({
        status: "converted",
        dealAmount: combinedDealAmount,
        receivedAmount: combinedReceivedAmount,
        pendingAmount: combinedPendingAmount,
        paymentDueDate: combinedIso,
        paymentStatus: calculatedPaymentStatus,
        services: allServices,
        notes: notesText,
      });
    } else {
      const pending = Math.max(0, (dealAmount || 0) - (receivedAmount || 0));
      const pStatus: PaymentStatus =
        receivedAmount >= dealAmount && dealAmount > 0
          ? "paid"
          : receivedAmount > 0
          ? "partial"
          : "unpaid";

      onConfirm({
        status: "converted",
        dealAmount,
        receivedAmount,
        pendingAmount: pending,
        paymentDueDate: combinedIso,
        paymentStatus: pStatus,
        services: selectedServices,
      });
    }
    onClose();
  };

  return (
    <div className="flex flex-col flex-1 min-h-0">
      <DialogTitle className="sr-only">
        Convert {lead.restaurantName || lead.name}
      </DialogTitle>

      <div className="flex-1 overflow-y-auto p-5 sm:p-6 pt-7 sm:pt-6 space-y-4">
        {/* Mode Switcher for already converted leads */}
        {isAlreadyConverted && (
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md dark:bg-zinc-800 mr-6">
            <button
              type="button"
              onClick={() => setMode("repeat")}
              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                mode === "repeat"
                  ? "bg-white text-primary shadow-2xs dark:bg-zinc-900"
                  : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
              }`}
            >
              Repeat / Top-up Deal
            </button>
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={`flex-1 py-1.5 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                mode === "edit"
                  ? "bg-white text-primary shadow-2xs dark:bg-zinc-900"
                  : "text-slate-600 hover:text-slate-900 dark:text-zinc-400"
              }`}
            >
              Edit Deal
            </button>
          </div>
        )}

        {/* Services */}
        <div className="space-y-2">
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 pr-6">
            <Layers className="h-3.5 w-3.5 text-primary" />
            <span>Services</span>
          </label>
          {serviceKeys.length === 0 ? (
            <div className="rounded-sm bg-slate-50 dark:bg-zinc-900 px-3 py-2.5 text-xs text-slate-500 flex items-center justify-between gap-2">
              <span>No services created yet.</span>
              <Link href="/services" className="text-primary font-semibold hover:underline">
                Create service
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {serviceKeys.map((serviceKey) => {
                const meta = getServiceMeta(serviceKey);
                const isChecked =
                  mode === "repeat"
                    ? repeatServicesToAdd.includes(serviceKey)
                    : selectedServices.includes(serviceKey);
                const onToggle = () =>
                  mode === "repeat"
                    ? toggleRepeatService(serviceKey)
                    : toggleInitialService(serviceKey);

                return (
                  <button
                    key={serviceKey}
                    type="button"
                    onClick={onToggle}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs transition-all cursor-pointer select-none ${meta.badgeClass} ${
                      isChecked
                        ? "ring-2 ring-primary/60 font-bold shadow-2xs"
                        : "opacity-85 hover:opacity-100 font-medium"
                    }`}
                  >
                    {isChecked ? (
                      <CheckCircle2 className="size-3.5 shrink-0" />
                    ) : (
                      <Plus className="size-3.5 shrink-0 opacity-75" />
                    )}
                    <span className="whitespace-nowrap">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Deal & Advance Inputs */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <IndianRupee className="h-3 w-3 text-primary" />
              <span>{mode === "repeat" ? "New Deal (+₹)" : "Deal Amount (₹)"}</span>
            </label>
            <Input
              type="number"
              min="0"
              placeholder={mode === "repeat" ? "2500" : "15000"}
              value={mode === "repeat" ? additionalDealAmount || "" : dealAmount || ""}
              onChange={(e) =>
                mode === "repeat"
                  ? setAdditionalDealAmount(Number(e.target.value))
                  : setDealAmount(Number(e.target.value))
              }
              className="h-9 text-xs font-semibold rounded-sm bg-slate-50/60 focus:bg-white dark:bg-zinc-900 tabular-nums"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
              <IndianRupee className="h-3 w-3 text-emerald-600" />
              <span>Advance Paid (₹)</span>
            </label>
            <Input
              type="number"
              min="0"
              placeholder="0"
              value={
                mode === "repeat"
                  ? additionalReceivedAmount === 0
                    ? "0"
                    : additionalReceivedAmount || ""
                  : receivedAmount === 0
                  ? "0"
                  : receivedAmount || ""
              }
              onChange={(e) =>
                mode === "repeat"
                  ? setAdditionalReceivedAmount(Number(e.target.value))
                  : setReceivedAmount(Number(e.target.value))
              }
              className="h-9 text-xs font-semibold rounded-sm bg-slate-50/60 focus:bg-white dark:bg-zinc-900 tabular-nums"
            />
          </div>
        </div>

        {/* Financial Summary Strip */}
        <div
          className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-sm text-xs ${
            calculatedPaymentStatus === "paid"
              ? "bg-emerald-50/80 dark:bg-emerald-950/30"
              : calculatedPaymentStatus === "partial"
              ? "bg-amber-50/80 dark:bg-amber-950/30"
              : "bg-rose-50/60 dark:bg-rose-950/25"
          }`}
        >
          <div className="grid grid-cols-3 gap-4 flex-1 min-w-0 tabular-nums">
            <div className="flex flex-col">
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                Total
              </span>
              <strong className="text-sm font-extrabold text-slate-900 dark:text-zinc-100">
                {formatINR(combinedDealAmount)}
              </strong>
            </div>
            <div className="flex flex-col">
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                Paid
              </span>
              <strong className="text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatINR(combinedReceivedAmount)}
              </strong>
            </div>
            <div className="flex flex-col">
              <span className="text-[10.5px] font-medium text-slate-500 dark:text-zinc-400">
                Due
              </span>
              <strong className="text-sm font-extrabold text-rose-600 dark:text-rose-400">
                {formatINR(combinedPendingAmount)}
              </strong>
            </div>
          </div>
          <GlobalBadge
            size="xs"
            variant={
              calculatedPaymentStatus === "paid"
                ? "success"
                : calculatedPaymentStatus === "partial"
                ? "warning"
                : "error"
            }
            className="border-0 uppercase tracking-wider shrink-0"
            text={calculatedPaymentStatus}
          />
        </div>

        {/* Optional Repeat Remark */}
        {mode === "repeat" && (
          <div className="space-y-1">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Remark (Optional)
            </label>
            <Input
              placeholder="e.g. Month 2 renewal / second branch..."
              value={repeatNotes}
              onChange={(e) => setRepeatNotes(e.target.value)}
              className="h-9 text-xs rounded-sm bg-slate-50/60 focus:bg-white dark:bg-zinc-900"
            />
          </div>
        )}
      </div>

      <div className="border-t border-slate-200/70 dark:border-zinc-800 p-3 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0 sm:rounded-b-sm">
        <GlobalButton
          fullWidth
          variant="outline"
          size="lg"
          className="rounded-sm text-sm"
          leftIcon={<X className="size-4" />}
          text="Cancel"
          action={onClose}
        />
        <GlobalButton
          fullWidth
          variant="default"
          size="lg"
          className="rounded-sm text-sm"
          leftIcon={<CheckCircle2 className="size-4" />}
          text={
            mode === "repeat"
              ? `Save (+${formatINR(additionalDealAmount || 0)})`
              : "Save Deal"
          }
          action={handleSave}
        />
      </div>
    </div>
  );
}

export function ConvertedModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: ConvertedModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="p-0 gap-0 overflow-hidden flex flex-col bg-white dark:bg-zinc-900 inset-0 translate-x-0 translate-y-0 h-dvh w-full max-w-none rounded-none border-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-[500px] sm:rounded-md sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-xl"
      >
        <ConvertedForm
          key={`${lead.id}-${isOpen}`}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
