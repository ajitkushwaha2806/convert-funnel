import { connectDB } from "@/lib/db";
import { LeadModel } from "@/models/Lead.model";
import { LeadSourceModel } from "@/models/LeadSource.model";
import { LeadGodownModel } from "@/models/LeadGodown.model";
import { LeadTeamModel } from "@/models/LeadTeam.model";
import { LeadRoutingRuleModel } from "@/models/LeadRoutingRule.model";
import { EmployeeDistributionConfigModel } from "@/models/EmployeeDistributionConfig.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { DistributionCursorModel } from "@/models/DistributionCursor.model";
import { OrganisationModel } from "@/models/Organisation.model";
import {
  emitMemberRealtimeEvent,
  emitOrgRealtimeEvent,
} from "@/lib/realtime-bus";

const UNASSIGNED_FILTER = {
  $or: [
    { "assignedTo.name": "Unassigned" },
    { "assignedTo.name": "" },
    { "assignedTo.name": { $exists: false } },
  ],
};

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

export class LeadDistributionEngine {
  /**
   * Counts how many fresh leads an employee is currently processing.
   * Does NOT include `in_discussion` (held), `converted`, or `not_interested`.
   */
  static async getEmployeeFreshCount(
    organisationId: string,
    memberId: string
  ): Promise<number> {
    return LeadModel.countDocuments({
      organisationId,
      "assignedTo.id": memberId,
      distributionState: { $ne: "held" },
      status: { $in: ["new", "not_connected"] },
    });
  }

  /**
   * Priority 0: Promotes the earliest due follow-up owned by `memberId`
   * (`status: "in_discussion"`, `distributionState: "held"`, `paymentDueDate <= now`)
   * onto the employee's active desk (`distributionState: "assigned"`).
   */
  static async claimDueFollowUpForEmployee(
    organisationId: string,
    memberId: string,
    memberEmail = ""
  ) {
    await connectDB();
    const now = new Date();
    const dueFollowUp = await LeadModel.findOneAndUpdate(
      {
        organisationId,
        "assignedTo.id": memberId,
        status: "in_discussion",
        distributionState: "held",
        paymentDueDate: { $ne: null, $lte: now },
      },
      {
        $set: {
          distributionState: "assigned",
          assignedAt: now,
        },
        $push: {
          history: {
            action: "assigned",
            notes: "Follow-up due — surfaced to My Lead Desk",
            changedBy: "Distribution Engine",
            changedById: memberId,
            changedByEmail: memberEmail,
            timestamp: now,
          },
        },
      },
      { sort: { paymentDueDate: 1 }, new: true }
    );

    if (dueFollowUp) {
      const payload = {
        leadId: dueFollowUp._id.toString(),
        memberId,
        teamId: dueFollowUp.assignedTeamId || "",
        isFollowUp: true,
      };
      emitOrgRealtimeEvent(organisationId, "LEAD_ASSIGNED", payload);
      emitMemberRealtimeEvent(memberId, "LEAD_ASSIGNED", payload);
    }

    return dueFollowUp;
  }

  static async getTeamFreshCount(
    organisationId: string,
    teamId: string
  ): Promise<number> {
    return LeadModel.countDocuments({
      organisationId,
      assignedTeamId: teamId,
      status: { $in: ["new", "not_connected"] },
      distributionState: { $ne: "held" },
    });
  }

