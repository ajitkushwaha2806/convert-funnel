"use client";

import { useEffect, useState } from "react";
import { SalesAnalyticsData } from "@/types/lead";
import { formatINR } from "@/components/lead-table/constants/lead-table.constants";
import { getWhatsAppUrl } from "@/helpers/lead.helper";
import { Button } from "@/components/ui/button";
import { SalesChallengeBanner } from "@/components/challenge/sales-challenge-banner";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  DollarSign,
  Filter,
  Flame,
  Layers,
  MessageCircle,
  MessageSquare,
  Percent,
  Phone,
  Plus,
  RefreshCw,
  Share2,
  ShieldAlert,
  Sparkles,
  Tag,
  Target,
  TrendingUp,
  User,
  Users,
  UtensilsCrossed,
  Wallet,
  Zap,
} from "lucide-react";

interface SalesAnalyticsViewProps {
  onNavigateToLeads?: (filter?: string) => void;
}

export function SalesAnalyticsView({ onNavigateToLeads }: SalesAnalyticsViewProps) {
  const [data, setData] = useState<SalesAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>("all");

  const fetchAnalytics = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/analytics?timeRange=${timeRange}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}: Failed to fetch sales analytics`);
      const result: SalesAnalyticsData = await res.json();
      setData(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, [timeRange]);

  if (isLoading && !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[480px] p-8 space-y-4">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-3 border-indigo-100 border-t-indigo-600 animate-spin" />
          <Sparkles className="h-5 w-5 text-indigo-600 absolute inset-0 m-auto" />
        </div>
        <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
          Computing real-time sales & pipeline analytics...
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-6 text-center space-y-3 dark:bg-rose-950/20 dark:border-rose-900">
        <AlertTriangle className="h-8 w-8 text-rose-600 mx-auto" />
        <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">Unable to load analytics</h3>
        <p className="text-xs text-rose-700 dark:text-rose-400">{error || "No data received"}</p>
        <Button size="sm" variant="outline" onClick={fetchAnalytics} className="gap-2 text-xs">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Try Again</span>
        </Button>
      </div>
    );
  }

  const { summary, funnel, servicesBreakdown, sourcesBreakdown, overdueLeads, objections, teamPerformance } = data;

  const collectionRate =
    summary.totalPipelineValue > 0
      ? Math.round((summary.totalReceived / summary.totalPipelineValue) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Top Controls Bar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/80 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>Sales & Pipeline Intelligence</span>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800">
              Live Real-Time
            </span>
          </h2>
          <p className="text-xs text-slate-500 font-medium">
            Monitor closed deals, collections, service demand, channels, and drop-off bottlenecks.
          </p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Time Range Pills */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            {[
              { id: "all", label: "All Time" },
              { id: "30d", label: "30 Days" },
              { id: "week", label: "7 Days" },
              { id: "today", label: "Today" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTimeRange(t.id)}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer whitespace-nowrap ${
                  timeRange === t.id
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold"
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={fetchAnalytics}
            disabled={isLoading}
            className="h-8 w-8 cursor-pointer shrink-0"
            title="Refresh analytics data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-indigo-600" : "text-slate-600"}`} />
          </Button>
        </div>
      </div>

      {/* 7-Day ₹50K Sprint Challenge Tracker */}
      <SalesChallengeBanner
        challenge={data.challenge}
        onAddLead={onNavigateToLeads ? () => onNavigateToLeads() : undefined}
      />

      {/* Zero-Dashboard Launchpad (Shown when 0 leads in system) */}
      {summary.totalLeads === 0 && (
        <div className="rounded-2xl border border-dashed border-indigo-200 bg-gradient-to-br from-indigo-50/50 via-white to-amber-50/40 p-6 sm:p-8 text-center space-y-6 dark:border-indigo-900/50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-900">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-tr from-amber-500 to-indigo-600 text-white shadow-lg shadow-indigo-500/20">
            <Sparkles className="h-7 w-7" />
          </div>

          <div className="max-w-xl mx-auto space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              <Flame className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
              Day 1 Kickoff • 30 Nov – 07 Dec
            </div>
            <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
              Zero Dashboard: Clean Slate for ₹50K
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              All previous leads and sales records have been wiped clean. You are at the starting line of your 7-day challenge.
              Every lead you pitch and convert from now on will feed this dashboard in real-time.
            </p>
          </div>

          {onNavigateToLeads && (
            <div>
              <Button
                onClick={() => onNavigateToLeads()}
                size="lg"
                className="gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm shadow-md shadow-indigo-600/25 px-6 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Go to Leads & Add First Restaurant</span>
              </Button>
            </div>
          )}

          {/* 7-Day Sprint Pace Blueprint */}
          <div className="pt-4 border-t border-slate-200/80 dark:border-slate-800 text-left max-w-2xl mx-auto">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-3 flex items-center gap-1.5">
              <Target className="h-4 w-4 text-amber-500" />
              Daily Sprint Pace Blueprint (₹50,000 Target / 7 Days)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Daily Goal</div>
                <div className="text-base font-black text-indigo-600 dark:text-indigo-400 mt-0.5">₹7,143</div>
                <div className="text-[10px] text-slate-400">1-2 conversions/day</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Day 2 Milestone</div>
                <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">₹14,286</div>
                <div className="text-[10px] text-emerald-600 font-semibold">Crosses ₹10K Ignition</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Day 4 Halfway</div>
                <div className="text-base font-black text-slate-900 dark:text-white mt-0.5">₹28,571</div>
                <div className="text-[10px] text-emerald-600 font-semibold">Crosses ₹25K Halfway</div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-800/80">
                <div className="text-[10px] font-bold text-slate-500 uppercase">Day 7 Finish</div>
                <div className="text-base font-black text-amber-600 dark:text-amber-400 mt-0.5">₹50,000</div>
                <div className="text-[10px] text-amber-600 font-semibold">Goal Conquered! 🏆</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. Core Financial & Sales KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Metric 1: Total Sales Closed */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Total Deals Closed
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-300">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatINR(summary.totalPipelineValue)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <span className="font-bold text-emerald-600">{summary.totalConverted}</span> clients converted
            </div>
          </div>
        </div>

        {/* Metric 2: Revenue Collected */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Cash Collected
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-300">
              <DollarSign className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
              {formatINR(summary.totalReceived)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <span className="font-semibold">{collectionRate}% of agreed deals</span>
            </div>
          </div>
        </div>

        {/* Metric 3: Total Pending Receivables */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Pending Dues
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-300">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {formatINR(summary.totalPending)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <span>Post-work / balance due</span>
            </div>
          </div>
        </div>

        {/* Metric 4: Overdue Payment Watch */}
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 dark:bg-rose-950/20 dark:border-rose-900 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-rose-800 dark:text-rose-300">
              Overdue Collections
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-200">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-rose-700 dark:text-rose-300 tabular-nums">
              {formatINR(summary.overdueAmount)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-rose-800 font-semibold">
              <span>{summary.overdueCount} payment{summary.overdueCount === 1 ? "" : "s"} overdue</span>
            </div>
          </div>
        </div>

        {/* Metric 5: Conversion Rate */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Conversion Win Rate
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sky-50 text-sky-600 dark:bg-sky-950/40 dark:text-sky-300">
              <Percent className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {summary.conversionRate}%
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <span>Won out of {summary.totalLeads} total leads</span>
            </div>
          </div>
        </div>

        {/* Metric 6: Avg Deal Size */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Avg Deal Ticket Size
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300">
              <Award className="h-4 w-4" />
            </div>
          </div>
          <div>
            <div className="text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatINR(summary.avgDealSize)}
            </div>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-slate-500">
              <span>{summary.activeDiscussions} deals in active negotiation</span>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Visual Sales Funnel & Conversion Journey */}
      <div className="p-5 rounded-2xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-indigo-600" />
              <span>Agency Sales Conversion Funnel</span>
            </h3>
            <p className="text-xs text-slate-500">
              Conversion progression from fresh restaurant intake to signed and paid contract.
            </p>
          </div>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
            {summary.totalConverted} Won / {summary.totalLeads} Leads
          </span>
        </div>

        {/* Funnel Visual Horizontal Steps */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
          {funnel.map((step, idx) => (
            <div
              key={step.stage}
              className="relative p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 dark:bg-slate-800/40 dark:border-slate-700/80 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Stage {idx + 1}
                </span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
                  {step.pct}%
                </span>
              </div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
                {step.label}
              </div>
              <div className="text-2xl font-black text-slate-900 dark:text-slate-100 tabular-nums">
                {step.count}
              </div>

              {/* Progress Bar inside each stage */}
              <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 mt-3 overflow-hidden">
                <div
                  className={`h-full rounded-full ${step.color} transition-all duration-500`}
                  style={{ width: `${Math.max(5, step.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Funnel Drop-off Insights Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
          <div className="p-2.5 rounded-lg bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-500" />
              Lapsed Out (Doubtful):
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">{summary.totalLapsed}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-amber-50/70 dark:bg-amber-950/30 flex items-center justify-between border border-amber-200/60">
            <span className="text-amber-800 dark:text-amber-300 font-medium flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              Low Budget:
            </span>
            <span className="font-bold text-amber-900 dark:text-amber-200 tabular-nums">{summary.totalLowBudget}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-rose-50/70 dark:bg-rose-950/30 flex items-center justify-between border border-rose-200/60">
            <span className="text-rose-800 dark:text-rose-300 font-medium flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-600" />
              Trust Issues:
            </span>
            <span className="font-bold text-rose-900 dark:text-rose-200 tabular-nums">{summary.totalTrustIssue}</span>
          </div>
          <div className="p-2.5 rounded-lg bg-slate-100/70 dark:bg-slate-800/60 flex items-center justify-between">
            <span className="text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-rose-400" />
              Not Interested:
            </span>
            <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">{summary.totalNotInterested}</span>
          </div>
        </div>
      </div>

      {/* 3. Urgent Overdue Collections Watchlist */}
      {overdueLeads.length > 0 && (
        <div className="p-5 rounded-2xl border border-rose-200 bg-white dark:bg-slate-900 dark:border-rose-900/60 shadow-xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-rose-100 dark:border-rose-950">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-rose-950 dark:text-rose-200">
                  Priority Action: {overdueLeads.length} Overdue Payment{overdueLeads.length === 1 ? "" : "s"} (Total: {formatINR(summary.overdueAmount)})
                </h3>
                <p className="text-xs text-rose-700/80 dark:text-rose-400">
                  Follow up with these converted clients immediately to recover pending payments.
                </p>
              </div>
            </div>
            <span className="text-xs font-bold text-rose-700 bg-rose-50 px-2 py-1 rounded border border-rose-200">
              Needs Follow-Up
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase text-[10px]">
                  <th className="py-2 px-3">Restaurant & Contact</th>
                  <th className="py-2 px-3">Total Deal</th>
                  <th className="py-2 px-3">Received</th>
                  <th className="py-2 px-3">Pending Due</th>
                  <th className="py-2 px-3">Due Date</th>
                  <th className="py-2 px-3 text-right">Quick Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {overdueLeads.map((item) => (
                  <tr key={item.id} className="hover:bg-rose-50/40 dark:hover:bg-rose-950/20 transition-colors">
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900 dark:text-slate-100">{item.restaurantName}</div>
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5">
                        <span>{item.name}</span>
                        <span>•</span>
                        <span className="font-semibold text-indigo-600">{item.phone}</span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-slate-700 dark:text-slate-300">
                      {formatINR(item.dealAmount)}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-emerald-600">
                      {formatINR(item.receivedAmount)}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-rose-700 dark:text-rose-300 tabular-nums">
                      {formatINR(item.pendingAmount)}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                        <Clock className="h-2.5 w-2.5" />
                        {item.daysOverdue > 0 ? `${item.daysOverdue}d overdue` : "Due today"}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <a
                        href={getWhatsAppUrl(item.phone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs transition-colors cursor-pointer"
                        title={`Send payment reminder on WhatsApp to ${item.phone}`}
                      >
                        <MessageSquare className="h-3 w-3" />
                        <span>WhatsApp Reminder</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 4. Two-Column Intelligence: Services Breakdown vs Channel Acquisition */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: Food-Tech Service Demand & Revenue */}
        <div className="p-5 rounded-2xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-600" />
                <span>Service Offerings Revenue & Demand</span>
              </h3>
              <p className="text-xs text-slate-500">
                Which services are bringing the highest revenue and closing the most deals.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {servicesBreakdown.length} Services
            </span>
          </div>

          <div className="space-y-3">
            {servicesBreakdown.map((item) => (
              <div key={item.service} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>{item.label}</span>
                    <span className="text-[10px] text-slate-400">
                      ({item.convertedCount} won / {item.leadsCount} leads)
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatINR(item.revenue)} <span className="text-[10px] font-normal text-slate-400">({item.sharePct}%)</span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(item.sharePct, item.leadsCount > 0 ? 5 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Lead Channels & Acquisition ROI */}
        <div className="p-5 rounded-2xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Share2 className="h-4 w-4 text-emerald-600" />
                <span>Lead Acquisition Channels & Win Rate</span>
              </h3>
              <p className="text-xs text-slate-500">
                Conversion efficiency and total revenue closed per marketing source.
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {sourcesBreakdown.length} Sources
            </span>
          </div>

          <div className="space-y-3">
            {sourcesBreakdown.map((item) => (
              <div key={item.source} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <span>{item.label}</span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded font-bold bg-slate-100 text-slate-600">
                      {item.conversionRate}% Win Rate
                    </span>
                  </div>
                  <div className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatINR(item.revenue)} <span className="text-[10px] font-normal text-slate-400">({item.convertedCount} deals)</span>
                  </div>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                    style={{ width: `${Math.max(item.conversionRate, item.leadsCount > 0 ? 5 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Objections & Growth Bottlenecks Diagnostics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Trust Issues Objections */}
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/30 dark:bg-rose-950/20 dark:border-rose-900/60 space-y-2.5">
          <div className="flex items-center justify-between pb-1 border-b border-rose-200/60">
            <span className="text-xs font-bold text-rose-950 dark:text-rose-200 flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-rose-600" />
              <span>Trust & Advance Payment Refusals</span>
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-200/80 text-rose-900">
              {summary.totalTrustIssue} Leads
            </span>
          </div>
          <div className="space-y-1.5">
            {objections.trustIssues.length > 0 ? (
              objections.trustIssues.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-1 text-slate-700 dark:text-slate-300">
                  <span className="truncate mr-2">• {item.reason}</span>
                  <span className="font-bold tabular-nums text-rose-700 shrink-0">{item.count}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-2">No trust objections recorded.</p>
            )}
          </div>
        </div>

        {/* Low Budget Opportunity Gap */}
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/30 dark:bg-amber-950/20 dark:border-amber-900/60 space-y-2.5">
          <div className="flex items-center justify-between pb-1 border-b border-amber-200/60">
            <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
              <Tag className="h-4 w-4 text-amber-600" />
              <span>Low Budget Recovery Opportunity</span>
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-900">
              {summary.totalLowBudget} Leads
            </span>
          </div>
          <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-500">Avg Customer Budget:</span>
              <span className="font-bold text-amber-900 dark:text-amber-200">{formatINR(objections.lowBudgetStats.avgBudget)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Std Service Charge:</span>
              <span className="font-bold text-slate-900 dark:text-slate-100">{formatINR(objections.lowBudgetStats.avgServiceCharge)}</span>
            </div>
            <div className="flex justify-between border-t border-amber-200/60 pt-1 text-amber-900 font-semibold">
              <span>Potential Offer Recovery:</span>
              <span className="font-black text-amber-800">{formatINR(objections.lowBudgetStats.totalGap)}</span>
            </div>
          </div>
        </div>

        {/* Not Interested Lost Opportunities */}
        <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 dark:bg-slate-900/40 dark:border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between pb-1 border-b border-slate-200">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
              <Percent className="h-4 w-4 text-slate-500" />
              <span>Lost / Dropped Lead Reasons</span>
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
              {summary.totalNotInterested} Dropped
            </span>
          </div>
          <div className="space-y-1.5">
            {objections.notInterested.length > 0 ? (
              objections.notInterested.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs py-1 text-slate-600 dark:text-slate-400">
                  <span className="truncate mr-2">• {item.reason}</span>
                  <span className="font-bold tabular-nums text-slate-900 dark:text-slate-200 shrink-0">{item.count}</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-slate-400 py-2">No dropped reasons recorded.</p>
            )}
          </div>
        </div>
      </div>

      {/* 6. Sales Team Reps Performance Leaderboard */}
      <div className="p-5 rounded-2xl border border-slate-200/90 bg-white dark:bg-slate-900 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Users className="h-4 w-4 text-indigo-600" />
              <span>Sales Representatives Performance Leaderboard</span>
            </h3>
            <p className="text-xs text-slate-500">
              Individual staff performance in converting leads and closing contracts.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {teamPerformance.map((rep) => (
            <div
              key={rep.name}
              className="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shadow-2xs">
                  {rep.initials}
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-slate-100">{rep.name}</div>
                  <div className="text-[11px] text-slate-500">
                    {rep.convertedCount} won / {rep.assignedCount} leads ({rep.conversionRate}%)
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                  {formatINR(rep.revenue)}
                </div>
                <div className="text-[10px] text-slate-400">Total Closed</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
