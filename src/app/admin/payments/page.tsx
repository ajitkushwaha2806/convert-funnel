"use client";

import { useCallback, useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { useOrganisation } from "@/contexts/organisation-context";
import { useRealtime } from "@/contexts/realtime-context";
import { Button } from "@/components/ui/button";
import {
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  IndianRupee,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Send,
  User,
  XCircle,
} from "lucide-react";

interface PaymentLinkItem {
  id: string;
  name: string;
  restaurantName: string;
  phone: string;
  leadStatus: string;
  dealAmount: number;
  collectNowAmount: number;
  receivedAmount: number;
  paymentLinkId: string;
  paymentLinkUrl: string;
  paymentLinkStatus: string;
  paymentLinkAmount: number;
  paymentLinkSentAt?: string;
  sentBy?: { name: string; email?: string; initials: string };
  accountLabel?: string;
  assignedTo: { name?: string; initials?: string };
}

interface PaymentLinkSummary {
  totalSent: number;
  totalLinkAmount: number;
  totalDealAmount: number;
  paidCount: number;
  paidAmount: number;
  pendingCount: number;
  pendingAmount: number;
}

const formatINR = (val: number) =>
  `₹${Math.round(val || 0).toLocaleString("en-IN")}`;

const STATUS_BADGES: Record<
  string,
  { label: string; cls: string; icon: "clock" | "check" | "x" }
> = {
  paid: {
    label: "Paid",
    cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    icon: "check",
  },
  partially_paid: {
    label: "Partial",
    cls: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    icon: "clock",
  },
  created: {
    label: "Pending",
    cls: "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    icon: "clock",
  },
  expired: {
    label: "Expired",
    cls: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
    icon: "x",
  },
  cancelled: {
    label: "Cancelled",
    cls: "bg-slate-100 text-slate-600 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
    icon: "x",
  },
  failed: {
    label: "Failed",
    cls: "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800",
    icon: "x",
  },
};

export default function AdminPaymentsPage() {
  const { activeOrgId, activeOrg } = useOrganisation();
  const { subscribe } = useRealtime();
  const isAdmin = activeOrg?.role !== "Member";

  const [summary, setSummary] = useState<PaymentLinkSummary>({
    totalSent: 0,
    totalLinkAmount: 0,
    totalDealAmount: 0,
    paidCount: 0,
    paidAmount: 0,
    pendingCount: 0,
    pendingAmount: 0,
  });
  const [items, setItems] = useState<PaymentLinkItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string>("");
  const [resendingId, setResendingId] = useState<string>("");
  const [resentId, setResentId] = useState<string>("");

  const loadLinks = useCallback(async () => {
    if (!activeOrgId || !isAdmin) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        organisationId: activeOrgId,
        status: statusFilter,
        search: search.trim(),
      });
      const res = await fetch(
        `/api/integrations/razorpay/payment-links?${params.toString()}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const data = await res.json();
        if (data?.summary) setSummary(data.summary);
        setItems(Array.isArray(data?.items) ? data.items : []);
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId, isAdmin, statusFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadLinks();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadLinks]);

  useEffect(() => {
    return subscribe("PAYMENT_RECEIVED", () => loadLinks());
  }, [subscribe, loadLinks]);

  const handleCopy = async (id: string, url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      setTimeout(() => setCopiedId(""), 1600);
    } catch {
      // ignore
    }
  };

  const handleResend = async (item: PaymentLinkItem) => {
    if (!activeOrgId || item.paymentLinkAmount < 1) return;
    setResendingId(item.id);
    try {
      const res = await fetch("/api/integrations/razorpay/payment-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadId: item.id,
          organisationId: activeOrgId,
          amount: item.paymentLinkAmount,
          dealAmount: item.dealAmount,
          notifyCustomer: true,
        }),
      });
      if (res.ok) {
        setResentId(item.id);
        setTimeout(() => setResentId(""), 2000);
        await loadLinks();
      }
    } finally {
      setResendingId("");
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  return (
    <WorkspaceShell>
      <div className="w-full rounded-md bg-[#F7F8FA] dark:bg-zinc-950/60 border border-slate-200/70 dark:border-zinc-800 p-3 sm:p-4 space-y-3.5 sm:space-y-4">
        {/* 4 Summary KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Links sent
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-primary/10 text-primary">
                <Link2 className="h-4 w-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-zinc-100 tabular-nums">
              {summary.totalSent}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              {formatINR(summary.totalLinkAmount)} total
            </div>
          </div>

          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Paid
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-zinc-100 tabular-nums">
              {formatINR(summary.paidAmount)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              {summary.paidCount} {summary.paidCount === 1 ? "customer" : "customers"}
            </div>
          </div>

          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Pending
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400">
                <Clock className="h-4 w-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-zinc-100 tabular-nums">
              {formatINR(summary.pendingAmount)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              {summary.pendingCount} awaiting
            </div>
          </div>

          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                Deal value
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                <IndianRupee className="h-4 w-4" />
              </span>
            </div>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-zinc-100 tabular-nums">
              {formatINR(summary.totalDealAmount)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-zinc-400">
              Quoted deals
            </div>
          </div>
        </div>

        {/* Search + Filter Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, phone, rep"
              className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
            {[
              { id: "all", label: "All" },
              { id: "pending", label: "Pending" },
              { id: "paid", label: "Paid" },
              { id: "issues", label: "Failed or expired" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-9 px-3.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-800 hover:border-primary/40"
                }`}
              >
                {tab.label}
              </button>
            ))}

            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={loadLinks}
              disabled={isLoading}
              title="Refresh"
              className="h-9 w-9 rounded-md bg-white dark:bg-zinc-900 shrink-0 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin" : ""}`} />
            </Button>
          </div>
        </div>

        {/* Customer Payment Link Cards */}
        {isLoading ? (
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Loading payment links...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center text-xs text-slate-400">
            No payment links found
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item) => {
              const badge =
                STATUS_BADGES[item.paymentLinkStatus] || STATUS_BADGES.created;
              const displayName = item.restaurantName || item.name || item.phone;
              const collected = Math.min(
                item.paymentLinkAmount || 0,
                item.receivedAmount || 0
              );
              const progressPct =
                item.paymentLinkAmount > 0
                  ? Math.min(
                      100,
                      Math.round((collected / item.paymentLinkAmount) * 100)
                    )
                  : 0;
              const isResending = resendingId === item.id;
              const isResent = resentId === item.id;

              return (
                <div
                  key={item.id}
                  className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 shadow-2xs hover:border-primary/30 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  {/* Left: Avatar + Details */}
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <User className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {displayName}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-semibold border whitespace-nowrap ${badge.cls}`}
                        >
                          {badge.icon === "clock" && <Clock className="h-3 w-3" />}
                          {badge.icon === "check" && (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {badge.icon === "x" && <XCircle className="h-3 w-3" />}
                          {badge.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 dark:text-zinc-400">
                        <span className="inline-flex items-center gap-1.5">
                          <IndianRupee className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span>Link {formatINR(item.paymentLinkAmount)}</span>
                        </span>

                        {item.dealAmount > 0 && (
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>Deal {formatINR(item.dealAmount)}</span>
                          </span>
                        )}

                        <span className="inline-flex items-center gap-1.5 truncate">
                          <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">
                            {item.sentBy?.name || "Staff"}
                          </span>
                        </span>

                        {item.paymentLinkSentAt && (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                            <span>{formatDate(item.paymentLinkSentAt)}</span>
                          </span>
                        )}
                      </div>

                      {/* Collection Progress Bar (Mobile & Compact View) */}
                      <div className="sm:hidden pt-1 space-y-1.5">
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {formatINR(collected)} of {formatINR(item.paymentLinkAmount)} collected
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${
                              item.paymentLinkStatus === "paid"
                                ? "bg-emerald-500"
                                : "bg-primary"
                            }`}
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right: Actions */}
                  <div className="grid grid-cols-3 sm:flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopy(item.id, item.paymentLinkUrl)}
                      className="h-9 px-3 gap-1.5 text-xs font-semibold rounded-md cursor-pointer"
                    >
                      {copiedId === item.id ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                      <span>{copiedId === item.id ? "Copied" : "Copy"}</span>
                    </Button>

                    <a
                      href={item.paymentLinkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center h-9 px-3 gap-1.5 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:border-primary/40 hover:text-primary"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>Open</span>
                    </a>

                    <Button
                      type="button"
                      size="sm"
                      disabled={isResending || item.paymentLinkStatus === "paid"}
                      onClick={() => handleResend(item)}
                      className="h-9 px-3.5 gap-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {isResending ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isResent ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                      <span>{isResent ? "Sent" : "Resend"}</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
