import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { LeadModel } from "@/models/Lead.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";

function toISTDateKey(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(d);
}

function parseDateBounds(fromParam: string | null, toParam: string | null) {
  const nowKey = toISTDateKey(new Date());
  const toKey =
    toParam && /^\d{4}-\d{2}-\d{2}$/.test(toParam) ? toParam : nowKey;
  let fromKey =
    fromParam && /^\d{4}-\d{2}-\d{2}$/.test(fromParam) ? fromParam : "";
  if (!fromKey) {
    const d = new Date(`${toKey}T00:00:00.000+05:30`);
    d.setDate(d.getDate() - 6);
    fromKey = toISTDateKey(d);
  }
  const start = new Date(`${fromKey}T00:00:00.000+05:30`);
  const end = new Date(`${toKey}T23:59:59.999+05:30`);
  return { start, end, fromKey, toKey };
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U"
  );
}

/**
 * GET /api/analytics/reporting?organisationId=...&from=YYYY-MM-DD&to=YYYY-MM-DD
 * Admin-only member call, conversion, daily trend, and source-wise analytics report.
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { start, end, fromKey, toKey } = parseDateBounds(
      searchParams.get("from"),
      searchParams.get("to")
    );
    const filterMemberParam =
      searchParams.get("memberIds")?.trim() ||
      searchParams.get("memberId")?.trim() ||
      "all";
    const filterMemberIds =
      filterMemberParam && filterMemberParam !== "all"
        ? new Set(
          filterMemberParam
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        )
        : new Set<string>();

    const filterSourceParam =
      searchParams.get("sources")?.trim().toLowerCase() ||
      searchParams.get("source")?.trim().toLowerCase() ||
      "all";
    const filterSourceCodes =
      filterSourceParam && filterSourceParam !== "all"
        ? new Set(
          filterSourceParam
            .split(",")
            .map((s) => s.trim().toLowerCase())
            .filter(Boolean)
        )
        : new Set<string>();

    const [members, leads] = await Promise.all([
      OrganizationMemberModel.find({ organisationId, status: "Active" })
        .sort({ name: 1 })
        .lean(),
      LeadModel.find({
        organisationId,
        $or: [
          {
            "history.timestamp": {
              $gte: start,
              $lte: end,
            },
          },
          {
            "history.timestamp": {
              $gte: start.toISOString(),
              $lte: end.toISOString(),
            },
          },
          { assignedAt: { $gte: start, $lte: end } },
          { createdAt: { $gte: start, $lte: end } },
        ],
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      } as any)
        .select(
          "source sourceCode status dealAmount receivedAmount assignedTo assignedAt history createdAt"
        )
        .lean(),
    ]);

    const memberById = new Map<string, { id: string; name: string; email: string }>();
    const memberByEmail = new Map<string, string>();
    const memberByName = new Map<string, string>();

    for (const m of members) {
      const mId = m._id.toString();
      memberById.set(mId, { id: mId, name: m.name, email: m.email });
      if (m.email) memberByEmail.set(m.email.toLowerCase(), mId);
      if (m.name) memberByName.set(m.name.trim().toLowerCase(), mId);
    }

    interface MemberAcc {
      memberId: string;
      name: string;
      email: string;
      avatar: string;
      initials: string;
      assignedLeadsCount: number;
      totalCalls: number;
      pickedUpCalls: number;
      notConnectedCalls: number;
      callAgainCount: number;
      inDiscussionCount: number;
      notInterestedCount: number;
      invalidNumberCount: number;
      conversionsCount: number;
      totalDealAmount: number;
      totalCollectedAmount: number;
      totalTalkSec: number;
      talkSamples: number;
    }

    const memberStats = new Map<string, MemberAcc>();
    for (const m of members) {
      const mId = m._id.toString();
      memberStats.set(mId, {
        memberId: mId,
        name: m.name,
        email: m.email,
        avatar: m.avatar || "",
        initials: getInitials(m.name),
        assignedLeadsCount: 0,
        totalCalls: 0,
        pickedUpCalls: 0,
        notConnectedCalls: 0,
        callAgainCount: 0,
        inDiscussionCount: 0,
        notInterestedCount: 0,
        invalidNumberCount: 0,
        conversionsCount: 0,
        totalDealAmount: 0,
        totalCollectedAmount: 0,
        totalTalkSec: 0,
        talkSamples: 0,
      });
    }

    interface SourceAcc {
      source: string;
      totalLeads: number;
      callsMade: number;
      connectedCount: number;
      conversionsCount: number;
      totalDealAmount: number;
      totalCollectedAmount: number;
    }
    const sourceStats = new Map<string, SourceAcc>();

    const getSourceAcc = (src: string) => {
      const key = (src || "other").toLowerCase();
      let acc = sourceStats.get(key);
      if (!acc) {
        acc = {
          source: key,
          totalLeads: 0,
          callsMade: 0,
          connectedCount: 0,
          conversionsCount: 0,
          totalDealAmount: 0,
          totalCollectedAmount: 0,
        };
        sourceStats.set(key, acc);
      }
      return acc;
    };

    // Build daily buckets in IST
    const dailyMap = new Map<
      string,
      { date: string; label: string; calls: number; connected: number; conversions: number }
    >();
    const cursorDate = new Date(`${fromKey}T12:00:00.000+05:30`);
    const endCursor = new Date(`${toKey}T12:00:00.000+05:30`);
    while (cursorDate <= endCursor) {
      const iso = toISTDateKey(cursorDate);
      dailyMap.set(iso, {
        date: iso,
        label: cursorDate.toLocaleDateString("en-IN", {
          day: "2-digit",
          month: "short",
          timeZone: "Asia/Kolkata",
        }),
        calls: 0,
        connected: 0,
        conversions: 0,
      });
      cursorDate.setDate(cursorDate.getDate() + 1);
    }

    let totalCalls = 0;
    let pickedUpCalls = 0;
    let notConnectedCalls = 0;
    let totalCallAgain = 0;
    let totalInDiscussion = 0;
    let totalNotInterested = 0;
    let totalInvalidNumber = 0;
    let totalConversions = 0;
    let totalDealValue = 0;
    let totalCollected = 0;
    let globalTalkSec = 0;
    let globalTalkSamples = 0;

    const allSourceCodes = new Set<string>();

    for (const lead of leads) {
      const srcCode = (lead.sourceCode || lead.source || "other").toLowerCase();
      allSourceCodes.add(srcCode);
      if (filterSourceCodes.size > 0 && !filterSourceCodes.has(srcCode)) continue;

      const sAcc = getSourceAcc(srcCode);
      const createdAt = lead.createdAt ? new Date(lead.createdAt) : null;
      if (createdAt && createdAt >= start && createdAt <= end) {
        sAcc.totalLeads += 1;
      }

      // Count assigned leads to member within date range
      const assignedDate = lead.assignedAt
        ? new Date(lead.assignedAt)
        : createdAt;
      if (assignedDate && assignedDate >= start && assignedDate <= end) {
        let ownerId = lead.assignedTo?.id ? String(lead.assignedTo.id) : "";
        if (!memberStats.has(ownerId) && lead.assignedTo?.email) {
          ownerId =
            memberByEmail.get(String(lead.assignedTo.email).toLowerCase()) || "";
        }
        if (
          ownerId &&
          memberStats.has(ownerId) &&
          (filterMemberIds.size === 0 || filterMemberIds.has(ownerId))
        ) {
          memberStats.get(ownerId)!.assignedLeadsCount += 1;
        }
      }

      const historyList = Array.isArray(lead.history) ? lead.history : [];
      for (const h of historyList) {
        const ts = h.timestamp ? new Date(h.timestamp) : null;
        if (!ts || ts < start || ts > end) continue;

        const changedByStr = String(h.changedBy || "").trim();
        if (
          changedByStr === "Distribution Engine" ||
          changedByStr === "System" ||
          h.action === "assigned" ||
          h.action === "created"
        ) {
          continue;
        }

        // Resolve actor memberId
        let actorId = h.changedById ? String(h.changedById) : "";
        if (!memberStats.has(actorId) && h.changedByEmail) {
          actorId = memberByEmail.get(String(h.changedByEmail).toLowerCase()) || "";
        }
        if (!memberStats.has(actorId) && changedByStr) {
          actorId = memberByName.get(changedByStr.toLowerCase()) || "";
        }
        if (
          !memberStats.has(actorId) &&
          !h.changedById &&
          !h.changedByEmail &&
          !changedByStr &&
          lead.assignedTo?.id
        ) {
          actorId = String(lead.assignedTo.id);
        }

        if (filterMemberIds.size > 0 && !filterMemberIds.has(actorId)) continue;

        const mAcc = actorId ? memberStats.get(actorId) : undefined;
        const dayKey = toISTDateKey(ts);
        const dayBucket = dailyMap.get(dayKey);

        const actionStr = String(h.action || "");
        const toStatusStr = String(h.toStatus || "");

        const isConvertedEvent =
          actionStr === "converted" ||
          actionStr === "re_converted" ||
          (actionStr === "status_change" && toStatusStr === "converted");
        const isNotInterestedEvent =
          actionStr === "not_interested" ||
          (actionStr === "status_change" && toStatusStr === "not_interested");
        const isInDiscussionEvent =
          actionStr === "status_change" && toStatusStr === "in_discussion";
        const isCallAgainEvent =
          actionStr === "status_change" && toStatusStr === "call_again";
        const isInvalidNumberEvent =
          actionStr === "status_change" && toStatusStr === "invalid_number";
        const isNotConnectedEvent =
          actionStr === "not_connected" ||
          (actionStr === "status_change" && toStatusStr === "not_connected");

        const isCallEvent =
          isConvertedEvent ||
          isNotInterestedEvent ||
          isInDiscussionEvent ||
          isCallAgainEvent ||
          isInvalidNumberEvent ||
          isNotConnectedEvent ||
          Boolean(h.callOutcome) ||
          h.callDurationSec !== undefined ||
          h.ringingDurationSec !== undefined;

        const isConnected =
          isConvertedEvent ||
          isNotInterestedEvent ||
          isInDiscussionEvent ||
          isCallAgainEvent ||
          h.callOutcome === "picked_up";

        if (isCallEvent) {
          totalCalls += 1;
          sAcc.callsMade += 1;
          if (dayBucket) dayBucket.calls += 1;
          if (mAcc) mAcc.totalCalls += 1;

          if (isConnected) {
            pickedUpCalls += 1;
            sAcc.connectedCount += 1;
            if (dayBucket) dayBucket.connected += 1;
            if (mAcc) mAcc.pickedUpCalls += 1;
          } else if (isInvalidNumberEvent) {
            totalInvalidNumber += 1;
            if (mAcc) mAcc.invalidNumberCount += 1;
          } else {
            notConnectedCalls += 1;
            if (mAcc) mAcc.notConnectedCalls += 1;
          }

          if (isInDiscussionEvent) {
            totalInDiscussion += 1;
            if (mAcc) mAcc.inDiscussionCount += 1;
          } else if (isCallAgainEvent) {
            totalCallAgain += 1;
            if (mAcc) mAcc.callAgainCount += 1;
          } else if (isNotInterestedEvent) {
            totalNotInterested += 1;
            if (mAcc) mAcc.notInterestedCount += 1;
          }

          if (h.callDurationSec && Number(h.callDurationSec) > 0) {
            const dur = Number(h.callDurationSec);
            globalTalkSec += dur;
            globalTalkSamples += 1;
            if (mAcc) {
              mAcc.totalTalkSec += dur;
              mAcc.talkSamples += 1;
            }
          }
        }

        if (isConvertedEvent) {
          const dealAmt = Number(h.dealAmount || lead.dealAmount || 0);
          const recAmt = Number(h.receivedAmount || lead.receivedAmount || 0);
          totalConversions += 1;
          totalDealValue += dealAmt;
          totalCollected += recAmt;
          sAcc.conversionsCount += 1;
          sAcc.totalDealAmount += dealAmt;
          sAcc.totalCollectedAmount += recAmt;
          if (dayBucket) dayBucket.conversions += 1;
          if (mAcc) {
            mAcc.conversionsCount += 1;
            mAcc.totalDealAmount += dealAmt;
            mAcc.totalCollectedAmount += recAmt;
          }
        }
      }
    }

    const memberRows = Array.from(memberStats.values())
      .map((m) => ({
        ...m,
        connectRatePct:
          m.totalCalls > 0
            ? Math.round((m.pickedUpCalls / m.totalCalls) * 100)
            : 0,
        conversionRatePct:
          m.totalCalls > 0
            ? Math.round((m.conversionsCount / m.totalCalls) * 100)
            : 0,
        avgCallDurationSec:
          m.talkSamples > 0 ? Math.round(m.totalTalkSec / m.talkSamples) : 0,
      }))
      .filter(
        (m) => filterMemberIds.size === 0 || filterMemberIds.has(m.memberId)
      )
      .sort(
        (a, b) =>
          b.totalCalls - a.totalCalls || b.conversionsCount - a.conversionsCount
      );

    const sourceRows = Array.from(sourceStats.values())
      .map((s) => ({
        ...s,
        conversionRatePct:
          s.callsMade > 0
            ? Math.round((s.conversionsCount / s.callsMade) * 100)
            : s.totalLeads > 0
              ? Math.round((s.conversionsCount / s.totalLeads) * 100)
              : 0,
      }))
      .sort((a, b) => b.totalLeads - a.totalLeads || b.callsMade - a.callsMade);

    const topCaller =
      [...memberRows].sort((a, b) => b.totalCalls - a.totalCalls)[0] || null;
    const topConverter =
      [...memberRows].sort(
        (a, b) =>
          b.conversionsCount - a.conversionsCount ||
          b.totalDealAmount - a.totalDealAmount
      )[0] || null;

    return NextResponse.json({
      range: {
        from: fromKey,
        to: toKey,
      },
      summary: {
        totalCalls,
        pickedUpCalls,
        notConnectedCalls,
        connectRatePct:
          totalCalls > 0 ? Math.round((pickedUpCalls / totalCalls) * 100) : 0,
        totalConversions,
        conversionRatePct:
          totalCalls > 0 ? Math.round((totalConversions / totalCalls) * 100) : 0,
        totalDealValue,
        totalCollected,
        avgCallDurationSec:
          globalTalkSamples > 0
            ? Math.round(globalTalkSec / globalTalkSamples)
            : 0,
        dispositionCounts: {
          notConnected: notConnectedCalls,
          callAgain: totalCallAgain,
          inDiscussion: totalInDiscussion,
          notInterested: totalNotInterested,
          converted: totalConversions,
          invalidNumber: totalInvalidNumber,
        },
      },
      topCaller: topCaller && topCaller.totalCalls > 0 ? topCaller : null,
      topConverter:
        topConverter && topConverter.conversionsCount > 0 ? topConverter : null,
      dailySeries: Array.from(dailyMap.values()),
      members: memberRows,
      sources: sourceRows,
      allMembers: members.map((m) => ({
        memberId: m._id.toString(),
        name: m.name,
        email: m.email,
        avatar: m.avatar || "",
        initials: getInitials(m.name),
      })),
      allSources: Array.from(allSourceCodes).sort(),
    });
  } catch (err) {
    console.error("GET /api/analytics/reporting error:", err);
    return NextResponse.json(
      { error: "Failed to load reporting analytics" },
      { status: 500 }
    );
  }
}
