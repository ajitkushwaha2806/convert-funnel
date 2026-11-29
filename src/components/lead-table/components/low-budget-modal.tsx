"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead } from "@/types/lead";
import { formatINR } from "../constants/lead-table.constants";
import {
  Tag,
  Wallet,
  IndianRupee,
  Clock,
  Sparkles,
  AlertCircle,
  FileText,
} from "lucide-react";

interface LowBudgetModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}

function LowBudgetForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}) {
  const [customerBudget, setCustomerBudget] = useState<number>(
    lead.customerBudget || 0
  );
  const [serviceCharge, setServiceCharge] = useState<number>(
    lead.serviceCharge || lead.dealAmount || 3000
  );
  const [notes, setNotes] = useState<string>(
    lead.notes || "Customer interested but budget is low. Call back when discount/offer is active."
  );
  const [followUpDate, setFollowUpDate] = useState<string>("");
  const [followUpTime, setFollowUpTime] = useState<string>("17:00");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (lead.paymentDueDate) {
      const d = new Date(lead.paymentDueDate);
      if (!isNaN(d.getTime())) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        setFollowUpDate(`${year}-${month}-${day}`);
        const hours = String(d.getHours()).padStart(2, "0");
        const mins = String(d.getMinutes()).padStart(2, "0");
        setFollowUpTime(`${hours}:${mins}`);
      }
    }
  }, [lead]);

  const gap = Math.max(0, serviceCharge - customerBudget);
  const discountPercent =
    serviceCharge > 0 ? Math.round((gap / serviceCharge) * 100) : 0;

  const handleSave = () => {
    if (customerBudget <= 0) {
      setError("Please enter customer's budget (e.g. ₹1,500)");
      return;
    }
    if (serviceCharge <= 0) {
      setError("Please enter standard service charge (e.g. ₹3,000)");
      return;
    }

    let combinedDueDate: string | undefined = undefined;
    if (followUpDate) {
      const [year, month, day] = followUpDate.split("-").map(Number);
      const [hours, minutes] = (followUpTime || "17:00").split(":").map(Number);
      combinedDueDate = new Date(year, month - 1, day, hours || 17, minutes || 0, 0, 0).toISOString();
    }

    onConfirm({
      status: "low_budget",
      customerBudget,
      serviceCharge,
      notes: notes.trim(),
      ...(combinedDueDate ? { paymentDueDate: combinedDueDate } : {}),
    });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2 text-amber-600">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 border border-amber-200">
            <Tag className="h-4 w-4 text-amber-600" />
          </span>
          <div>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Mark as Low Budget Lead
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Save customer&apos;s budget vs service charge to easily reach out during offer runs.
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="space-y-4 py-2">
        {/* Customer & Restaurant Overview */}
        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs flex items-center justify-between dark:bg-slate-900/60 dark:border-slate-800">
          <div>
            <span className="font-bold text-slate-900 dark:text-slate-100">
              {lead.restaurantName || lead.company}
            </span>
            <span className="text-slate-500 ml-1.5">• {lead.name}</span>
          </div>
          <span className="font-semibold text-indigo-600">{lead.phone}</span>
        </div>

        {error && (
          <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 2 Side-by-Side Budget Inputs */}
        <div className="grid grid-cols-2 gap-3">
          {/* Customer Budget */}
          <div className="space-y-1.5 p-3 rounded-lg border border-amber-200/90 bg-amber-50/40 dark:bg-amber-950/20 dark:border-amber-900/50">
            <label className="text-xs font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <Wallet className="h-3.5 w-3.5 text-amber-600" />
              Customer Budget (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={customerBudget || ""}
                onChange={(e) => {
                  setCustomerBudget(Number(e.target.value));
                  setError(null);
                }}
                placeholder="e.g. 1500"
                className="w-full rounded-md border border-amber-300 bg-white py-1.5 pl-6 pr-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500 dark:bg-slate-900 dark:border-amber-800 dark:text-slate-100"
              />
            </div>
            <span className="text-[10px] text-amber-700/80 font-medium block">
              What customer can pay right now
            </span>
          </div>

          {/* Standard Service Charge */}
          <div className="space-y-1.5 p-3 rounded-lg border border-indigo-200/90 bg-indigo-50/40 dark:bg-indigo-950/20 dark:border-indigo-900/50">
            <label className="text-xs font-bold text-indigo-900 dark:text-indigo-200 flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5 text-indigo-600" />
              Service Charge (₹) *
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="100"
                value={serviceCharge || ""}
                onChange={(e) => {
                  setServiceCharge(Number(e.target.value));
                  setError(null);
                }}
                placeholder="e.g. 3000"
                className="w-full rounded-md border border-indigo-300 bg-white py-1.5 pl-6 pr-2.5 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 dark:bg-slate-900 dark:border-indigo-800 dark:text-slate-100"
              />
            </div>
            <span className="text-[10px] text-indigo-700/80 font-medium block">
              Standard price of the service
            </span>
          </div>
        </div>

        {/* Visual Discount Gap Card */}
        <div className="p-3 rounded-lg border border-dashed border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50/60 dark:from-amber-950/30 dark:to-orange-950/20 dark:border-amber-800/80">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Discount Margin Required:
            </span>
            <span className="font-bold text-amber-900 dark:text-amber-200 tabular-nums">
              {formatINR(gap)} ({discountPercent}% off)
            </span>
          </div>
          <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-1">
            When you run an offer or discount campaign near {formatINR(customerBudget || 0)}, this client can be converted immediately!
          </p>
        </div>

        {/* Follow-up / Offer Callback Date */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Scheduled Offer Follow-up (Optional)
            </span>
            <span className="text-[10px] text-slate-400">Reminder in pipeline</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <DatePicker
              value={followUpDate}
              onChange={setFollowUpDate}
              placeholder="Reminder date"
            />
            <TimePicker value={followUpTime} onChange={setFollowUpTime} />
          </div>
          <div className="flex items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() + 3);
                setFollowUpDate(
                  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
                    d.getDate()
                  ).padStart(2, "0")}`
                );
                setFollowUpTime("17:00");
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
            >
              In 3 Days
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() + 7);
                setFollowUpDate(
                  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
                    d.getDate()
                  ).padStart(2, "0")}`
                );
                setFollowUpTime("17:00");
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
            >
              Next Week
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date();
                d.setMonth(d.getMonth() + 1);
                setFollowUpDate(
                  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
                    d.getDate()
                  ).padStart(2, "0")}`
                );
                setFollowUpTime("17:00");
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
            >
              Next Month
            </button>
          </div>
        </div>

        {/* Discussion / Offer Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            Offer Discussion Notes
          </label>
          <textarea
            className="flex min-h-[70px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            placeholder="e.g. Owner says budget is ₹1,500 maximum. Ready if we offer combo discount or festive special."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </div>

      <DialogFooter className="gap-2 sm:gap-0 pt-2 border-t border-slate-100 dark:border-slate-800">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onClose}
          className="h-8 text-xs font-semibold cursor-pointer"
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={handleSave}
          className="h-8 text-xs font-semibold bg-amber-600 hover:bg-amber-700 text-white cursor-pointer shadow-sm gap-1.5"
        >
          <Tag className="h-3.5 w-3.5" />
          <span>Save as Low Budget Lead</span>
        </Button>
      </DialogFooter>
    </>
  );
}

export function LowBudgetModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: LowBudgetModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-5">
        <LowBudgetForm lead={lead} onClose={onClose} onConfirm={onConfirm} />
      </DialogContent>
    </Dialog>
  );
}

