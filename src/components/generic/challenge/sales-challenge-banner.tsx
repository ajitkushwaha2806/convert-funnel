"use client";

import { SalesChallengeData } from "@/components/pages/leads/leads.types";
import { formatINR } from "@/components/pages/leads/constants/lead-table.constants";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Plus,
  Target,
  TrendingUp,
  Trophy,
} from "lucide-react";

interface SalesChallengeBannerProps {
  challenge?: SalesChallengeData | null;
  challenges?: SalesChallengeData[];
  onSwitchChallenge?: (id: string) => void;
  onCreateChallenge?: () => void;
  className?: string;
}

export function SalesChallengeBanner({
  challenge,
  challenges = [],
  onSwitchChallenge,
  onCreateChallenge,
  className = "",
}: SalesChallengeBannerProps) {
  const target = challenge?.target ?? 50000;
  const achieved = challenge?.achieved ?? 0;
  const collected = challenge?.collected ?? 0;
  const remaining = challenge?.remaining ?? target;
  const progressPct = challenge?.progressPct ?? 0;
  const currentDay = challenge?.currentDay ?? 1;
  const daysTotal = challenge?.daysTotal ?? 7;
  const daysRemaining = challenge?.daysRemaining ?? 7;
  const dailyRunRateNeeded = challenge?.dailyRunRateNeeded ?? Math.ceil(target / daysTotal);
  const dealsClosedCount = challenge?.dealsClosedCount ?? 0;
  const milestones = challenge?.milestones ?? [];

  const dateRangeLabel =
    challenge?.startDate && challenge?.endDate
      ? `${new Date(challenge.startDate).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
        })} – ${new Date(challenge.endDate).toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })}`
      : "14 Dec – 21 Dec 2026";

  const statusBadge =
    challenge?.status === "completed"
      ? { label: "Completed", cls: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300" }
      : challenge?.status === "upcoming"
      ? { label: "Upcoming", cls: "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300" }
      : { label: `Day ${currentDay} of ${daysTotal} • ${daysRemaining}d left`, cls: "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300" };

  return (
    <div
      className={`rounded-md border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900 space-y-4 ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-sm">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
                {challenge?.title || "7-Day Dec Sprint"}
              </h3>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${statusBadge.cls}`}
              >
                <Clock className="h-3 w-3" />
                {statusBadge.label}
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>{dateRangeLabel}</span>
              <span>•</span>
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Target: {formatINR(target)}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {challenges.length > 1 && onSwitchChallenge && (
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-md border border-slate-200 dark:border-slate-700">
              {challenges.slice(0, 3).map((c) => (
                <button
                  key={c.id || c.title}
                  type="button"
                  onClick={() => c.id && onSwitchChallenge(c.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    c.id === challenge?.id
                      ? "bg-white text-slate-900 shadow-2xs dark:bg-slate-900 dark:text-white"
                      : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
                  }`}
                >
                  {c.title}
                </button>
              ))}
            </div>
          )}

          {onCreateChallenge && (
            <Button
              size="sm"
              variant="outline"
              onClick={onCreateChallenge}
              className="gap-1.5 text-xs font-semibold border-indigo-200 text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950/40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Challenge</span>
            </Button>
          )}
        </div>
      </div>

      {/* 4 Clean KPI Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-md border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Achieved</span>
            <Target className="h-3.5 w-3.5 text-indigo-500" />
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {formatINR(achieved)}
          </div>
          <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
            {progressPct}% of {formatINR(target)}
          </div>
        </div>

        <div className="rounded-md border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Remaining</span>
            <Flame className="h-3.5 w-3.5 text-amber-500" />
          </div>
          <div className="mt-1 text-lg font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {formatINR(remaining)}
          </div>
          <div className="text-[11px] text-slate-500">
            {remaining === 0 ? "Target reached" : "To hit goal"}
          </div>
        </div>

        <div className="rounded-md border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Daily Pace Needed</span>
            <TrendingUp className="h-3.5 w-3.5 text-emerald-500" />
          </div>
          <div className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {formatINR(dailyRunRateNeeded)}
            <span className="text-[11px] font-medium text-slate-400">/day</span>
          </div>
          <div className="text-[11px] text-slate-500">
            {daysRemaining}d remaining
          </div>
        </div>

        <div className="rounded-md border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Deals & Cash</span>
            <Trophy className="h-3.5 w-3.5 text-orange-500" />
          </div>
          <div className="mt-1 text-lg font-bold text-slate-900 dark:text-white tabular-nums">
            {dealsClosedCount} <span className="text-xs font-medium text-slate-500">won</span>
          </div>
          <div className="text-[11px] text-slate-500">
            {formatINR(collected)} collected
          </div>
        </div>
      </div>

      {/* Progress Bar + Compact Milestones */}
      <div className="space-y-2.5">
        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-indigo-600 transition-all duration-700 ease-out"
            style={{ width: `${Math.max(progressPct > 0 ? 2 : 0, Math.min(100, progressPct))}%` }}
          />
        </div>

        {milestones.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {milestones.map((m) => (
              <div
                key={m.amount}
                className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs border ${
                  m.reached
                    ? "bg-emerald-50/70 text-emerald-800 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800 font-semibold"
                    : "bg-white text-slate-500 border-slate-100 dark:bg-slate-900 dark:text-slate-400 dark:border-slate-800"
                }`}
              >
                <CheckCircle2
                  className={`h-3.5 w-3.5 shrink-0 ${
                    m.reached ? "text-emerald-600" : "text-slate-300 dark:text-slate-700"
                  }`}
                />
                <span className="truncate">{m.label}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
