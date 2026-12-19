"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead, PaymentStatus, ServiceType } from "@/types/lead";
import {
  SERVICES_CONFIG,
  formatINR,
} from "../constants/lead-table.constants";
import { ServiceSolidIcon } from "./lead-table-cell-renderers";
import { Clock, IndianRupee, Layers } from "lucide-react";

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
  const isAlreadyConverted =
    lead.status === "converted" || Boolean(lead.dealAmount && lead.dealAmount > 0);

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

  // Reminder date & time
  const [paymentDueDate, setPaymentDueDate] = useState<string>(
    lead.paymentDueDate ? lead.paymentDueDate.slice(0, 10) : ""
  );
  const [paymentDueTime, setPaymentDueTime] = useState<string>(
    lead.paymentDueDate && lead.paymentDueDate.includes("T")
      ? lead.paymentDueDate.slice(11, 16)
      : "17:00"
  );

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
    let combinedIso: string | undefined = undefined;
    if (paymentDueDate) {
      const [year, month, day] = paymentDueDate.split("-").map(Number);
      const [hours, minutes] = (paymentDueTime || "17:00").split(":").map(Number);
      combinedIso = new Date(year, month - 1, day, hours || 17, minutes || 0, 0, 0).toISOString();
    }

    if (mode === "repeat") {
      const allServices = Array.from(new Set([...(lead.services || []), ...repeatServicesToAdd]));
      const addedLabels = repeatServicesToAdd
        .map((s) => SERVICES_CONFIG[s]?.label || s)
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
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-primary" />
            <span>Services</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
            {(Object.keys(SERVICES_CONFIG) as ServiceType[]).map((serviceKey) => {
              const config = SERVICES_CONFIG[serviceKey];
              const isChecked =
                mode === "repeat"
                  ? repeatServicesToAdd.includes(serviceKey)
                  : selectedServices.includes(serviceKey);
              const onToggle = () =>
                mode === "repeat"
                  ? toggleRepeatService(serviceKey)
                  : toggleInitialService(serviceKey);

              return (
                <label
                  key={serviceKey}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-md border transition-all cursor-pointer select-none ${
                    isChecked
                      ? "bg-primary/10 border-primary/40 text-primary font-semibold"
                      : "border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  <Checkbox checked={isChecked} onCheckedChange={onToggle} />
                  <ServiceSolidIcon service={serviceKey} className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate text-xs">{config.label}</span>
                </label>
              );
            })}
          </div>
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
              className="h-9 text-xs font-semibold rounded-md"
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
              className="h-9 text-xs font-semibold rounded-md"
            />
          </div>
        </div>

        {/* Compact Financial Summary Strip */}
        <div className="flex items-center justify-between px-3 py-2 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60 text-xs">
          <div className="flex items-center gap-3 tabular-nums">
            <span>
              <span className="text-slate-400 mr-1">Total:</span>
              <strong className="text-slate-900 dark:text-zinc-100">
                {formatINR(combinedDealAmount)}
              </strong>
            </span>
            <span>
              <span className="text-slate-400 mr-1">Paid:</span>
              <strong className="text-emerald-600">
                {formatINR(combinedReceivedAmount)}
              </strong>
            </span>
            <span>
              <span className="text-slate-400 mr-1">Due:</span>
              <strong className="text-rose-600">
                {formatINR(combinedPendingAmount)}
              </strong>
            </span>
          </div>
          <span
            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
              calculatedPaymentStatus === "paid"
                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                : calculatedPaymentStatus === "partial"
                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
            }`}
          >
            {calculatedPaymentStatus}
          </span>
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
              className="h-9 text-xs rounded-md"
            />
          </div>
        )}

        {/* Follow-up Reminder */}
        <div className="space-y-2 rounded-md border border-slate-200/80 dark:border-zinc-800 p-3 bg-slate-50/40 dark:bg-zinc-900/40">
          <label className="text-xs font-semibold text-slate-800 dark:text-zinc-200 flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>
              {combinedPendingAmount > 0 ? "Payment Reminder" : "Next Check-in (Optional)"}
            </span>
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <DatePicker
              value={paymentDueDate}
              onChange={setPaymentDueDate}
              placeholder="Select date"
            />
            <TimePicker value={paymentDueTime} onChange={setPaymentDueTime} />
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-6 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0 sm:rounded-b-md">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          className="h-10 text-xs font-semibold cursor-pointer rounded-md"
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSave}
          className="h-10 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer rounded-md"
        >
          {mode === "repeat"
            ? `Save (+${formatINR(additionalDealAmount || 0)})`
            : "Save Deal"}
        </Button>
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
