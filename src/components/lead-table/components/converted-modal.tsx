"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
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
  const isAlreadyConverted = lead.status === "converted" || (lead.dealAmount && lead.dealAmount > 0);

  // If already converted, default to 'repeat' mode. Otherwise 'initial'.
  const [mode, setMode] = useState<"initial" | "repeat" | "edit">(
    isAlreadyConverted ? "repeat" : "initial"
  );

  // Fields for initial or direct edit
  const [dealAmount, setDealAmount] = useState<number>(lead.dealAmount || 0);
  const [receivedAmount, setReceivedAmount] = useState<number>(lead.receivedAmount || 0);
  const [selectedServices, setSelectedServices] = useState<ServiceType[]>(
    lead.services || ["fssai_license"]
  );

  // Fields for Repeat / Top-up deal
  const [additionalDealAmount, setAdditionalDealAmount] = useState<number>(0);
  const [additionalReceivedAmount, setAdditionalReceivedAmount] = useState<number>(0);
  const [repeatServicesToAdd, setRepeatServicesToAdd] = useState<ServiceType[]>([]);
  const [repeatNotes, setRepeatNotes] = useState<string>("");

  // Payment reminder date & time
  const [paymentDueDate, setPaymentDueDate] = useState<string>(
    lead.paymentDueDate ? lead.paymentDueDate.slice(0, 10) : ""
  );
  const [paymentDueTime, setPaymentDueTime] = useState<string>(
    lead.paymentDueDate && lead.paymentDueDate.includes("T")
      ? lead.paymentDueDate.slice(11, 16)
      : "17:00"
  );

  // Toggles for services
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

  // Calculations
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
    <>
      <DialogHeader className="pb-1">
        <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
          {lead.restaurantName || lead.name}
        </DialogTitle>
        <DialogDescription className="sr-only">
          Convert lead and payment terms
        </DialogDescription>
      </DialogHeader>

      {/* Mode Switcher for already converted leads */}
      {isAlreadyConverted && (
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg dark:bg-slate-800 my-1">
          <button
            type="button"
            onClick={() => setMode("repeat")}
            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all cursor-pointer ${
              mode === "repeat"
                ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-400"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            🚀 Add Repeat / Top-up Deal
          </button>
          <button
            type="button"
            onClick={() => setMode("edit")}
            className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-all cursor-pointer ${
              mode === "edit"
                ? "bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-400"
                : "text-slate-600 hover:text-slate-900 dark:text-slate-400"
            }`}
          >
            ✏️ Edit Deal Details
          </button>
        </div>
      )}

      <div className="space-y-4 py-2">
        {mode === "repeat" ? (
          /* ================= REPEAT / TOP-UP DEAL FORM ================= */
          <>
            {/* Existing Deal Snapshot */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-2 dark:bg-slate-900/40 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  Existing Paid / Agreed:
                </span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {formatINR(previousDeal)} (Rec: {formatINR(previousReceived)})
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-200/60 dark:border-slate-800">
                <span className="text-[11px] text-slate-500 font-medium">Active Services:</span>
                {(lead.services || []).map((s) => {
                  const cfg = SERVICES_CONFIG[s];
                  if (!cfg) return null;
                  return (
                    <span
                      key={s}
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200"
                    >
                      ✓ {cfg.short}
                    </span>
                  );
                })}
              </div>
            </div>

            {/* Select Additional Services */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-indigo-600" />
                  Service(s) Included in this Order
                </span>
                <span className="text-[11px] text-muted-foreground font-normal">
                  Select all services for this deal (repeat orders allowed)
                </span>
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs border rounded-lg p-2.5 bg-muted/20">
                {(Object.keys(SERVICES_CONFIG) as ServiceType[]).map((serviceKey) => {
                  const config = SERVICES_CONFIG[serviceKey];
                  const isPreviouslyEnrolled = lead.services?.includes(serviceKey);
                  const isChecked = repeatServicesToAdd.includes(serviceKey);

                  return (
                    <label
                      key={serviceKey}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border transition-all cursor-pointer select-none ${
                        isChecked
                          ? `${config.color} font-semibold shadow-2xs`
                          : "border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => toggleRepeatService(serviceKey)}
                      />
                      <ServiceSolidIcon service={serviceKey} className="h-3.5 w-3.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <span className="block truncate text-xs">{config.label}</span>
                        {isPreviouslyEnrolled && (
                          <span className="text-[10px] text-indigo-600 font-medium block dark:text-indigo-400">
                            (Active • Can re-order)
                          </span>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* New Deal Amount & Advance */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-indigo-600" />
                  New Deal Amount (+₹)
                </label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 2500"
                  value={additionalDealAmount || ""}
                  onChange={(e) => setAdditionalDealAmount(Number(e.target.value))}
                  className="h-9 font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                  Advance Received for this Deal (₹)
                </label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 1000 (or 0 for zero advance)"
                  value={additionalReceivedAmount === 0 ? "0" : additionalReceivedAmount || ""}
                  onChange={(e) => setAdditionalReceivedAmount(Number(e.target.value))}
                  className="h-9 font-semibold"
                />
              </div>
            </div>

            {/* Combined Balance Calculation Card */}
            <div className="rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50/60 to-purple-50/40 p-3 dark:from-indigo-950/30 dark:to-purple-950/20 dark:border-indigo-800 space-y-2">
              <span className="text-[11px] font-bold text-indigo-900 uppercase tracking-wider block dark:text-indigo-300">
                New Combined Account Breakdown
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-center">
                <div className="p-2 rounded-lg bg-white/90 border border-indigo-100 shadow-2xs dark:bg-slate-900">
                  <span className="text-[10px] text-slate-500 block">Total Lifetime Value</span>
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {formatINR(combinedDealAmount)}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-emerald-50/80 border border-emerald-100 shadow-2xs dark:bg-emerald-950/30">
                  <span className="text-[10px] text-emerald-700 block">Total Received</span>
                  <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300">
                    {formatINR(combinedReceivedAmount)}
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-rose-50/80 border border-rose-100 shadow-2xs dark:bg-rose-950/30">
                  <span className="text-[10px] text-rose-700 block">New Pending Balance</span>
                  <span className="text-sm font-bold text-rose-700 dark:text-rose-300">
                    {formatINR(combinedPendingAmount)}
                  </span>
                </div>
              </div>
            </div>

            {/* Optional Repeat Deal Notes */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground">
                Repeat Order Notes / Remarks (Optional)
              </label>
              <Input
                placeholder="e.g. Month 2 account handling renewal / Zomato onboarding for second branch..."
                value={repeatNotes}
                onChange={(e) => setRepeatNotes(e.target.value)}
                className="h-8 text-xs"
              />
            </div>
          </>
        ) : (
          /* ================= INITIAL OR DIRECT EDIT FORM ================= */
          <>
            {/* Services Enrolled */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" />
                Services Enrolled
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs border rounded-lg p-2.5 bg-muted/20">
                {(Object.keys(SERVICES_CONFIG) as ServiceType[]).map((serviceKey) => {
                  const config = SERVICES_CONFIG[serviceKey];
                  const isChecked = selectedServices.includes(serviceKey);
                  return (
                    <label
                      key={serviceKey}
                      className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer transition-all ${
                        isChecked
                          ? `${config.color} font-semibold shadow-2xs`
                          : "border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
                      }`}
                    >
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => toggleInitialService(serviceKey)}
                      />
                      <ServiceSolidIcon service={serviceKey} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{config.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Deal & Received Amount Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-muted-foreground" />
                  Total Deal Amount (₹)
                </label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 15000"
                  value={dealAmount || ""}
                  onChange={(e) => setDealAmount(Number(e.target.value))}
                  className="h-9 font-semibold"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground flex items-center gap-1">
                  <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
                  Received Advance (₹)
                </label>
                <Input
                  type="number"
                  min="0"
                  placeholder="e.g. 5000 (or 0 for zero advance)"
                  value={receivedAmount === 0 ? "0" : receivedAmount || ""}
                  onChange={(e) => setReceivedAmount(Number(e.target.value))}
                  className="h-9 font-semibold"
                />
              </div>
            </div>

            {/* Pending Amount Summary Card */}
            <div className="rounded-lg border bg-muted/40 p-3 flex items-center justify-between">
              <div>
                <span className="text-xs text-muted-foreground font-medium block">
                  Pending Balance
                </span>
                <span className="text-lg font-bold text-rose-600 dark:text-rose-400">
                  {formatINR(Math.max(0, (dealAmount || 0) - (receivedAmount || 0)))}
                </span>
              </div>
              <div className="text-right">
                <span className="text-xs text-muted-foreground font-medium block">
                  Payment Status
                </span>
                <span
                  className={`text-xs font-semibold uppercase px-2 py-0.5 rounded-full ${
                    receivedAmount >= dealAmount && dealAmount > 0
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : receivedAmount > 0
                      ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                      : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                  }`}
                >
                  {receivedAmount >= dealAmount && dealAmount > 0
                    ? "Fully Paid"
                    : receivedAmount > 0
                    ? "Advance Paid"
                    : "Unpaid"}
                </span>
              </div>
            </div>
          </>
        )}

        {/* Payment Follow-up Due Date & Time */}
        <div className="space-y-2 rounded-xl border border-slate-200 p-3 bg-slate-50/50 dark:bg-slate-900/40 dark:border-slate-800">
          <label className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-amber-600" />
            {combinedPendingAmount > 0
              ? "Follow-up Payment Reminder (Date & Time)"
              : "Next Check-in / Service Renewal Reminder"}
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                Reminder Date
              </span>
              <DatePicker
                value={paymentDueDate}
                onChange={setPaymentDueDate}
                placeholder="Select follow-up date"
              />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                Reminder Time
              </span>
              <TimePicker value={paymentDueTime} onChange={setPaymentDueTime} />
            </div>
          </div>
        </div>
      </div>

      <DialogFooter className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
        <Button variant="outline" onClick={onClose} size="sm">
          Cancel
        </Button>
        <Button
          onClick={handleSave}
          size="sm"
          className="bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-600/20 font-semibold cursor-pointer w-full sm:w-auto"
        >
          {mode === "repeat"
            ? `Confirm Repeat Deal (+${formatINR(additionalDealAmount || 0)})`
            : "Confirm & Save Converted Lead"}
        </Button>
      </DialogFooter>
    </>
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
      <DialogContent className="w-[95vw] max-w-xl max-h-[90vh] overflow-y-auto p-4 sm:p-6 rounded-2xl">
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