  /**
   * Atomically claims the next eligible lead from the Lead Godown for an ONLINE employee.
   */
  static async claimNextLeadForEmployee(
    organisationId: string,
    memberId: string
  ) {
    await connectDB();

    const [member, config] = await Promise.all([
      OrganizationMemberModel.findOne({
        _id: memberId,
        organisationId,
        status: "Active",
      }).lean(),
      EmployeeDistributionConfigModel.findOne({
        organisationId,
        memberId,
      }).lean(),
    ]);

    if (!member) return { lead: null, reason: "member_not_found" };
    if (config?.availabilityStatus !== "ONLINE") {
      return { lead: null, reason: "employee_not_online" };
    }
    if (config?.autoDistributionEnabled === false) {
      return { lead: null, reason: "auto_distribution_disabled" };
    }

    const maxActive = config?.maxActiveLeads || 1;
    const currentFresh = await this.getEmployeeFreshCount(
      organisationId,
      memberId
    );
    if (currentFresh >= maxActive) {
      return { lead: null, reason: "capacity_reached" };
    }

    await Promise.all([
      this.releaseExpiredCooldownLeads(organisationId),
      this.releaseMissedFollowUps(organisationId),
    ]);

    // Load active teams, godowns, sources, and routing rules
    const [allActiveTeams, godowns, sources, rules] = await Promise.all([
      LeadTeamModel.find({
        organisationId,
        isActive: true,
      })
        .sort({ priority: 1 })
        .lean(),
      LeadGodownModel.find({ organisationId, isActive: true })
        .sort({ priority: 1 })
        .lean(),
      LeadSourceModel.find({ organisationId, isActive: true })
        .sort({ priority: 1 })
        .lean(),
      LeadRoutingRuleModel.find({ organisationId, isActive: true })
        .sort({ priority: 1 })
        .lean(),
    ]);

    const teams = allActiveTeams.filter((t) =>
      (t.memberIds || []).includes(memberId)
    );

    // Filter teams that still have capacity
    const eligibleTeams = [];
    for (const t of teams) {
      const teamCount = await this.getTeamFreshCount(
        organisationId,
        t._id.toString()
      );
      if (teamCount < (t.maxActiveLeads || 20)) {
        eligibleTeams.push(t);
      }
    }

    const allowedSourceIds = config?.allowedSourceIds || [];
    const activeSourceById = new Map(
      sources.map((s) => [s._id.toString(), s])
    );
    const activeGodownById = new Map(
      godowns.map((g) => [g._id.toString(), g])
    );
    const sourcesByGodownId = new Map<string, typeof sources>();
    for (const s of sources) {
      const gId = s.godownId || "";
      if (!gId || !activeGodownById.has(gId)) continue;
      const list = sourcesByGodownId.get(gId) || [];
      list.push(s);
      sourcesByGodownId.set(gId, list);
    }

    // Determine eligible source groups ordered by Team godownOrder & Godown sourceOrder
    const prioritizedSourceGroups: { codes: string[]; teamId: string }[] = [];

    if (rules.length > 0) {
      if (eligibleTeams.length === 0) {
        return { lead: null, reason: "no_eligible_active_team" };
      }
      const eligibleTeamIds = new Set(
        eligibleTeams.map((t) => t._id.toString())
      );

      // Godown-based priority check: if a higher-priority rule for the same godown
      // has an active team with at least one online & available member, reserve that godown for it.
      const activeTeamById = new Map(
        allActiveTeams.map((t) => [t._id.toString(), t])
      );
      let onlineConfigsCache:
        | Map<
            string,
            {
              memberId: string;
              allowedSourceIds?: string[];
              maxActiveLeads?: number;
            }
          >
        | null = null;
      const teamAvailabilityCache = new Map<string, boolean>();

      const getPermittedSourcesForGodown = (
        godownId: string,
        memberAllowedIds: string[]
      ) => {
        const gSources = sourcesByGodownId.get(godownId) || [];
        if (memberAllowedIds.length === 0) return gSources;
        return gSources.filter((s) =>
          memberAllowedIds.includes(s._id.toString())
        );
      };

      const isHigherPriorityTeamAvailableForGodown = async (
        teamId: string,
        godownId: string
      ): Promise<boolean> => {
        const cacheKey = `${teamId}:${godownId}`;
        if (teamAvailabilityCache.has(cacheKey)) {
          return teamAvailabilityCache.get(cacheKey)!;
        }
        const team = activeTeamById.get(teamId);
        if (!team) {
          teamAvailabilityCache.set(cacheKey, false);
          return false;
        }
        if (!onlineConfigsCache) {
          const onlineConfigs = await EmployeeDistributionConfigModel.find({
            organisationId,
            availabilityStatus: "ONLINE",
            autoDistributionEnabled: { $ne: false },
          }).lean();
          onlineConfigsCache = new Map(
            onlineConfigs.map((c) => [c.memberId, c])
          );
        }
        let hasOnlineMember = false;
        for (const mId of team.memberIds || []) {
          const cfg = onlineConfigsCache.get(mId);
          if (!cfg) continue;
          const permitted = getPermittedSourcesForGodown(
            godownId,
            cfg.allowedSourceIds || []
          );
          if (permitted.length === 0) continue;
          hasOnlineMember = true;
          break;
        }
        teamAvailabilityCache.set(cacheKey, hasOnlineMember);
        return hasOnlineMember;
      };

      const getRuleGodownId = (r: (typeof rules)[number]) =>
        r.godownId ||
        (r.sourceId ? activeSourceById.get(r.sourceId)?.godownId || "" : "");

      const candidateRules = rules
        .filter((r) => {
          if (!eligibleTeamIds.has(r.teamId)) return false;
          const gId = getRuleGodownId(r);
          if (!gId || !activeGodownById.has(gId)) return false;
          return getPermittedSourcesForGodown(gId, allowedSourceIds).length > 0;
        })
        .sort((a, b) => {
          const gA = activeGodownById.get(getRuleGodownId(a))?.priority || 1;
          const gB = activeGodownById.get(getRuleGodownId(b))?.priority || 1;
          if (gA !== gB) return gA - gB;
          return (a.priority || 1) - (b.priority || 1);
        });

      const matchingRules: typeof candidateRules = [];
      for (const r of candidateRules) {
        const gId = getRuleGodownId(r);
        const higherRulesForGodown = rules.filter(
          (other) =>
            getRuleGodownId(other) === gId &&
            other.teamId !== r.teamId &&
            (other.priority || 1) < (r.priority || 1)
        );
        let claimedByHigherTeam = false;
        for (const hr of higherRulesForGodown) {
          if (await isHigherPriorityTeamAvailableForGodown(hr.teamId, gId)) {
            claimedByHigherTeam = true;
            break;
          }
        }
        if (!claimedByHigherTeam) {
          matchingRules.push(r);
        }
      }

      if (matchingRules.length === 0) {
        return { lead: null, reason: "no_eligible_routing_rule" };
      }

      // Order by the Team's Godown Priority (team.godownOrder), then by each Godown's internal sourceOrder
      const orderedRules = [...matchingRules].sort((a, b) => {
        const teamA = activeTeamById.get(a.teamId);
        const teamB = activeTeamById.get(b.teamId);
        const gIdA = getRuleGodownId(a);
        const gIdB = getRuleGodownId(b);
        const orderA = Array.isArray(teamA?.godownOrder) ? teamA.godownOrder : [];
        const orderB = Array.isArray(teamB?.godownOrder) ? teamB.godownOrder : [];
        const idxA = orderA.indexOf(gIdA);
        const idxB = orderB.indexOf(gIdB);
        const rankA = idxA >= 0 ? idxA : Number.MAX_SAFE_INTEGER;
        const rankB = idxB >= 0 ? idxB : Number.MAX_SAFE_INTEGER;
        if (rankA !== rankB) return rankA - rankB;
        const gA = activeGodownById.get(gIdA)?.priority || 1;
        const gB = activeGodownById.get(gIdB)?.priority || 1;
        if (gA !== gB) return gA - gB;
        return (a.priority || 1) - (b.priority || 1);
      });

      const seenSourceCodes = new Set<string>();
      for (const r of orderedRules) {
        const gId = getRuleGodownId(r);
        const godown = activeGodownById.get(gId);
        const orderList = Array.isArray(godown?.sourceOrder)
          ? godown.sourceOrder
          : [];
        const orderIdx = new Map(orderList.map((sid, i) => [sid, i]));
        const permittedSources = [...getPermittedSourcesForGodown(gId, allowedSourceIds)].sort(
          (a, b) => {
            const idxA = orderIdx.get(a._id.toString()) ?? Number.MAX_SAFE_INTEGER;
            const idxB = orderIdx.get(b._id.toString()) ?? Number.MAX_SAFE_INTEGER;
            return idxA - idxB;
          }
        );
        for (const src of permittedSources) {
          if (!src.code || seenSourceCodes.has(src.code)) continue;
          seenSourceCodes.add(src.code);
          prioritizedSourceGroups.push({ codes: [src.code], teamId: r.teamId });
        }
      }
    } else if (sources.length > 0) {
      const permittedSources =
        allowedSourceIds.length > 0
          ? sources.filter((s) => allowedSourceIds.includes(s._id.toString()))
          : sources;
      if (allowedSourceIds.length > 0 && permittedSources.length === 0) {
        return { lead: null, reason: "no_permitted_sources" };
      }
      const fallbackTeamId = eligibleTeams[0]?._id.toString() || "";
      for (const s of permittedSources) {
        if (s.code) {
          prioritizedSourceGroups.push({ codes: [s.code], teamId: fallbackTeamId });
        }
      }
    }

    if (prioritizedSourceGroups.length === 0) {
      prioritizedSourceGroups.push({
        codes: [],
        teamId: eligibleTeams[0]?._id.toString() || "",
      });
    }

    const assignedObj = {
      id: memberId,
      name: member.name,
      email: member.email,
      initials: getInitials(member.name),
    };

    const historyEntry = {
      action: "assigned",
      notes: `Auto-assigned from Lead Godown to ${member.name}`,
      changedBy: "Distribution Engine",
      changedById: memberId,
      changedByEmail: member.email,
      timestamp: new Date(),
    };

    let claimed = null;
    let matchedTeamId = "";

    for (const group of prioritizedSourceGroups) {
      const now = new Date();
      const andClauses: Record<string, unknown>[] = [
        {
          $or: [
            { cooldownUntil: { $exists: false } },
            { cooldownUntil: null },
            { cooldownUntil: { $lte: now } },
          ],
        },
      ];
      if (group.codes.length > 0) {
        andClauses.push({
          $or: [
            { sourceCode: { $in: group.codes } },
            { source: { $in: group.codes } },
          ],
        });
      }

      const baseQuery: Record<string, unknown> = {
        organisationId,
        status: { $in: ["new", "not_connected"] },
        distributionState: { $nin: ["held", "closed"] },
        ...UNASSIGNED_FILTER,
        $and: andClauses,
      };

      // Prefer a lead not just returned by this same employee
      claimed = await LeadModel.findOneAndUpdate(
        {
          ...baseQuery,
          lastReturnedById: { $ne: memberId },
        },
        {
          $set: {
            assignedTo: assignedObj,
            assignedAt: new Date(),
            assignedTeamId: group.teamId,
            distributionState: "assigned",
            cooldownUntil: null,
          },
          $push: { history: historyEntry },
        },
        { sort: { createdAt: 1 }, new: true }
      );

      if (!claimed) {
        claimed = await LeadModel.findOneAndUpdate(
          baseQuery,
          {
            $set: {
              assignedTo: assignedObj,
              assignedAt: new Date(),
              assignedTeamId: group.teamId,
              distributionState: "assigned",
              cooldownUntil: null,
            },
            $push: { history: historyEntry },
          },
          { sort: { createdAt: 1 }, new: true }
        );
      }

      if (claimed) {
        matchedTeamId = group.teamId;
        break;
      }
    }

    if (claimed) {
      const payload = {
        leadId: claimed._id.toString(),
        memberId,
        teamId: matchedTeamId,
      };
      emitOrgRealtimeEvent(organisationId, "LEAD_ASSIGNED", payload);
      emitMemberRealtimeEvent(memberId, "LEAD_ASSIGNED", payload);
    }

    return {
      lead: claimed,
      reason: claimed ? "assigned" : "godown_empty",
    };
  }

