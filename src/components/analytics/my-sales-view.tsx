"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MySalesAnalyticsData } from "@/types/lead";
import {
  PAYMENT_STATUS_CONFIG,
  SERVICES_CONFIG,
  formatINR,
} from "@/components/lead-table/constants/lead-table.constants";
import { DateStripBar } from "@/components/lead-table/components/date-strip-bar";
import { ServiceSolidIcon } from "@/components/lead-table/components/lead-table-cell-renderers";
import { useOrganisation } from "@/contexts/organisation-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CheckCircle2,
  IndianRupee,
  Layers,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  TrendingUp,
  Users,
  X,
} from "lucide-react";

function formatShortDate(iso: string) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function MySalesView() {
  const { activeOrgId } = useOrganisation();
  const [data, setData] = useState<MySalesAnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [timeRange, setTimeRange] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const fetchMySales = useCallback(async () => {
    if (!activeOrgId) return;
    setIsLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams({
        timeRange,
        organisationId: activeOrgId,
      }).toString();
      const res = await fetch(`/api/analytics/my-sales?${qs}`);
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error || `HTTP ${res.status}: Failed to fetch your sales`);
      }
      const result: MySalesAnalyticsData = await res.json();
      setData(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to load your sales");
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId, timeRange]);

  useEffect(() => {
    fetchMySales();
  }, [fetchMySales]);

  const filteredCustomers = useMemo(() => {
    const list = data?.convertedCustomers || [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (c) =>
        c.restaurantName.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q)
    );
  }, [data?.convertedCustomers, searchQuery]);

  if (isLoading && !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-12 rounded-md bg-slate-100 dark:bg-zinc-800" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 rounded-md bg-slate-100 dark:bg-zinc-800" />
          ))}
        </div>
        <div className="h-72 rounded-md bg-slate-100 dark:bg-zinc-800" />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="rounded-md border border-rose-200 dark:border-rose-900 bg-rose-50/70 dark:bg-rose-950/30 p-6 text-center space-y-3">
        <p className="text-sm font-semibold text-rose-700 dark:text-rose-300">{error}</p>
        <Button
          type="button"
          size="sm"
          onClick={fetchMySales}
          className="h-8 bg-primary text-primary-foreground rounded-md text-xs cursor-pointer"
        >
          Retry
        </Button>
      </div>
    );
  }

  const summary = data?.summary;

  return (
    <div className="space-y-4">
      {/* Top Header with Executive Info + Date Filter */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 sm:p-4 shadow-2xs">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
              <TrendingUp className="size-4" />
            </span>
            <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-100 truncate">
              {data?.executive.name || "My Sales"}
            </h1>
            <span className="hidden sm:inline-block rounded-md bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-zinc-300 truncate max-w-[220px]">
              {data?.executive.email}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Track your converted customers, total sales, collections, and pipeline by date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={fetchMySales}
            disabled={isLoading}
            className="h-8 w-8 rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 cursor-pointer"
            aria-label="Refresh sales"
          >
            <RefreshCw
              className={`size-3.5 ${
                isLoading ? "animate-spin text-primary" : "text-slate-600 dark:text-zinc-300"
              }`}
            />
          </Button>
          <DateStripBar
            selectedDate={timeRange}
            onSelectDate={setTimeRange}
            availableDates={data?.availableDates}
            embedded
          />
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Total Sales */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Sales
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-primary/10 text-primary">
              <IndianRupee className="size-3.5" />
            </span>
          </div>
          <div className="mt-2 text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
            {formatINR(summary?.totalSales || 0)}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-zinc-400 tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              {formatINR(summary?.totalReceived || 0)} rec
            </span>
            <span>•</span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">
              {formatINR(summary?.totalPending || 0)} due
            </span>
          </div>
        </div>

        {/* Converted Customers */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Converted
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="size-3.5" />
            </span>
          </div>
          <div className="mt-2 text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
            {summary?.convertedCount || 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
              {summary?.conversionRate || 0}%
            </span>{" "}
            conversion rate
          </div>
        </div>

        {/* Avg Deal Size */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Avg. Deal Size
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400">
              <TrendingUp className="size-3.5" />
            </span>
          </div>
          <div className="mt-2 text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
            {formatINR(summary?.avgDealSize || 0)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            Per converted customer
          </div>
        </div>

        {/* Pipeline Activity */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Leads
            </span>
            <span className="flex size-7 items-center justify-center rounded-md bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
              <Users className="size-3.5" />
            </span>
          </div>
          <div className="mt-2 text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
            {summary?.totalLeads || 0}
          </div>
          <div className="mt-1 text-[11px] text-slate-500 dark:text-zinc-400">
            <span className="font-semibold text-primary">
              {summary?.inDiscussionCount || 0}
            </span>{" "}
            in discussion
          </div>
        </div>
      </div>

      {/* Main Content Grid: Converted Customers + Service Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Converted Customers Table / Cards */}
        <div className="xl:col-span-8 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 border-b border-slate-200/80 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Converted Customers
              </h2>
              <span className="rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                {filteredCustomers.length}
              </span>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
              <Input
                placeholder="Search customer, phone, city..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 pr-7 h-8 text-xs rounded-md border-slate-200/90 dark:border-zinc-700"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          {filteredCustomers.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-zinc-400">
              No converted customers found for the selected date filter.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      <th className="py-2.5 px-3.5">Customer & Restaurant</th>
                      <th className="py-2.5 px-3">Services</th>
                      <th className="py-2.5 px-3">Deal & Collection</th>
                      <th className="py-2.5 px-3.5 text-right">Converted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/80 text-xs">
                    {filteredCustomers.map((c) => {
                      const payMeta =
                        PAYMENT_STATUS_CONFIG[c.paymentStatus] ||
                        PAYMENT_STATUS_CONFIG.unpaid;
                      return (
                        <tr
                          key={c.id}
                          className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                        >
                          <td className="py-2.5 px-3.5">
                            <div className="font-semibold text-slate-900 dark:text-zinc-100">
                              {c.restaurantName}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-zinc-400 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                              <span>{c.name}</span>
                              {c.phone && (
                                <span className="inline-flex items-center gap-0.5 tabular-nums">
                                  <Phone className="size-2.5" />
                                  {c.phone}
                                </span>
                              )}
                              {c.city && (
                                <span className="inline-flex items-center gap-0.5">
                                  <MapPin className="size-2.5" />
                                  {c.city}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex flex-wrap gap-1 max-w-[200px]">
                              {c.services.length === 0 ? (
                                <span className="text-slate-400">—</span>
                              ) : (
                                c.services.map((svc) => {
                                  const cfg = SERVICES_CONFIG[svc];
                                  return (
                                    <span
                                      key={svc}
                                      title={cfg?.label || svc}
                                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                                        cfg?.color ||
                                        "bg-slate-100 text-slate-700 border-slate-200"
                                      }`}
                                    >
                                      <ServiceSolidIcon service={svc} className="size-3" />
                                      <span className="truncate max-w-[90px]">
                                        {cfg?.short || cfg?.label || svc}
                                      </span>
                                    </span>
                                  );
                                })
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                              {formatINR(c.dealAmount)}
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5">
                              <span
                                className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${payMeta.color}`}
                              >
                                {payMeta.label}
                              </span>
                              {c.pendingAmount > 0 && (
                                <span className="text-[10.5px] text-amber-600 dark:text-amber-400 font-medium tabular-nums">
                                  Due {formatINR(c.pendingAmount)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-2.5 px-3.5 text-right text-[11px] text-slate-500 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                            {formatShortDate(c.convertedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800">
                {filteredCustomers.map((c) => {
                  const payMeta =
                    PAYMENT_STATUS_CONFIG[c.paymentStatus] ||
                    PAYMENT_STATUS_CONFIG.unpaid;
                  return (
                    <div key={c.id} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                            {c.restaurantName}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-zinc-400">
                            {c.name} {c.phone ? `• ${c.phone}` : ""}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
                            {formatINR(c.dealAmount)}
                          </div>
                          <div className="text-[10.5px] text-slate-400 tabular-nums">
                            {formatShortDate(c.convertedAt)}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-block rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${payMeta.color}`}
                        >
                          {payMeta.label}
                        </span>
                        {c.services.map((svc) => {
                          const cfg = SERVICES_CONFIG[svc];
                          return (
                            <span
                              key={svc}
                              className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold ${
                                cfg?.color || "bg-slate-100 text-slate-700"
                              }`}
                            >
                              <ServiceSolidIcon service={svc} className="size-3" />
                              <span>{cfg?.short || cfg?.label || svc}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Service Breakdown Card */}
        <div className="xl:col-span-4 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-2xs space-y-3 h-fit">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              Sales by Service
            </h2>
          </div>

          {(data?.serviceBreakdown || []).length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-zinc-400 py-4 text-center">
              No service activity in this date range.
            </p>
          ) : (
            <div className="space-y-2.5">
              {(data?.serviceBreakdown || []).map((item) => {
                const cfg = SERVICES_CONFIG[item.service];
                return (
                  <div
                    key={item.service}
                    className="flex items-center justify-between gap-2 rounded-md border border-slate-200/70 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 p-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex size-7 shrink-0 items-center justify-center rounded-md border ${
                          cfg?.color || "bg-slate-100 text-slate-700"
                        }`}
                      >
                        <ServiceSolidIcon service={item.service} className="size-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                          {item.converted} converted • {item.leads} leads
                        </div>
                      </div>
                    </div>
                    <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 tabular-nums shrink-0">
                      {formatINR(item.revenue)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
