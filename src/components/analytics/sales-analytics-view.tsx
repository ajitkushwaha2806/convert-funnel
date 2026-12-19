"use client";

import { useEffect, useState } from "react";
import { SalesAnalyticsData } from "@/types/lead";
import { formatINR } from "@/components/lead-table/constants/lead-table.constants";
import { Button } from "@/components/ui/button";
import { SalesChallengeBanner } from "@/components/challenge/sales-challenge-banner";
import { CreateChallengeModal } from "@/components/challenge/create-challenge-modal";
import { DateStripBar } from "@/components/lead-table/components/date-strip-bar";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  AlertTriangle,
  BarChart3,
  Clock,
  IndianRupee,
  Layers,
  Percent,
  RefreshCw,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";

interface SalesAnalyticsViewProps {
  onNavigateToLeads?: (filter?: string) => void;
}

export function SalesAnalyticsView({ onNavigateToLeads }: SalesAnalyticsViewProps) {
  const { activeOrgId } = useOrganisation();
  const [data, setData] = useState<SalesAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>("today");
  const [isCreateChallengeOpen, setIsCreateChallengeOpen] = useState(false);

  const handleSwitchChallenge = async (challengeId: string) => {
    try {
      const res = await fetch("/api/challenges", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challengeId, organisationId: activeOrgId }),
      });
      if (res.ok) {
        fetchAnalytics();
      }
    } catch (err) {
      console.error("Failed to switch active challenge:", err);
    }
  };

  const fetchAnalytics = async () => {
    if (!activeOrgId) return;
    setIsLoading(true);
    setError(null);
    try {
      const orgQuery = `&organisationId=${encodeURIComponent(activeOrgId)}`;
      const res = await fetch(`/api/analytics?timeRange=${timeRange}${orgQuery}`);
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
  }, [timeRange, activeOrgId]);

  if (isLoading && !data) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200/80 dark:border-zinc-800">
          <div className="space-y-2">
            <div className="h-5 w-44 rounded bg-slate-200/80 dark:bg-zinc-800" />
            <div className="h-3 w-72 rounded bg-slate-200/60 dark:bg-zinc-800/80" />
          </div>
          <div className="h-8 w-52 rounded-md bg-slate-200/80 dark:bg-zinc-800" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-24 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900 p-4 space-y-2.5"
            >
              <div className="h-3 w-24 rounded bg-slate-200/80 dark:bg-zinc-800" />
              <div className="h-6 w-20 rounded bg-slate-200/90 dark:bg-zinc-800" />
              <div className="h-2.5 w-28 rounded bg-slate-200/60 dark:bg-zinc-800/80" />
            </div>
          ))}
        </div>
        <div className="h-56 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="h-56 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900" />
          <div className="h-56 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-md border border-rose-200 bg-rose-50/50 p-6 text-center space-y-3 dark:bg-rose-950/20 dark:border-rose-900">
        <AlertTriangle className="h-7 w-7 text-rose-600 mx-auto" />
        <h3 className="text-sm font-bold text-rose-900 dark:text-rose-200">Unable to load analytics</h3>
        <p className="text-xs text-rose-700 dark:text-rose-400">{error || "No data received"}</p>
        <Button size="sm" variant="outline" onClick={fetchAnalytics} className="gap-2 text-xs rounded-md">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Try Again</span>
        </Button>
      </div>
    );
  }

  const { summary, funnel, servicesBreakdown, sourcesBreakdown, teamPerformance } = data;

  const collectionRate =
    summary.totalPipelineValue > 0
      ? Math.round((summary.totalReceived / summary.totalPipelineValue) * 100)
      : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Dashboard Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/80 dark:border-zinc-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-md bg-primary/10 border border-primary/20 text-primary">
            <BarChart3 className="h-4 w-4 sm:h-5 sm:w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 leading-tight truncate">
                Sales Dashboard
              </h2>
              <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 shrink-0">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              Revenue, team sales & pipeline conversion.
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
          <div className="flex-1 sm:flex-initial overflow-x-auto scrollbar-none">
            <DateStripBar
              selectedDate={timeRange}
              onSelectDate={setTimeRange}
              embedded
            />
          </div>

          <Button
            variant="outline"
            size="icon"
            onClick={fetchAnalytics}
            disabled={isLoading}
            className="h-8 w-8 cursor-pointer shrink-0 rounded-md"
            title="Refresh analytics"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? "animate-spin text-primary" : "text-slate-600"}`} />
          </Button>
        </div>
      </div>

      {/* 1. Core 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5">
        <div className="p-3 sm:p-4 rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Deals Closed
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-50 text-emerald-600 border border-emerald-200/70">
              <TrendingUp className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {formatINR(summary.totalPipelineValue)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              <span className="font-bold text-emerald-600">{summary.totalConverted}</span> converted deals
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-md border border-primary/25 bg-primary/[0.03] dark:bg-zinc-900 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
              Cash Collected
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
              <IndianRupee className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-primary tabular-nums">
              {formatINR(summary.totalReceived)}
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              <span className="font-semibold text-slate-700 dark:text-zinc-300">{collectionRate}%</span> collected
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-md border border-amber-200/80 bg-amber-50/30 dark:bg-amber-950/20 dark:border-amber-900/50 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              Pending Dues
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-100/80 text-amber-700 border border-amber-200">
              <Clock className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-amber-700 dark:text-amber-300 tabular-nums">
              {formatINR(summary.totalPending)}
            </div>
            <div className="mt-1 text-[11px] text-amber-800/80 dark:text-amber-400">
              {summary.overdueCount > 0 ? `${summary.overdueCount} overdue` : "On schedule"}
            </div>
          </div>
        </div>

        <div className="p-3 sm:p-4 rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between pb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Win Rate
            </span>
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-sky-50 text-sky-600 border border-sky-200/70">
              <Percent className="h-3.5 w-3.5" />
            </div>
          </div>
          <div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {summary.conversionRate}%
            </div>
            <div className="mt-1 text-[11px] text-slate-500">
              Avg deal {formatINR(summary.avgDealSize)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Member Sales Performance (Each Member's Sales Data) */}
      <div className="rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xs overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-200/70 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Member Sales Performance
              </h3>
              <p className="text-[11px] text-slate-500">
                Leads, conversions, and revenue closed by each team member.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
            {teamPerformance.length} {teamPerformance.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        {teamPerformance.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            No member sales data yet.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200/70 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-950/30 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="text-left px-4 py-2.5">Member</th>
                    <th className="text-right px-4 py-2.5">Assigned</th>
                    <th className="text-right px-4 py-2.5">Won</th>
                    <th className="text-right px-4 py-2.5">Win Rate</th>
                    <th className="text-right px-4 py-2.5">Deal Value</th>
                    <th className="text-right px-4 py-2.5">Collected</th>
                    <th className="text-right px-4 py-2.5">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                  {teamPerformance.map((rep) => (
                    <tr
                      key={`${rep.name}-${rep.email}`}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`h-8 w-8 rounded-md overflow-hidden font-bold flex items-center justify-center text-xs shrink-0 ${
                              rep.name === "Unassigned"
                                ? "bg-slate-100 text-slate-500 border border-slate-200"
                                : "bg-primary/10 text-primary border border-primary/20"
                            }`}
                          >
                            {rep.avatar ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={rep.avatar}
                                alt={rep.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              rep.initials
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                              {rep.name}
                            </div>
                            {rep.email && (
                              <div className="text-[11px] text-slate-400 truncate">
                                {rep.email}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-700 dark:text-zinc-300 tabular-nums">
                        {rep.assignedCount}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600 tabular-nums">
                        {rep.convertedCount}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">
                        <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 font-semibold">
                          {rep.conversionRate}%
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatINR(rep.revenue)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-primary tabular-nums">
                        {formatINR(rep.received || 0)}
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-amber-600 tabular-nums">
                        {formatINR(rep.pending || 0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
              {teamPerformance.map((rep) => (
                <div key={`${rep.name}-${rep.email}`} className="p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`h-8 w-8 rounded-md overflow-hidden font-bold flex items-center justify-center text-xs shrink-0 ${
                          rep.name === "Unassigned"
                            ? "bg-slate-100 text-slate-500 border border-slate-200"
                            : "bg-primary/10 text-primary border border-primary/20"
                        }`}
                      >
                        {rep.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={rep.avatar}
                            alt={rep.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          rep.initials
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {rep.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {rep.convertedCount} won / {rep.assignedCount} leads ({rep.conversionRate}%)
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                        {formatINR(rep.revenue)}
                      </div>
                      <div className="text-[10px] text-slate-400">Deal Value</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] bg-slate-50 dark:bg-zinc-800/50 rounded-md px-2.5 py-1.5">
                    <span className="text-primary font-semibold">
                      Collected: {formatINR(rep.received || 0)}
                    </span>
                    <span className="text-amber-600 font-semibold">
                      Pending: {formatINR(rep.pending || 0)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* 3. Sales Challenge Banner */}
      <SalesChallengeBanner
        challenge={data.challenge}
        challenges={data.challenges}
        onSwitchChallenge={handleSwitchChallenge}
        onCreateChallenge={() => setIsCreateChallengeOpen(true)}
      />

      {/* 4. Pipeline Funnel & Services / Sources */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Funnel */}
        <div className="p-4 rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <Layers className="h-4 w-4 text-primary" />
              <span>Pipeline Funnel</span>
            </h3>
            {onNavigateToLeads && (
              <button
                type="button"
                onClick={() => onNavigateToLeads()}
                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                View Leads →
              </button>
            )}
          </div>
          <div className="space-y-3">
            {funnel.map((step) => (
              <div key={step.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300">
                    {step.label}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                    {step.count}{" "}
                    <span className="text-slate-400 font-medium">({step.pct}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${step.color}`}
                    style={{ width: `${Math.max(step.pct, step.count > 0 ? 4 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Services & Sources */}
        <div className="p-4 rounded-md border border-slate-200/80 bg-white dark:bg-zinc-900 dark:border-zinc-800 shadow-2xs space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
            <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2">
              <UtensilsCrossed className="h-4 w-4 text-primary" />
              <span>Services & Channels</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-medium">By Revenue</span>
          </div>
          <div className="space-y-2.5">
            {servicesBreakdown.slice(0, 4).map((srv) => (
              <div key={srv.service} className="flex items-center justify-between text-xs py-1 border-b border-slate-100/70 dark:border-zinc-800/70 last:border-0">
                <div className="min-w-0">
                  <div className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
                    {srv.label}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {srv.convertedCount} won / {srv.leadsCount} leads
                  </div>
                </div>
                <span className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums shrink-0 ml-2">
                  {formatINR(srv.revenue)}
                </span>
              </div>
            ))}
            {sourcesBreakdown.length > 0 && (
              <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex flex-wrap gap-1.5">
                {sourcesBreakdown.map((src) => (
                  <span
                    key={src.source}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700 text-[11px]"
                  >
                    <span className="font-semibold text-slate-700 dark:text-zinc-200">
                      {src.label}
                    </span>
                    <span className="text-slate-400">•</span>
                    <span className="font-bold text-primary tabular-nums">{src.leadsCount}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <CreateChallengeModal
        isOpen={isCreateChallengeOpen}
        onClose={() => setIsCreateChallengeOpen(false)}
        onCreated={fetchAnalytics}
      />
    </div>
  );
}