  /**
   * Attempts to immediately assign a newly created/returned lead to an eligible ONLINE employee.
   */
  static async assignWaitingLead(leadId: string) {
    await connectDB();
    const lead = await LeadModel.findById(leadId).lean();
    if (!lead || !lead.organisationId) return null;
    if (lead.assignedTo?.name && lead.assignedTo.name !== "Unassigned") {
      return null;
    }

    const organisationId = lead.organisationId;
    const sourceCode = (lead.sourceCode || lead.source || "other").toLowerCase();

    const source = await LeadSourceModel.findOne({
      organisationId,
      code: sourceCode,
    }).lean();

    // If source exists and is paused, keep in Godown
    if (source && !source.isActive) return null;

    const onlineConfigs = await EmployeeDistributionConfigModel.find({
      organisationId,
      availabilityStatus: "ONLINE",
      autoDistributionEnabled: true,
    }).lean();

    if (onlineConfigs.length === 0) return null;

    const configByMember = new Map(
      onlineConfigs.map((c) => [c.memberId, c])
    );

    let candidateMemberIds: string[] = [];
    let selectedTeamId = "";
    let hasConfiguredRulesForSource = false;

    if (source) {
      const godownId = source.godownId || "";
      const ruleFilter = godownId
        ? {
            organisationId,
            isActive: true,
            $or: [{ godownId }, { sourceId: source._id.toString() }],
          }
        : {
            organisationId,
            sourceId: source._id.toString(),
            isActive: true,
          };
      const rules = await LeadRoutingRuleModel.find(ruleFilter)
        .sort({ priority: 1 })
        .lean();

      if (rules.length > 0) {
        hasConfiguredRulesForSource = true;
        const teams = await LeadTeamModel.find({
          _id: { $in: rules.map((r) => r.teamId) },
          organisationId,
          isActive: true,
        }).lean();
        const teamMap = new Map(teams.map((t) => [t._id.toString(), t]));

        const eligibleTeamCandidates: {
          rule: (typeof rules)[number];
          teamId: string;
          eligibleInTeam: string[];
        }[] = [];

        for (const rule of rules) {
          const team = teamMap.get(rule.teamId);
          if (!team) continue;
          const teamCount = await this.getTeamFreshCount(
            organisationId,
            team._id.toString()
          );
          if (teamCount >= (team.maxActiveLeads || 20)) continue;

          const eligibleInTeam: string[] = [];
          for (const mId of team.memberIds || []) {
            const cfg = configByMember.get(mId);
            if (!cfg) continue;
            if (
              cfg.allowedSourceIds?.length > 0 &&
              !cfg.allowedSourceIds.includes(source._id.toString())
            ) {
              continue;
            }
            const fresh = await this.getEmployeeFreshCount(organisationId, mId);
            if (fresh < (cfg.maxActiveLeads || 1)) {
              eligibleInTeam.push(mId);
            }
          }

          if (eligibleInTeam.length > 0) {
            eligibleTeamCandidates.push({
              rule,
              teamId: team._id.toString(),
              eligibleInTeam,
            });
          }
        }

        if (eligibleTeamCandidates.length > 0) {
          const weightedCandidates = eligibleTeamCandidates.filter(
            (c) => c.rule.mode === "weighted" && (c.rule.weight || 0) > 0
          );

          if (weightedCandidates.length > 0) {
            const totalWeight = weightedCandidates.reduce(
              (sum, c) => sum + (c.rule.weight || 0),
              0
            );
            let pick = Math.random() * totalWeight;
            let chosen = weightedCandidates[0];
            for (const c of weightedCandidates) {
              pick -= c.rule.weight || 0;
              if (pick <= 0) {
                chosen = c;
                break;
              }
            }
            candidateMemberIds = chosen.eligibleInTeam;
            selectedTeamId = chosen.teamId;
          } else {
            candidateMemberIds = eligibleTeamCandidates[0].eligibleInTeam;
            selectedTeamId = eligibleTeamCandidates[0].teamId;
          }
        }
      }
    }

    // Fallback ONLY when no routing rules exist for this source yet
    if (!hasConfiguredRulesForSource && candidateMemberIds.length === 0) {
      for (const cfg of onlineConfigs) {
        if (
          source &&
          cfg.allowedSourceIds?.length > 0 &&
          !cfg.allowedSourceIds.includes(source._id.toString())
        ) {
          continue;
        }
        const fresh = await this.getEmployeeFreshCount(
          organisationId,
          cfg.memberId
        );
        if (fresh < (cfg.maxActiveLeads || 1)) {
          candidateMemberIds.push(cfg.memberId);
        }
      }
    }

    if (candidateMemberIds.length === 0) return null;

    // Persistent Round-Robin selection
    const scopeKey = selectedTeamId || `org_${sourceCode}`;
    const cursor = await DistributionCursorModel.findOne({
      organisationId,
      scopeKey,
    }).lean();

    let nextMemberId = candidateMemberIds[0];
    if (cursor?.lastEmployeeId) {
      const idx = candidateMemberIds.indexOf(cursor.lastEmployeeId);
      if (idx >= 0) {
        nextMemberId =
          candidateMemberIds[(idx + 1) % candidateMemberIds.length];
      }
    }

    const member = await OrganizationMemberModel.findOne({
      _id: nextMemberId,
      organisationId,
      status: "Active",
    }).lean();
    if (!member) return null;

    const assigned = await LeadModel.findOneAndUpdate(
      { _id: leadId, ...UNASSIGNED_FILTER },
      {
        $set: {
          assignedTo: {
            id: nextMemberId,
            name: member.name,
            email: member.email,
            initials: getInitials(member.name),
          },
          assignedAt: new Date(),
          assignedTeamId: selectedTeamId,
          distributionState: "assigned",
        },
        $push: {
          history: {
            action: "assigned",
            notes: `Auto-assigned to ${member.name}`,
            changedBy: "Distribution Engine",
            changedById: nextMemberId,
            changedByEmail: member.email,
            timestamp: new Date(),
          },
        },
      },
      { new: true }
    );

    if (assigned) {
      await DistributionCursorModel.findOneAndUpdate(
        { organisationId, scopeKey },
        {
          $set: {
            lastEmployeeId: nextMemberId,
            lastTeamId: selectedTeamId,
          },
        },
        { upsert: true }
      );
      const payload = {
        leadId: assigned._id.toString(),
        memberId: nextMemberId,
        teamId: selectedTeamId,
      };
      emitOrgRealtimeEvent(organisationId, "LEAD_ASSIGNED", payload);
      emitMemberRealtimeEvent(nextMemberId, "LEAD_ASSIGNED", payload);
    }

    return assigned;
  }

