import { SalesChallengeData } from "@/types/lead";

export const CHALLENGE_CONFIG = {
  title: "7-Day ₹50K Sales Sprint",
  target: 50000,
  startDateISO: "2026-11-30T00:00:00+05:30",
  endDateISO: "2026-12-07T23:59:59+05:30",
  daysTotal: 7,
};

/**
 * Calculates current challenge progress against the 7-day 50k goal.
 */
export function calculateChallengeProgress(leads: Array<{
  status?: string;
  dealAmount?: number;
  receivedAmount?: number;
  pendingAmount?: number;
  createdAt?: string | Date;
  updatedAt?: string | Date;
}>): SalesChallengeData {
  const target = CHALLENGE_CONFIG.target;
  const start = new Date(CHALLENGE_CONFIG.startDateISO);
  const end = new Date(CHALLENGE_CONFIG.endDateISO);
  const now = new Date();

  // Any converted lead from our fresh database counts toward this challenge sprint
  const convertedLeads = leads.filter((l) => l.status === "converted");
  const achieved = convertedLeads.reduce((sum, l) => sum + (l.dealAmount || 0), 0);
  const collected = convertedLeads.reduce((sum, l) => sum + (l.receivedAmount || 0), 0);
  const pending = convertedLeads.reduce((sum, l) => sum + (l.pendingAmount || 0), 0);

  const remaining = Math.max(0, target - achieved);
  const progressPct = Number(Math.min(100, (achieved / target) * 100).toFixed(1));

  let status: "upcoming" | "active" | "completed" = "active";
  if (now.getTime() < start.getTime()) {
    status = "upcoming";
  } else if (now.getTime() > end.getTime()) {
    status = "completed";
  }

  const remainingMs = Math.max(0, end.getTime() - now.getTime());
  const hoursRemaining = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60)));
  const daysRemaining = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));

  let currentDay = 1;
  if (now.getTime() >= start.getTime()) {
    const elapsedDays = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    currentDay = Math.min(7, Math.max(1, elapsedDays));
  }

  const daysLeft = Math.max(1, daysRemaining || 1);
  const dailyRunRateNeeded = Math.ceil(remaining / daysLeft);

  const milestones = [
    { amount: 10000, label: "₹10K Ignition", reached: achieved >= 10000 },
    { amount: 25000, label: "₹25K Halfway", reached: achieved >= 25000 },
    { amount: 40000, label: "₹40K Power Surge", reached: achieved >= 40000 },
    { amount: 50000, label: "₹50K Goal Smashed", reached: achieved >= 50000 },
  ];

  return {
    title: CHALLENGE_CONFIG.title,
    target,
    startDate: CHALLENGE_CONFIG.startDateISO,
    endDate: CHALLENGE_CONFIG.endDateISO,
    achieved,
    collected,
    pending,
    remaining,
    progressPct,
    daysTotal: CHALLENGE_CONFIG.daysTotal,
    currentDay,
    daysRemaining,
    hoursRemaining,
    dailyRunRateNeeded,
    dealsClosedCount: convertedLeads.length,
    status,
    milestones,
  };
}
