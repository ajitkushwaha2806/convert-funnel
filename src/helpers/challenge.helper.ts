import { SalesChallengeData } from "@/components/pages/leads/leads.types";

export const CHALLENGE_CONFIG = {
  title: "7-Day Dec Sprint",
  target: 50000,
  startDateISO: "2026-12-14T00:00:00+05:30",
  endDateISO: "2026-12-21T23:59:59+05:30",
  daysTotal: 7,
};

export interface ChallengeDefinition {
  id?: string;
  title: string;
  target: number;
  startDate: string | Date;
  endDate: string | Date;
  isActive?: boolean;
}

function formatCompactINR(amount: number): string {
  if (amount >= 100000) {
    const val = amount / 100000;
    return `₹${Number.isInteger(val) ? val : val.toFixed(1)}L`;
  }
  if (amount >= 1000) {
    const val = amount / 1000;
    return `₹${Number.isInteger(val) ? val : val.toFixed(1)}K`;
  }
  return `₹${amount}`;
}

/**
 * Calculates challenge progress against a given challenge definition (or default 14–21 Dec sprint).
 */
export function calculateChallengeProgress(
  leads: Array<{
    status?: string;
    dealAmount?: number;
    receivedAmount?: number;
    pendingAmount?: number;
    createdAt?: string | Date;
    updatedAt?: string | Date;
    history?: Array<{
      action?: string;
      timestamp?: string | Date;
    }>;
  }>,
  config?: ChallengeDefinition
): SalesChallengeData {
  const title = config?.title || CHALLENGE_CONFIG.title;
  const target = config?.target || CHALLENGE_CONFIG.target;
  const start = new Date(config?.startDate || CHALLENGE_CONFIG.startDateISO);
  const end = new Date(config?.endDate || CHALLENGE_CONFIG.endDateISO);
  const now = new Date();

  const startMs = start.getTime();
  const endMs = end.getTime();
  const daysTotal = Math.max(1, Math.floor((endMs - startMs) / (1000 * 60 * 60 * 24)));

  // Only count converted leads whose conversion / activity falls inside this challenge window
  const convertedLeads = leads.filter((l) => {
    if (l.status !== "converted") return false;

    const conversionEvents = (l.history || []).filter(
      (h) => (h.action === "converted" || h.action === "re_converted") && h.timestamp
    );

    if (conversionEvents.length > 0) {
      const latestConv = conversionEvents[conversionEvents.length - 1];
      const ts = new Date(latestConv.timestamp!).getTime();
      if (!isNaN(ts)) {
        return ts >= startMs && ts <= endMs;
      }
    }

    const refDate = l.updatedAt || l.createdAt;
    if (!refDate) return false;
    const refMs = new Date(refDate).getTime();
    return !isNaN(refMs) && refMs >= startMs && refMs <= endMs;
  });

  const achieved = convertedLeads.reduce((sum, l) => sum + (l.dealAmount || 0), 0);
  const collected = convertedLeads.reduce((sum, l) => sum + (l.receivedAmount || 0), 0);
  const pending = convertedLeads.reduce((sum, l) => sum + (l.pendingAmount || 0), 0);

  const remaining = Math.max(0, target - achieved);
  const progressPct = Number(Math.min(100, (achieved / target) * 100).toFixed(1));

  let status: "upcoming" | "active" | "completed" = "active";
  if (now.getTime() < startMs) {
    status = "upcoming";
  } else if (now.getTime() > endMs) {
    status = "completed";
  }

  const remainingMs = Math.max(0, endMs - now.getTime());
  const hoursRemaining = Math.max(0, Math.ceil(remainingMs / (1000 * 60 * 60)));
  const daysRemaining = Math.max(0, Math.floor(remainingMs / (1000 * 60 * 60 * 24)));

  let currentDay = 1;
  if (now.getTime() >= startMs) {
    const elapsedDays = Math.floor((now.getTime() - startMs) / (1000 * 60 * 60 * 24)) + 1;
    currentDay = Math.min(daysTotal, Math.max(1, elapsedDays));
  }

  const daysLeftForPace = Math.max(1, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));
  const dailyRunRateNeeded = Math.ceil(remaining / daysLeftForPace);

  const m1 = Math.round(target * 0.2);
  const m2 = Math.round(target * 0.5);
  const m3 = Math.round(target * 0.8);
  const m4 = target;

  const milestones = [
    { amount: m1, label: `${formatCompactINR(m1)} Start`, reached: achieved >= m1 },
    { amount: m2, label: `${formatCompactINR(m2)} Halfway`, reached: achieved >= m2 },
    { amount: m3, label: `${formatCompactINR(m3)} Surge`, reached: achieved >= m3 },
    { amount: m4, label: `${formatCompactINR(m4)} Goal`, reached: achieved >= m4 },
  ];

  return {
    id: config?.id,
    title,
    target,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    isActive: config?.isActive ?? true,
    achieved,
    collected,
    pending,
    remaining,
    progressPct,
    daysTotal,
    currentDay,
    daysRemaining,
    hoursRemaining,
    dailyRunRateNeeded,
    dealsClosedCount: convertedLeads.length,
    status,
    milestones,
  };
}