  /**
   * Returns an unfinished/not-connected lead back to the Lead Godown.
   */
  static async returnLeadToGodown(params: {
    leadId: string;
    organisationId: string;
    memberId: string;
    actorName: string;
    actorEmail: string;
    reason: string;
    nextStatus?: "new" | "not_connected";
    cooldownMinutes?: number;
  }) {
    await connectDB();
    const {
      leadId,
      organisationId,
      memberId,
      actorName,
      actorEmail,
      reason,
      nextStatus = "not_connected",
      cooldownMinutes = 0,
    } = params;

    const lead = await LeadModel.findOne({ _id: leadId, organisationId });
    if (!lead) return null;

    // Never return discussion or converted leads
    if (lead.status === "in_discussion" || lead.status === "converted") {
      return lead;
    }

    const previousStatus = lead.status;
    const nextReturnedCount = (lead.returnedCount || 0) + 1;

    // Check per-godown max not-connected attempts limit
    let maxAttempts = 0;
    if (nextStatus === "not_connected") {
      const srcCode = String(lead.sourceCode || lead.source || "").toLowerCase();
      const srcDoc = lead.sourceId
        ? await LeadSourceModel.findOne({ _id: lead.sourceId, organisationId })
            .select("godownId")
            .lean()
        : srcCode
        ? await LeadSourceModel.findOne({ organisationId, code: srcCode })
            .select("godownId")
            .lean()
        : null;
      const godownDoc = srcDoc?.godownId
        ? await LeadGodownModel.findOne({
            _id: srcDoc.godownId,
            organisationId,
          })
            .select("maxNotConnectedAttempts")
            .lean()
        : null;
      maxAttempts =
        typeof godownDoc?.maxNotConnectedAttempts === "number"
          ? Math.max(0, godownDoc.maxNotConnectedAttempts)
          : 0;
    }

    const reachedMaxAttempts =
      nextStatus === "not_connected" &&
      maxAttempts > 0 &&
      nextReturnedCount >= maxAttempts;

    const holdWithExecutive =
      nextStatus === "not_connected" &&
      !reachedMaxAttempts &&
      cooldownMinutes > 0;

    lead.status = nextStatus;
    if (holdWithExecutive) {
      lead.distributionState = "held";
    } else {
      lead.distributionState = reachedMaxAttempts ? "closed" : "waiting";
      lead.assignedTo = {
        id: "",
        name: "Unassigned",
        email: "",
        initials: "",
      };
      lead.assignedAt = undefined;
      lead.assignedTeamId = "";
    }
    lead.returnedCount = nextReturnedCount;
    lead.lastReturnedAt = new Date();
    lead.lastReturnedById = memberId;
    lead.cooldownUntil =
      !reachedMaxAttempts && cooldownMinutes > 0
        ? new Date(Date.now() + cooldownMinutes * 60 * 1000)
        : undefined;

    lead.history.push({
      action: "status_change",
      fromStatus: previousStatus,
      toStatus: nextStatus,
      notes: reachedMaxAttempts
        ? `${reason || "Not Connected"} — max attempts (${maxAttempts}) reached, closed from distribution`
        : reason ||
          (holdWithExecutive
            ? "Not Connected — held with executive during cooldown"
            : "Returned to Lead Godown (Not Connected)"),
      changedBy: actorName,
      changedById: memberId,
      changedByEmail: actorEmail,
      timestamp: new Date(),
    } as never);

    await lead.save();
    emitOrgRealtimeEvent(organisationId, "LEAD_RETURNED", {
      leadId,
      memberId,
    });
    return lead;
  }

