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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Lead } from "@/types/lead";
import { TRUST_ISSUE_REASONS } from "../constants/lead-table.constants";
import {
  ShieldAlert,
  AlertTriangle,
  Clock,
  FileCheck2,
  HelpCircle,
  Phone,
} from "lucide-react";

interface TrustIssueModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}

function TrustIssueForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updatedLead: Partial<Lead>) => void;
}) {
  const [reason, setReason] = useState<string>(
    lead.trustIssueReason || TRUST_ISSUE_REASONS[0]
  );
  const [notes, setNotes] = useState<string>(
    lead.trustIssueNotes ||
      lead.notes ||
      "Customer refused to pay advance. Doubts agency credibility or fears online scam."
  );
  const [followUpDate, setFollowUpDate] = useState<string>("");
  const [followUpTime, setFollowUpTime] = useState<string>("17:00");
  const [sharedGST, setSharedGST] = useState(false);
  const [sharedVideoProof, setSharedVideoProof] = useState(false);
  const [offeredSplitPayment, setOfferedSplitPayment] = useState(false);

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

  const handleSave = () => {
    let combinedDueDate: string | undefined = undefined;
    if (followUpDate) {
      const [year, month, day] = followUpDate.split("-").map(Number);
      const [hours, minutes] = (followUpTime || "17:00").split(":").map(Number);
      combinedDueDate = new Date(
        year,
        month - 1,
        day,
        hours || 17,
        minutes || 0,
        0,
        0
      ).toISOString();
    }

    const trustActions: string[] = [];
    if (sharedGST) trustActions.push("Sent GST/Registration Proof");
    if (sharedVideoProof) trustActions.push("Sent Video Testimonials & Portfolio");
    if (offeredSplitPayment) trustActions.push("Offered 2-Part Milestone Payment");

    const fullNotes = [
      notes.trim(),
      trustActions.length > 0 ? `[Trust Actions: ${trustActions.join(", ")}]` : "",
    ]
      .filter(Boolean)
      .join(" ");

    onConfirm({
      status: "trust_issue",
      trustIssueReason: reason,
      trustIssueNotes: fullNotes,
      notes: fullNotes,
      ...(combinedDueDate ? { paymentDueDate: combinedDueDate } : {}),
    });
    onClose();
  };

  return (
    <>
      <DialogHeader>
        <div className="flex items-center gap-2.5 text-rose-600">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 border border-rose-200">
            <ShieldAlert className="h-4.5 w-4.5 text-rose-600" />
          </span>
          <div>
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100">
              Customer Trust Issue & Advance Refused
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500">
              Record specific trust hesitation, advance refusal reason & plan trust-building outreach.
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

        {/* Primary Trust Issue Reason */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5 text-rose-600" />
            <span>Primary Trust Hesitation Reason *</span>
          </label>
          <Select value={reason} onValueChange={setReason}>
            <SelectTrigger className="h-9 text-xs">
              <SelectValue placeholder="Select primary hesitation" />
            </SelectTrigger>
            <SelectContent>
              {TRUST_ISSUE_REASONS.map((r) => (
                <SelectItem key={r} value={r} className="text-xs">
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Trust Resolution Quick Actions */}
        <div className="p-3 rounded-lg border border-rose-200/90 bg-rose-50/40 dark:bg-rose-950/20 dark:border-rose-900/50 space-y-2">
          <span className="text-xs font-bold text-rose-900 dark:text-rose-200 flex items-center gap-1.5">
            <FileCheck2 className="h-3.5 w-3.5 text-rose-600" />
            <span>Trust Building Kit & Concessions</span>
          </span>

          <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sharedGST}
                onChange={(e) => setSharedGST(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Send Company GST & MSME Certificate on WhatsApp</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={sharedVideoProof}
                onChange={(e) => setSharedVideoProof(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Send Restaurant Owner Video Testimonials & Live Menu Proof</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={offeredSplitPayment}
                onChange={(e) => setOfferedSplitPayment(e.target.checked)}
                className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
              />
              <span>Offer 2-Part Milestone Payment (Small ₹500 token, rest post-proof)</span>
            </label>
          </div>
        </div>

        {/* Follow-up / Callback Schedule */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-600" />
              Callback to Follow-up on Trust Credentials
            </span>
            <span className="text-[10px] text-slate-400">Optional</span>
          </label>
          <div className="grid grid-cols-2 gap-2">
            <DatePicker
              value={followUpDate}
              onChange={setFollowUpDate}
              placeholder="Callback date"
            />
            <TimePicker value={followUpTime} onChange={setFollowUpTime} />
          </div>
          <div className="flex items-center gap-1 pt-0.5">
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const dStr = `${now.getFullYear()}-${String(
                  now.getMonth() + 1
                ).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
                setFollowUpDate(dStr);
                setFollowUpTime("18:00");
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
            >
              Today 6 PM
            </button>
            <button
              type="button"
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() + 1);
                setFollowUpDate(
                  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
                    2,
                    "0"
                  )}-${String(d.getDate()).padStart(2, "0")}`
                );
                setFollowUpTime("11:00");
              }}
              className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
            >
              Tomorrow 11 AM
            </button>
          </div>
        </div>

        {/* Discussion / Hesitation Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Discussion & Objection Notes
          </label>
          <textarea
            className="flex min-h-[70px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-xs shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            placeholder="e.g. Owner says was scammed earlier by another agent. Demands FSSAI work done first or physical visit..."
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
          className="h-8 text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer shadow-sm gap-1.5"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>Save Trust Issue Tag</span>
        </Button>
      </DialogFooter>
    </>
  );
}

export function TrustIssueModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: TrustIssueModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md p-5">
        <TrustIssueForm lead={lead} onClose={onClose} onConfirm={onConfirm} />
      </DialogContent>
    </Dialog>
  );
}

