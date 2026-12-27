import { connectDB } from "@/lib/db";
import { LeadModel } from "@/models/Lead.model";
import { LeadSourceModel } from "@/models/LeadSource.model";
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
      $or: [
        { status: { $in: ["new", "not_connected"] } },
        { status: "in_discussion", distributionState: "assigned" },
      ],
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

    // Priority 0: Serve this employee's own due follow-up before pulling from Godown
    const dueFollowUp = await this.claimDueFollowUpForEmployee(
      organisationId,
      memberId,
      member.email
    );
    if (dueFollowUp) {
      return { lead: dueFollowUp, reason: "due_followup" };
    }

    await Promise.all([
      this.releaseExpiredCooldownLeads(organisationId),
      this.releaseMissedFollowUps(organisationId),
    ]);

    // Load active teams, sources, and routing rules
    const [allActiveTeams, sources, rules] = await Promise.all([
      LeadTeamModel.find({
        organisationId,
        isActive: true,
      })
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

    // Determine eligible source groups ordered by priority (1 = highest)
    let prioritizedSourceGroups: { codes: string[]; teamId: string }[] = [];

    if (rules.length > 0) {
      if (eligibleTeams.length === 0) {
        return { lead: null, reason: "no_eligible_active_team" };
      }
      const eligibleTeamIds = new Set(
        eligibleTeams.map((t) => t._id.toString())
      );

      // Source-based priority check: if a higher-priority rule for the same source
      // has an active team with at least one online & available member, reserve that source for it.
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

      const isHigherPriorityTeamAvailableForSource = async (
        teamId: string,
        sourceId: string
      ): Promise<boolean> => {
        const cacheKey = `${teamId}:${sourceId}`;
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
          if (
            cfg.allowedSourceIds &&
            cfg.allowedSourceIds.length > 0 &&
            !cfg.allowedSourceIds.includes(sourceId)
          ) {
            continue;
          }
          hasOnlineMember = true;
          break;
        }
        teamAvailabilityCache.set(cacheKey, hasOnlineMember);
        return hasOnlineMember;
      };

      const candidateRules = rules
        .filter((r) => {
          if (!eligibleTeamIds.has(r.teamId)) return false;
          if (!activeSourceById.has(r.sourceId)) return false;
          if (
            allowedSourceIds.length > 0 &&
            !allowedSourceIds.includes(r.sourceId)
          ) {
            return false;
          }
          return true;
        })
        .sort((a, b) => {
          const sA = activeSourceById.get(a.sourceId)?.priority || 1;
          const sB = activeSourceById.get(b.sourceId)?.priority || 1;
          if (sA !== sB) return sA - sB;
          return (a.priority || 1) - (b.priority || 1);
        });

      const matchingRules: typeof candidateRules = [];
      for (const r of candidateRules) {
        const higherRulesForSource = rules.filter(
          (other) =>
            other.sourceId === r.sourceId &&
            other.teamId !== r.teamId &&
            (other.priority || 1) < (r.priority || 1)
        );
        let claimedByHigherTeam = false;
        for (const hr of higherRulesForSource) {
          if (
            await isHigherPriorityTeamAvailableForSource(hr.teamId, r.sourceId)
          ) {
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

      // Group by Lead Source Priority so higher-priority sources (e.g. P1 Hot Leads)
      // are always finished before lower-priority sources (e.g. P2 All-Time Data)
      const bySourcePriority = new Map<number, { codes: string[]; teamId: string }>();
      for (const r of matchingRules) {
        const sp = activeSourceById.get(r.sourceId)?.priority || 1;
        const code = activeSourceById.get(r.sourceId)?.code || "";
        if (!code) continue;
        const existing = bySourcePriority.get(sp);
        if (existing) {
          if (!existing.codes.includes(code)) existing.codes.push(code);
        } else {
          bySourcePriority.set(sp, { codes: [code], teamId: r.teamId });
        }
      }
      prioritizedSourceGroups = Array.from(bySourcePriority.entries())
        .sort((a, b) => a[0] - b[0])
        .map((entry) => entry[1]);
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
      const rules = await LeadRoutingRuleModel.find({
        organisationId,
        sourceId: source._id.toString(),
        isActive: true,
      })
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
    lead.status = nextStatus;
    lead.distributionState = "waiting";
    lead.assignedTo = {
      id: "",
      name: "Unassigned",
      email: "",
      initials: "",
    };
    lead.assignedAt = undefined;
    lead.assignedTeamId = "";
    lead.returnedCount = (lead.returnedCount || 0) + 1;
    lead.lastReturnedAt = new Date();
    lead.lastReturnedById = memberId;
    lead.cooldownUntil =
      cooldownMinutes > 0
        ? new Date(Date.now() + cooldownMinutes * 60 * 1000)
        : undefined;

    lead.history.push({
      action: "status_change",
      fromStatus: previousStatus,
      toStatus: nextStatus,
      notes: reason || "Returned to Lead Godown (Not Connected)",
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
   * Transitions any `not_connected` leads in the Godown whose cooldown has expired
   * back to `new` and logs the transition in `history`.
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
      distributionState: "waiting",
      cooldownUntil: { $ne: null, $lte: now },
    })
      .select("_id")
      .lean();

    if (expiredLeads.length === 0) return 0;

    const ids = expiredLeads.map((l) => l._id);
    await LeadModel.updateMany(
      { _id: { $in: ids } },
      {
        $set: { status: "new" },
        $unset: { cooldownUntil: 1 },
        $push: {
          history: {
            action: "status_change",
            fromStatus: "not_connected",
            toStatus: "new",
            notes: "Cooldown completed — moved back to New in Lead Godown",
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
   * If org setting `followUpMissedAction === "return_to_godown"`,
   * returns overdue `in_discussion` leads whose owner is not ONLINE back to Lead Godown.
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

    if (org?.followUpMissedAction !== "return_to_godown") return 0;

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

    if (overdueLeads.length === 0) return 0;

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
    if (toRelease.length === 0) return 0;

    const now = new Date();
    const bulkOps = toRelease.map((l) => ({
      updateOne: {
        filter: { _id: l._id },
        update: {
          $set: {
            status: "new",
            distributionState: "waiting",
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
    emitOrgRealtimeEvent(organisationId, "LEAD_RETURNED", {
      count: toRelease.length,
      missedFollowUp: true,
    });
    return toRelease.length;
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