  /**
   * Transitions any `not_connected` leads (waiting in Godown or held with an executive)
   * whose cooldown has expired back to `new` in the Lead Godown and logs the transition.
   */
  static async releaseExpiredCooldownLeads(
    organisationId: string
  ): Promise<number> {
    if (!organisationId) return 0;
    await connectDB();
    const now = new Date();
    const expiredLeads = await LeadModel.find({
      organisationId,
      status: "not_connected",
      distributionState: { $in: ["waiting", "held"] },
      cooldownUntil: { $ne: null, $lte: now },
    })
      .select("_id")
      .lean();

    if (expiredLeads.length === 0) return 0;

    const ids = expiredLeads.map((l) => l._id);
    await LeadModel.updateMany(
      { _id: { $in: ids } },
      {
        $set: {
          status: "new",
          distributionState: "waiting",
          assignedTo: {
            id: "",
            name: "Unassigned",
            email: "",
            initials: "",
          },
          assignedTeamId: "",
        },
        $unset: { cooldownUntil: 1, assignedAt: 1 },
        $push: {
          history: {
            action: "status_change",
            fromStatus: "not_connected",
            toStatus: "new",
            notes:
              "Cooldown completed without connected status — moved back to New in Lead Godown",
            changedBy: "Distribution Engine",
            changedById: "",
            changedByEmail: "",
            timestamp: now,
          },
        },
      }
    );

    return ids.length;
  }

