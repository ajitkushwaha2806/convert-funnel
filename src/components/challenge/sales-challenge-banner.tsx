"use client";

import { useState } from "react";
import { SalesChallengeData } from "@/types/lead";
import { formatINR } from "@/components/lead-table/constants/lead-table.constants";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  Flame,
  Milestone,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Zap,
} from "lucide-react";

interface SalesChallengeBannerProps {
  challenge?: SalesChallengeData | null;
  onAddLead?: () => void;
  className?: string;
}

export function SalesChallengeBanner({
  challenge,
  onAddLead,
  className = "",
}: SalesChallengeBannerProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  // Fallback defaults if challenge data is loading
  const target = challenge?.target ?? 50000;
  const achieved = challenge?.achieved ?? 0;
  const collected = challenge?.collected ?? 0;
  const remaining = challenge?.remaining ?? 50000;
  const progressPct = challenge?.progressPct ?? 0;
  const currentDay = challenge?.currentDay ?? 1;
  const daysTotal = challenge?.daysTotal ?? 7;
  const daysRemaining = challenge?.daysRemaining ?? 7;
  const dailyRunRateNeeded = challenge?.dailyRunRateNeeded ?? Math.ceil(target / daysTotal);
  const dealsClosedCount = challenge?.dealsClosedCount ?? 0;
  const milestones = challenge?.milestones ?? [
    { amount: 10000, label: "₹10K Ignition", reached: achieved >= 10000 },
    { amount: 25000, label: "₹25K Halfway", reached: achieved >= 25000 },
    { amount: 40000, label: "₹40K Power Surge", reached: achieved >= 40000 },
    { amount: 50000, label: "₹50K Goal Smashed", reached: achieved >= 50000 },
  ];

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-amber-300/80 bg-gradient-to-br from-amber-500/10 via-indigo-600/5 to-purple-600/10 p-5 shadow-sm dark:border-amber-500/30 dark:from-amber-950/30 dark:via-indigo-950/20 dark:to-purple-950/30 ${className}`}
    >
      {/* Decorative Glow Elements */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-amber-400/15 blur-3xl" />
      <div className="pointer-events-none absolute -left-12 -bottom-12 h-44 w-44 rounded-full bg-indigo-500/15 blur-3xl" />

      {/* Header Bar */}
      <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start md:items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/25 ring-2 ring-white/80 dark:ring-slate-900">
            <Flame className="h-6 w-6 animate-pulse" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-amber-700 dark:text-amber-300 border border-amber-300/60 dark:border-amber-600/40">
                <Zap className="h-3 w-3 fill-amber-500 text-amber-500" />
                7-Day Sprint Challenge
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <Calendar className="h-3 w-3 text-indigo-500" />
                30 Nov – 07 Dec 2026
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800">
                <Clock className="h-3 w-3" />
                Day {currentDay} of {daysTotal} ({daysRemaining} days left)
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black tracking-tight text-slate-900 dark:text-white mt-1">
              ₹50,000 Target Sales Push: <span className="text-indigo-600 dark:text-indigo-400">Smash the Goal!</span>
            </h2>
          </div>
        </div>

        {/* Top Right Action & Toggle */}
        <div className="flex items-center gap-2 self-end md:self-center">
          {onAddLead && (
            <Button
              size="sm"
              onClick={onAddLead}
              className="gap-1.5 bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white text-xs font-bold shadow-xs cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Log Deal / Add Lead</span>
            </Button>
          )}
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white/80 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 cursor-pointer"
            title={isExpanded ? "Collapse sprint card" : "Expand sprint card"}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="relative mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {/* Metric 1: Achieved */}
        <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 shadow-2xs backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Sales Achieved</span>
            <Target className="h-3.5 w-3.5 text-indigo-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {formatINR(achieved)}
            </span>
            <span className="text-[11px] font-bold text-slate-400">/ {formatINR(target)}</span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
            {progressPct}% of goal achieved
          </p>
        </div>

        {/* Metric 2: Remaining */}
        <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 shadow-2xs backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>To Reach ₹50K</span>
            <Flame className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-black text-amber-700 dark:text-amber-400">
              {formatINR(remaining)}
            </span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
            {remaining === 0 ? "Goal achieved!" : "Remaining gap"}
          </p>
        </div>

        {/* Metric 3: Required Run Rate */}
        <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 shadow-2xs backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Daily Pace Needed</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-1">
            <span className="text-lg sm:text-xl font-black text-emerald-700 dark:text-emerald-400">
              {formatINR(dailyRunRateNeeded)}
            </span>
            <span className="text-[10px] font-bold text-slate-400">/ day</span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-500">
            For {daysRemaining} days remaining
          </p>
        </div>

        {/* Metric 4: Deals Closed & Cash Collected */}
        <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3 shadow-2xs backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Deals & Cash</span>
            <Trophy className="h-3.5 w-3.5 text-orange-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              {dealsClosedCount}
            </span>
            <span className="text-xs font-semibold text-slate-500">deals closed</span>
          </div>
          <p className="mt-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
            Advance: {formatINR(collected)} collected
          </p>
        </div>
      </div>

      {/* Progress Bar & Milestones Section (Collapsible) */}
      {isExpanded && (
        <div className="relative mt-4 pt-3 border-t border-amber-200/60 dark:border-slate-800 space-y-3">
          {/* Progress Bar with Gradient */}
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              <span className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                <span>Sprint Progress Track</span>
              </span>
              <span>
                {formatINR(achieved)} of {formatINR(target)} ({progressPct}%)
              </span>
            </div>
            <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800 p-0.5 shadow-inner">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600 transition-all duration-700 ease-out shadow-xs"
                style={{ width: `${Math.max(2, Math.min(100, progressPct))}%` }}
              />
            </div>
          </div>

          {/* 4 Milestones */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
            {milestones.map((m, idx) => (
              <div
                key={m.amount}
                className={`flex items-center gap-2 rounded-lg p-2 text-xs border transition-all ${
                  m.reached
                    ? "bg-emerald-50 text-emerald-900 border-emerald-300 dark:bg-emerald-950/40 dark:text-emerald-200 dark:border-emerald-800 font-bold shadow-2xs"
                    : "bg-white/70 text-slate-600 border-slate-200 dark:bg-slate-900/60 dark:text-slate-400 dark:border-slate-800"
                }`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                    m.reached
                      ? "bg-emerald-600 text-white"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {m.reached ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{m.label}</div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400">
                    {formatINR(m.amount)}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Sprint Strategy & Motivation Footnote */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 border border-amber-300/40 dark:border-amber-700/30">
            <div className="flex items-center gap-2 font-medium">
              <Compass className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                <strong>Sprint Game Plan:</strong> 10 onboarding packages @ ₹5,000 or 25 menu setups @ ₹2,000 hits ₹50,000 cleanly. Target 2–3 closures daily!
              </span>
            </div>
            <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 shrink-0">
              Run Rate: ~{formatINR(dailyRunRateNeeded)}/day
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
