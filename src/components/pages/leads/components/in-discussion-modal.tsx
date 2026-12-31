"use client";

import { useEffect, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { Lead } from "@/components/pages/leads/leads.types";
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  IndianRupee,
  Loader2,
  MessageSquare,
  Send,
} from "lucide-react";

interface InDiscussionModalProps {
  lead: Lead | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}

const QUICK_REMARKS = [
  "Interested — Shared pricing & details",
  "Requested demo / portfolio",
  "Discussing with business partner",
  "Sent proposal on WhatsApp",
];

function InDiscussionForm({
  lead,
  onClose,
  onConfirm,
}: {
  lead: Lead;
  onClose: () => void;
  onConfirm: (updates: Partial<Lead>) => void;
}) {
  const { activeOrg, activeOrgId } = useOrganisation();
  const autoTriggerPaymentLink = Boolean(
    activeOrg?.autoTriggerPaymentLinkOnDiscussion
  );
  const [hasAssignedRazorpay, setHasAssignedRazorpay] = useState(false);

  useEffect(() => {
    const orgId = lead.organisationId || activeOrgId;
    if (!orgId) {
      setHasAssignedRazorpay(false);
      return;
    }
    let cancelled = false;
    fetch(
      `/api/integrations/razorpay?scope=me&organisationId=${encodeURIComponent(orgId)}`,
      { cache: "no-store" }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) {
          setHasAssignedRazorpay(Boolean(data?.account));
        }
      })
      .catch(() => {
        if (!cancelled) setHasAssignedRazorpay(false);
      });
    return () => {
      cancelled = true;
    };
  }, [lead.organisationId, activeOrgId]);
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;

  const [date, setDate] = useState<string>(todayStr);
  const [time, setTime] = useState<string>("17:00");
  const [remark, setRemark] = useState<string>(lead.notes || "");
  const [dealAmount, setDealAmount] = useState<string>(
    lead.dealAmount && lead.dealAmount > 0 ? String(lead.dealAmount) : ""
  );
  const [collectNowAmount, setCollectNowAmount] = useState<string>(
    lead.collectNowAmount && lead.collectNowAmount > 0 ? String(lead.collectNowAmount) : ""
  );
  const [error, setError] = useState<string | null>(null);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [isSendingLink, setIsSendingLink] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [generatedLinkUrl, setGeneratedLinkUrl] = useState<string>(
    lead.paymentLinkUrl || ""
  );
  const [copiedLink, setCopiedLink] = useState(false);

  const setQuickTime = (type: "1h" | "today5pm" | "today7pm" | "tom11am" | "tom4pm") => {
    const current = new Date();
    if (type === "1h") {
      current.setHours(current.getHours() + 1);
      const dStr = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, "0")}-${String(
        current.getDate()
      ).padStart(2, "0")}`;
      const tStr = `${String(current.getHours()).padStart(2, "0")}:00`;
      setDate(dStr);
      setTime(tStr);
    } else if (type === "today5pm") {
      setDate(todayStr);
      setTime("17:00");
    } else if (type === "today7pm") {
      setDate(todayStr);
      setTime("19:00");
    } else if (type === "tom11am") {
      const tom = new Date(current);
      tom.setDate(tom.getDate() + 1);
      const dStr = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, "0")}-${String(
        tom.getDate()
      ).padStart(2, "0")}`;
      setDate(dStr);
      setTime("11:00");
    } else if (type === "tom4pm") {
      const tom = new Date(current);
      tom.setDate(tom.getDate() + 1);
      const dStr = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, "0")}-${String(
        tom.getDate()
      ).padStart(2, "0")}`;
      setDate(dStr);
      setTime("16:00");
    }
  };

  const parsedDeal = Math.max(0, Number(dealAmount) || 0);
  const parsedCollectNow = Math.max(0, Number(collectNowAmount) || 0);

  const buildScheduledIso = () => {
    if (!date) return undefined;
    const [year, month, day] = date.split("-").map(Number);
    const [hours, minutes] = (time || "17:00").split(":").map(Number);
    return new Date(year, month - 1, day, hours, minutes, 0, 0).toISOString();
  };

  const handleSendPaymentLink = async () => {
    setLinkError(null);
    if (parsedCollectNow < 1) {
      setAmountError("Enter amount to collect now (min ₹1).");
      return;
    }
    if (parsedDeal > 0 && parsedCollectNow > parsedDeal) {
      setAmountError("Amount to collect now cannot exceed deal amount.");
      return;
    }

    setIsSendingLink(true);
    try {
      const res = await fetch("/api/integrations/razorpay/payment-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: lead.id,
          organisationId: lead.organisationId,
          amount: parsedCollectNow,
          dealAmount: parsedDeal,
          notifyCustomer: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to send payment link");
      }
      setGeneratedLinkUrl(data.paymentLinkUrl || "");
      const trimmedRemark =
        remark.trim() ||
        `Sent Razorpay payment link for ₹${parsedCollectNow.toLocaleString("en-IN")}`;
      if (!remark.trim()) setRemark(trimmedRemark);

      onConfirm({
        status: "in_discussion",
        paymentDueDate: buildScheduledIso(),
        notes: trimmedRemark,
        dealAmount: parsedDeal,
        collectNowAmount: parsedCollectNow,
        paymentLinkId: data.paymentLinkId,
        paymentLinkUrl: data.paymentLinkUrl,
        paymentLinkStatus: "created",
        paymentLinkAmount: parsedCollectNow,
      });
      return true;
    } catch (err: unknown) {
      setLinkError(
        err instanceof Error ? err.message : "Failed to send payment link"
      );
      return false;
    } finally {
      setIsSendingLink(false);
    }
  };

  const handleCopyLink = async () => {
    if (!generatedLinkUrl) return;
    try {
      await navigator.clipboard.writeText(generatedLinkUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const whatsappShareUrl = (() => {
    if (!generatedLinkUrl) return "";
    const digits = (lead.phone || "").replace(/\D/g, "");
    const phone =
      digits.length === 10
        ? `91${digits}`
        : digits.length >= 10
        ? digits
        : "";
    const text = encodeURIComponent(
      `Hi ${lead.name || lead.restaurantName || ""}, please complete your payment of ₹${(
        parsedCollectNow || lead.paymentLinkAmount || 0
      ).toLocaleString("en-IN")} using this Razorpay link: ${generatedLinkUrl}`
    );
    return phone
      ? `https://wa.me/${phone}?text=${text}`
      : `https://wa.me/?text=${text}`;
  })();

  const handleSave = async () => {
    const trimmedRemark = remark.trim();
    if (!trimmedRemark) {
      setError("Please add a discussion remark before saving.");
      return;
    }

    if (hasAssignedRazorpay && autoTriggerPaymentLink) {
      if (parsedDeal < 1) {
        setAmountError("Deal amount is required.");
        return;
      }
      if (parsedCollectNow < 1) {
        setAmountError("Amount to collect now is required.");
        return;
      }
    }

    if (hasAssignedRazorpay && parsedDeal > 0 && parsedCollectNow > parsedDeal) {
      setAmountError("Amount to collect now cannot exceed deal amount.");
      return;
    }

    if (hasAssignedRazorpay && autoTriggerPaymentLink) {
      const ok = await handleSendPaymentLink();
      if (ok) onClose();
      return;
    }

    onConfirm({
      status: "in_discussion",
      paymentDueDate: buildScheduledIso(),
      notes: trimmedRemark,
      ...(hasAssignedRazorpay
        ? { dealAmount: parsedDeal, collectNowAmount: parsedCollectNow }
        : {}),
    });
    onClose();
  };

  return (
    <div className="flex flex-col justify-between h-full sm:h-auto overflow-hidden">
      {/* Clean Mobile-App Header */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-2 shrink-0 pr-11">
        <div className="min-w-0">
          <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
            Mark In Discussion
          </DialogTitle>
          <p className="text-[11px] text-slate-400 truncate">
            {lead.restaurantName || lead.name}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
        {/* Discussion Remark */}
        <div className="space-y-2">
          <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            Discussion Remark *
          </label>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_REMARKS.map((r) => {
              const isSelected = remark.trim() === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRemark(r);
                    setError(null);
                  }}
                  className={`text-[11px] px-2.5 py-1 rounded-md border font-medium transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-primary/10 border-primary/40 text-primary font-semibold"
                      : "bg-slate-50 border-slate-200/80 text-slate-600 hover:border-primary/30 hover:text-primary dark:bg-zinc-800/60 dark:border-zinc-700 dark:text-zinc-300"
                  }`}
                >
                  {r}
                </button>
              );
            })}
          </div>

          <div className="relative">
            <MessageSquare className="absolute left-3 top-3 h-3.5 w-3.5 text-slate-400" />
            <textarea
              rows={3}
              value={remark}
              onChange={(e) => {
                setRemark(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Write what was discussed with the client and next steps..."
              className="w-full rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2.5 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />
          </div>
          {error && <p className="text-[11px] font-medium text-rose-600">{error}</p>}
        </div>

        {/* Deal & Payment Link Amount (only when user has an assigned Razorpay account) */}
        {hasAssignedRazorpay && (
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-800/30 p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-200">
              <IndianRupee className="h-3.5 w-3.5 text-primary" />
              <span>Deal &amp; Collection</span>
            </div>
            {parsedDeal > 0 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setCollectNowAmount(String(Math.round(parsedDeal * 0.5)));
                    setAmountError(null);
                  }}
                  className="text-[10.5px] px-2 py-0.5 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-slate-600 dark:text-zinc-300 hover:border-primary/40 hover:text-primary cursor-pointer"
                >
                  50%
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCollectNowAmount(String(parsedDeal));
                    setAmountError(null);
                  }}
                  className="text-[10.5px] px-2 py-0.5 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 font-semibold text-slate-600 dark:text-zinc-300 hover:border-primary/40 hover:text-primary cursor-pointer"
                >
                  100%
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Deal Amount (₹){autoTriggerPaymentLink ? " *" : ""}
              </label>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={dealAmount}
                onChange={(e) => {
                  setDealAmount(e.target.value);
                  if (amountError) setAmountError(null);
                }}
                placeholder="e.g. 5000"
                className="w-full h-10 sm:h-9 px-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Collect Now (₹){autoTriggerPaymentLink ? " *" : ""}
              </label>
              <input
                type="number"
                min={0}
                inputMode="numeric"
                value={collectNowAmount}
                onChange={(e) => {
                  setCollectNowAmount(e.target.value);
                  if (amountError) setAmountError(null);
                }}
                placeholder="e.g. 2500"
                className="w-full h-10 sm:h-9 px-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
          </div>

          {amountError && (
            <p className="text-[11px] font-medium text-rose-600">{amountError}</p>
          )}
          {linkError && (
            <p className="text-[11px] font-medium text-rose-600">{linkError}</p>
          )}

          {!autoTriggerPaymentLink && (
            <>
              <Button
                type="button"
                size="sm"
                disabled={isSendingLink || parsedCollectNow < 1}
                onClick={handleSendPaymentLink}
                className="w-full h-9 gap-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {isSendingLink ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                <span>
                  {generatedLinkUrl
                    ? `Resend Payment Link${parsedCollectNow > 0 ? ` (₹${parsedCollectNow.toLocaleString("en-IN")})` : ""}`
                    : `Send Payment Link${parsedCollectNow > 0 ? ` (₹${parsedCollectNow.toLocaleString("en-IN")})` : ""}`}
                </span>
              </Button>

              {generatedLinkUrl && (
                <div className="rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Payment Link Ready
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 capitalize">
                      {lead.paymentLinkStatus || "created"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={generatedLinkUrl}
                      className="flex-1 h-8 px-2.5 rounded-sm border border-emerald-200/80 dark:border-emerald-800 bg-white dark:bg-zinc-900 text-[11px] font-mono text-slate-700 dark:text-zinc-200 focus:outline-none"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleCopyLink}
                      className="h-8 px-2.5 gap-1 text-[11px] font-semibold rounded-sm cursor-pointer shrink-0"
                    >
                      {copiedLink ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedLink ? "Copied" : "Copy"}</span>
                    </Button>
                    <a
                      href={whatsappShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center h-8 px-2.5 gap-1 rounded-sm bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shrink-0"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>WA</span>
                    </a>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
        )}

        {/* Follow-up Date & Time */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-800/30 p-4 space-y-3.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-zinc-200">
            <Clock className="h-3.5 w-3.5 text-primary" />
            <span>Next Follow-up Schedule</span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { id: "1h" as const, label: "In 1 Hr" },
              { id: "today5pm" as const, label: "Today 5 PM", match: date === todayStr && time === "17:00" },
              { id: "today7pm" as const, label: "Today 7 PM", match: date === todayStr && time === "19:00" },
              { id: "tom11am" as const, label: "Tom 11 AM" },
              { id: "tom4pm" as const, label: "Tom 4 PM" },
            ].map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setQuickTime(preset.id)}
                className={`text-[11px] px-2.5 py-1.5 rounded-md border font-semibold transition-all cursor-pointer ${
                  preset.match
                    ? "bg-primary/10 border-primary/40 text-primary"
                    : "bg-white dark:bg-zinc-900 border-slate-200/90 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:border-primary/40 hover:text-primary"
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Follow-up Date
              </label>
              <DatePicker value={date} onChange={setDate} />
            </div>
            <div className="space-y-1.5">
              <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Follow-up Time
              </label>
              <TimePicker value={time} onChange={setTime} />
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-5 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0 sm:rounded-b-md">
        <Button
          type="button"
          variant="outline"
          disabled={isSendingLink}
          onClick={onClose}
          className="h-10 text-xs font-semibold cursor-pointer rounded-md"
        >
          Cancel
        </Button>
        <Button
          type="button"
          disabled={isSendingLink}
          onClick={handleSave}
          className="h-10 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer rounded-md"
        >
          {isSendingLink && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          <span>Save</span>
        </Button>
      </div>
    </div>
  );
}

export function InDiscussionModal({
  lead,
  isOpen,
  onClose,
  onConfirm,
}: InDiscussionModalProps) {
  if (!lead) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="p-0 gap-0 flex flex-col justify-between bg-white dark:bg-zinc-900 inset-0 translate-x-0 translate-y-0 h-dvh w-full max-w-none rounded-none border-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-[480px] sm:rounded-md sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-xl"
      >
        <InDiscussionForm
          key={lead.id}
          lead={lead}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      </DialogContent>
    </Dialog>
  );
}