  /**
   * Releases overdue follow-up (`in_discussion`) leads back as `new` in the SAME Godown when:
   * 1. Godown's `followUpRetentionMinutes > 0` and `paymentDueDate` has been overdue past that duration (e.g. 48h).
   * 2. Org setting `followUpMissedAction === "return_to_godown"` and owner is offline past `followUpGraceMinutes`.
   */
  static async releaseMissedFollowUps(organisationId: string): Promise<number> {
    if (!organisationId) return 0;
    await connectDB();

    const org = (await OrganisationModel.findById(organisationId)
      .select("followUpMissedAction followUpGraceMinutes")
      .lean()) as {
      followUpMissedAction?: string;
      followUpGraceMinutes?: number;
    } | null;

    if (!org) return 0;

    let totalReleased = 0;
    const now = new Date();

    const [orgSources, orgGodowns] = await Promise.all([
      LeadSourceModel.find({ organisationId })
        .select("_id code godownId")
        .lean(),
      LeadGodownModel.find({ organisationId })
        .select("_id followUpRetentionMinutes")
        .lean(),
    ]);
    const godownRetentionById = new Map<string, number>();
    for (const gd of orgGodowns) {
      godownRetentionById.set(
        gd._id.toString(),
        typeof gd.followUpRetentionMinutes === "number"
          ? Math.max(0, gd.followUpRetentionMinutes)
          : 0
      );
    }

    const retentionBySourceId = new Map<string, number>();
    const retentionBySourceCode = new Map<string, number>();
    let hasAnyRetention = false;
    for (const src of orgSources) {
      const rMin = src.godownId ? godownRetentionById.get(src.godownId) || 0 : 0;
      if (rMin > 0) hasAnyRetention = true;
      retentionBySourceId.set(src._id.toString(), rMin);
      if (src.code) {
        retentionBySourceCode.set(src.code.toLowerCase(), rMin);
      }
    }

    // 1. Per-godown overdue follow-up expiry -> return as New in the same Godown
    if (hasAnyRetention) {
      const candidateFollowUps = await LeadModel.find({
        organisationId,
        status: "in_discussion",
        distributionState: { $ne: "closed" },
        paymentDueDate: { $ne: null },
      })
        .select("_id paymentDueDate sourceId sourceCode source")
        .lean();

      const overdueLeads = candidateFollowUps.filter((l) => {
        if (!l.paymentDueDate) return false;
        const srcMin =
          (l.sourceId ? retentionBySourceId.get(l.sourceId) : undefined) ??
          retentionBySourceCode.get(
            String(l.sourceCode || l.source || "").toLowerCase()
          ) ??
          0;
        if (srcMin <= 0) return false;
        return (
          new Date(l.paymentDueDate).getTime() <=
          now.getTime() - srcMin * 60 * 1000
        );
      });

      if (overdueLeads.length > 0) {
        const overdueOps = overdueLeads.map((l) => ({
          updateOne: {
            filter: { _id: l._id },
            update: {
              $set: {
                status: "new",
                distributionState: "waiting",
                returnedCount: 0,
                assignedTeamId: "",
                assignedTo: {
                  id: "",
                  name: "Unassigned",
                  email: "",
                  initials: "",
                },
              },
              $unset: {
                assignedAt: 1,
                cooldownUntil: 1,
                paymentDueDate: 1,
                lastReturnedAt: 1,
                lastReturnedById: 1,
              },
              $push: {
                history: {
                  action: "status_change",
                  fromStatus: "in_discussion",
                  toStatus: "new",
                  notes: "Due follow-up expired — returned as New in same Godown",
                  changedBy: "Distribution Engine",
                  changedById: "",
                  changedByEmail: "",
                  timestamp: now,
                },
              },
            },
          },
        }));
        await LeadModel.bulkWrite(overdueOps);
        totalReleased += overdueOps.length;
      }
    }

    // 2. Missed follow-up grace period -> return to godown if owner offline
    if (org.followUpMissedAction === "return_to_godown") {
      const graceMin =
        typeof org.followUpGraceMinutes === "number"
          ? Math.max(0, org.followUpGraceMinutes)
          : 120;
      const cutoff = new Date(Date.now() - graceMin * 60 * 1000);

      const overdueLeads = await LeadModel.find({
        organisationId,
        status: "in_discussion",
        distributionState: { $in: ["held", "assigned"] },
        paymentDueDate: { $ne: null, $lte: cutoff },
      })
        .select("_id assignedTo")
        .lean();

      if (overdueLeads.length > 0) {
        const onlineConfigs = await EmployeeDistributionConfigModel.find({
          organisationId,
          availabilityStatus: "ONLINE",
        })
          .select("memberId")
          .lean();
        const onlineSet = new Set(onlineConfigs.map((c) => c.memberId));

        const toRelease = overdueLeads.filter(
          (l) => !l.assignedTo?.id || !onlineSet.has(l.assignedTo.id)
        );
        if (toRelease.length > 0) {
          const bulkOps = toRelease.map((l) => ({
            updateOne: {
              filter: { _id: l._id },
              update: {
                $set: {
                  status: "new",
                  distributionState: "waiting",
                  returnedCount: 0,
                  assignedTeamId: "",
                  assignedTo: {
                    id: "",
                    name: "Unassigned",
                    email: "",
                    initials: "",
                  },
                },
                $unset: {
                  assignedAt: 1,
                  cooldownUntil: 1,
                  paymentDueDate: 1,
                  lastReturnedAt: 1,
                  lastReturnedById: 1,
                },
                $push: {
                  history: {
                    action: "status_change",
                    fromStatus: "in_discussion",
                    toStatus: "new",
                    notes: `Missed follow-up by ${
                      l.assignedTo?.name || "rep"
                    } after grace period — returned to Lead Godown`,
                    changedBy: "Distribution Engine",
                    changedById: "",
                    changedByEmail: "",
                    timestamp: now,
                  },
                },
              },
            },
          }));

          await LeadModel.bulkWrite(bulkOps);
          totalReleased += toRelease.length;
        }
      }
    }

    if (totalReleased > 0) {
      emitOrgRealtimeEvent(organisationId, "LEAD_RETURNED", {
        count: totalReleased,
        missedFollowUp: true,
      });
    }
    return totalReleased;
  }

  /**
   * Recovers all unfinished fresh leads from an employee going Offline.
   * Preserves all `in_discussion` and `converted` leads.
   */
  static async recoverOfflineEmployeeLeads(
    organisationId: string,
    memberId: string,
    actorName: string,
    actorEmail: string,
    reason = "Employee went Offline — returned to Lead Godown"
  ) {
    await connectDB();
    const unfinished = await LeadModel.find({
      organisationId,
      "assignedTo.id": memberId,
      status: { $in: ["new", "not_connected"] },
      distributionState: { $ne: "held" },
    })
      .select("_id")
      .lean();

    let returnedCount = 0;
    for (const doc of unfinished) {
      const res = await this.returnLeadToGodown({
        leadId: doc._id.toString(),
        organisationId,
        memberId,
        actorName,
        actorEmail,
        reason,
        nextStatus: "new",
      });
      if (res) returnedCount += 1;
    }
    return returnedCount;
  }

  /**
   * Detects employees whose heartbeat has gone stale while ONLINE,
   * marks them OFFLINE, and returns their unfinished fresh leads to the Godown.
   */
  static async recoverStaleOnlineEmployees(
    organisationId: string,
    staleMinutes = 5
  ) {
    await connectDB();
    const cutoff = new Date(Date.now() - staleMinutes * 60 * 1000);

    const staleConfigs = await EmployeeDistributionConfigModel.find({
      organisationId,
      availabilityStatus: "ONLINE",
      $or: [
        { lastHeartbeatAt: { $lt: cutoff } },
        { lastHeartbeatAt: { $exists: false }, updatedAt: { $lt: cutoff } },
      ],
    }).lean();

    if (staleConfigs.length === 0) {
      return { recoveredEmployees: 0, recoveredLeads: 0 };
    }

    let recoveredEmployees = 0;
    let recoveredLeads = 0;

    for (const cfg of staleConfigs) {
      const updated = await EmployeeDistributionConfigModel.findOneAndUpdate(
        { _id: cfg._id, availabilityStatus: "ONLINE" },
        { $set: { availabilityStatus: "OFFLINE" } },
        { new: true }
      );
      if (!updated) continue;

      const member = await OrganizationMemberModel.findById(cfg.memberId)
        .select("name email")
        .lean();

      const count = await this.recoverOfflineEmployeeLeads(
        organisationId,
        cfg.memberId,
        member?.name || "System Recovery",
        member?.email || "",
        "Heartbeat timeout — returned unfinished lead to Lead Godown"
      );
      recoveredEmployees += 1;
      recoveredLeads += count;
    }

    return { recoveredEmployees, recoveredLeads };
  }
}
