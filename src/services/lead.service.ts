import { connectDB } from "@/lib/db";
import { LeadModel } from "@/models/Lead.model";
import { LeadSourceModel } from "@/models/LeadSource.model";
import { LeadGodownModel } from "@/models/LeadGodown.model";
import { ChallengeModel } from "@/models/Challenge.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { OrganisationService } from "@/services/organisation.service";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";
import {
  CreateLeadInput,
  Lead,
  LeadHistoryItem,
  LeadQueryParams,
  LeadSource,
  LeadStatus,
  LeadSummaryMeta,
  MySalesAnalyticsData,
  MySalesCustomerItem,
  PaginationMeta,
  PaymentStatus,
  SalesAnalyticsData,
  ServiceType,
  UpdateLeadInput,
} from "@/components/pages/leads/leads.types";
import { calculatePaymentStatus, calculatePendingAmount } from "@/helpers/lead.helper";
import { SERVICES_CONFIG, SOURCE_LABELS } from "@/constants/lead.constants";
import { calculateChallengeProgress, CHALLENGE_CONFIG } from "@/helpers/challenge.helper";

export class LeadService {
  /**
   * Helper to map a Mongoose document to clean client-ready Lead object
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static toISO(val: unknown): string | undefined {
    if (!val) return undefined;
    if (val instanceof Date) return isNaN(val.getTime()) ? undefined : val.toISOString();
    if (typeof val === "object" && val !== null && "$date" in val) {
      const d = new Date((val as { $date: string }).$date);
      return isNaN(d.getTime()) ? undefined : d.toISOString();
    }
    const d = new Date(val as string | number);
    return isNaN(d.getTime()) ? undefined : d.toISOString();
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static mapDocument(doc: any): Lead {
    return {
      id: doc._id.toString(),
      organisationId: doc.organisationId,
      name: doc.name,
      restaurantName: doc.restaurantName,
      company: doc.company || doc.restaurantName,
      email: doc.email || "",
      phone: doc.phone,
      city: doc.city,
      services: doc.services || [],
      status: doc.status as LeadStatus,
      source: doc.sourceCode || doc.source,
      sourceId: doc.sourceId || "",
      sourceCode: doc.sourceCode || "",
      adSource: doc.adSource || "",
      sourceAccount: doc.sourceAccount || "",
      zomatoUrl: doc.zomatoUrl || "",
      dealAmount: doc.dealAmount || 0,
      collectNowAmount: doc.collectNowAmount || 0,
      paymentLinkId: doc.paymentLinkId || undefined,
      paymentLinkUrl: doc.paymentLinkUrl || undefined,
      paymentLinkStatus: doc.paymentLinkStatus || undefined,
      paymentLinkAmount: doc.paymentLinkAmount || 0,
      paymentLinkSentAt: this.toISO(doc.paymentLinkSentAt),
      paymentLinkSentBy: doc.paymentLinkSentBy || undefined,
      paymentLinkAccountLabel: doc.paymentLinkAccountLabel || undefined,
      receivedAmount: doc.receivedAmount || 0,
      pendingAmount: doc.pendingAmount || 0,
      paymentDueDate: this.toISO(doc.paymentDueDate),
      paymentStatus: doc.paymentStatus,
      workDone: !!doc.workDone,
      workDoneAt: this.toISO(doc.workDoneAt),
      notInterestedReason: doc.notInterestedReason,
      notInterestedNotes: doc.notInterestedNotes,
      customerBudget: doc.customerBudget || 0,
      serviceCharge: doc.serviceCharge || 0,
      trustIssueReason: doc.trustIssueReason,
      trustIssueNotes: doc.trustIssueNotes,
      notes: doc.notes || "",
      score: doc.score || 50,
      assignedTo: doc.assignedTo || { id: "", name: "Unassigned", email: "", initials: "" },
      assignedAt: this.toISO(doc.assignedAt),
      cooldownUntil: this.toISO(doc.cooldownUntil),
      returnedCount: doc.returnedCount || 0,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      history: (doc.history || []).map((h: any) => ({
        id: h._id ? h._id.toString() : "",
        action: h.action,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        dealAmount: h.dealAmount,
        receivedAmount: h.receivedAmount,
        pendingAmount: h.pendingAmount,
        paymentDueDate: this.toISO(h.paymentDueDate),
        paymentStatus: h.paymentStatus,
        services: h.services,
        customerBudget: h.customerBudget,
        serviceCharge: h.serviceCharge,
        trustIssueReason: h.trustIssueReason,
        trustIssueNotes: h.trustIssueNotes,
        notes: h.notes,
        reason: h.reason,
        recordingUrl: h.recordingUrl,
        callDurationSec: h.callDurationSec,
        ringingDurationSec: h.ringingDurationSec,
        callOutcome: h.callOutcome,
        changedBy: h.changedBy,
        changedById: h.changedById,
        changedByEmail: h.changedByEmail,
        timestamp: this.toISO(h.timestamp) || new Date().toISOString(),
      })),
      createdAt: this.toISO(doc.createdAt) || new Date().toISOString(),
      updatedAt: this.toISO(doc.updatedAt) || new Date().toISOString(),
    };
  }

  /**
   * Query leads with search, filters, pagination, sorting & KPI summary
   */
  static async getLeads(params: LeadQueryParams): Promise<{
    leads: Lead[];
    pagination: PaginationMeta;
    summary: LeadSummaryMeta;
  }> {
    await connectDB();

    const {
      organisationId,
      page = 1,
      pageSize = 10,
      search = "",
      sortBy = "createdAt",
      sortOrder = "desc",
      status = "all",
      service = "all",
      source = "all",
      assignment = "all",
      assignedUser = "all",
      selectedDate = "today",
      onlyDuplicates = false,
      godownId = "all",
      assignedTo,
    } = params;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseConditions: any[] = [];

    let orgSources: { _id: { toString(): string }; code?: string; godownId?: string }[] = [];
    let orgGodowns: {
      _id: { toString(): string };
      name: string;
      followUpRetentionMinutes?: number;
    }[] = [];

    if (organisationId) {
      const [, , fetchedSources, fetchedGodowns] = await Promise.all([
        LeadDistributionEngine.releaseExpiredCooldownLeads(organisationId),
        LeadDistributionEngine.releaseMissedFollowUps(organisationId),
        LeadSourceModel.find({ organisationId }).select("_id code godownId").lean(),
        LeadGodownModel.find({ organisationId })
          .sort({ priority: 1, createdAt: 1 })
          .select("_id name followUpRetentionMinutes")
          .lean(),
      ]);
      orgSources = fetchedSources;
      orgGodowns = fetchedGodowns;
      baseConditions.push({ organisationId });
    }

    const assignedOr: Record<string, unknown>[] = [];
    if (assignedTo?.id) assignedOr.push({ "assignedTo.id": assignedTo.id });
    if (assignedTo?.email) assignedOr.push({ "assignedTo.email": assignedTo.email.toLowerCase() });
    const assignedCondition = assignedOr.length > 0 ? { $or: assignedOr } : null;
    if (assignedCondition) {
      baseConditions.push(assignedCondition);
    }

    // 1. Text Search (across restaurantName, name, phone, city, email)
    if (search && search.trim()) {
      const rawQ = search.trim();
      const escapedQ = rawQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const digitsOnly = rawQ.replace(/\D/g, "");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const searchOr: any[] = [
        { restaurantName: { $regex: escapedQ, $options: "i" } },
        { name: { $regex: escapedQ, $options: "i" } },
        { phone: { $regex: escapedQ, $options: "i" } },
        { city: { $regex: escapedQ, $options: "i" } },
        { email: { $regex: escapedQ, $options: "i" } },
      ];
      if (digitsOnly.length >= 4) {
        const flexibleDigits = digitsOnly.split("").join("\\s*");
        searchOr.push({ phone: { $regex: flexibleDigits } });
      }
      baseConditions.push({ $or: searchOr });
    }

    // 3. Filter by food-tech service(s) (comma-separated for multi-select)
    if (service && service !== "all") {
      const servicesList = String(service)
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (servicesList.length === 1) {
        baseConditions.push({ services: servicesList[0] });
      } else if (servicesList.length > 1) {
        baseConditions.push({ services: { $in: servicesList } });
      }
    }

    // 4. Filter by source
    if (source && source !== "all") {
      baseConditions.push({ source });
    }

    // 4b. Filter by assignment (all / assigned / unassigned)
    if (assignment === "assigned") {
      baseConditions.push({
        $or: [
          { "assignedTo.email": { $exists: true, $nin: [null, ""] } },
          { "assignedTo.id": { $exists: true, $nin: [null, ""] } },
        ],
      });
    } else if (assignment === "unassigned") {
      baseConditions.push({
        "assignedTo.email": { $in: [null, ""] },
        "assignedTo.id": { $in: [null, ""] },
      });
    }

    // 4c. Filter by specific assigned user email(s) (comma-separated for multi-select)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let assignedUserCondition: any = null;
    if (assignedUser && assignedUser !== "all") {
      const emails = assignedUser
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (emails.length === 1) {
        const escaped = emails[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        assignedUserCondition = {
          "assignedTo.email": { $regex: `^${escaped}$`, $options: "i" },
        };
      } else if (emails.length > 1) {
        assignedUserCondition = {
          $or: emails.map((em) => {
            const escaped = em.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            return {
              "assignedTo.email": { $regex: `^${escaped}$`, $options: "i" },
            };
          }),
        };
      }
      if (assignedUserCondition) {
        baseConditions.push(assignedUserCondition);
      }
    }

    // 5. Filter by Date (all, today, YYYY-MM-DD, or YYYY-MM-DD..YYYY-MM-DD)
    // For assigned member views / user-filtered views, include leads created OR assigned within the date/range
    const isSearching = Boolean(search && search.trim());
    const includeAssignedDate = Boolean(
      assignedTo || (assignedUser && assignedUser !== "all")
    );
    const buildDateCondition = (start: Date, end: Date) => {
      const rangeExpr = { $gte: start, $lte: end };
      if (!includeAssignedDate) {
        return {
          $or: [
            { createdAt: rangeExpr },
            { paymentDueDate: rangeExpr },
          ],
        };
      }
      return {
        $or: [
          { createdAt: rangeExpr },
          { assignedAt: rangeExpr },
          { paymentDueDate: rangeExpr },
          {
            history: {
              $elemMatch: {
                action: "assigned",
                timestamp: rangeExpr,
              },
            },
          },
        ],
      };
    };

    const toISTKey = (d: Date) =>
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(d);

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let dateCondition: any = null;
    if (selectedDate && selectedDate !== "all" && !(isSearching && selectedDate === "today")) {
      if (selectedDate === "today") {
        const todayKey = toISTKey(new Date());
        const startOfToday = new Date(`${todayKey}T00:00:00.000+05:30`);
        const endOfToday = new Date(`${todayKey}T23:59:59.999+05:30`);
        dateCondition = buildDateCondition(startOfToday, endOfToday);
      } else if (selectedDate.includes("..")) {
        const [startStr, endStr] = selectedDate.split("..");
        if (/^\d{4}-\d{2}-\d{2}$/.test(startStr || "") && /^\d{4}-\d{2}-\d{2}$/.test(endStr || "")) {
          const start = new Date(`${startStr}T00:00:00.000+05:30`);
          const end = new Date(`${endStr}T23:59:59.999+05:30`);
          dateCondition = buildDateCondition(start, end);
        }
      } else if (/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)) {
        const start = new Date(`${selectedDate}T00:00:00.000+05:30`);
        const end = new Date(`${selectedDate}T23:59:59.999+05:30`);
        dateCondition = buildDateCondition(start, end);
      }
    }
    if (dateCondition) baseConditions.push(dateCondition);

    // 5b. Filter by duplicate phone numbers (last 10 digits)
    if (onlyDuplicates && organisationId) {
      const normalize10 = (p?: string) => {
        const digits = String(p || "").replace(/\D/g, "");
        return digits.length >= 7 ? digits.slice(-10) : "";
      };
      const allOrgPhones = await LeadModel.find({ organisationId })
        .select("phone")
        .lean();
      const phonesByKey = new Map<string, string[]>();
      for (const d of allOrgPhones) {
        const key = normalize10(d.phone);
        if (!key || !d.phone) continue;
        const arr = phonesByKey.get(key);
        if (arr) arr.push(d.phone);
        else phonesByKey.set(key, [d.phone]);
      }
      const dupPhones: string[] = [];
      for (const arr of phonesByKey.values()) {
        if (arr.length > 1) dupPhones.push(...arr);
      }
      if (dupPhones.length > 0) {
        baseConditions.push({ phone: { $in: dupPhones } });
      } else {
        baseConditions.push({ _id: { $in: [] } });
      }
    }

    // 5c. Filter by Godown (matches leads whose source belongs to the selected Godown)
    if (godownId && godownId !== "all" && organisationId) {
      const gdSources = orgSources.filter((s) => s.godownId === godownId);
      const gdSourceIds = gdSources.map((s) => s._id.toString());
      const gdSourceCodes = gdSources
        .map((s) => String(s.code || "").trim())
        .filter(Boolean);
      if (gdSourceIds.length > 0 || gdSourceCodes.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const gdOr: any[] = [];
        if (gdSourceIds.length > 0) gdOr.push({ sourceId: { $in: gdSourceIds } });
        if (gdSourceCodes.length > 0) {
          gdOr.push({ sourceCode: { $in: gdSourceCodes } });
          gdOr.push({ source: { $in: gdSourceCodes } });
        }
        baseConditions.push({ $or: gdOr });
      } else {
        baseConditions.push({ _id: { $in: [] } });
      }
    }

    // 2. Filter by status (applied to table rows, excluded from summary status breakdown)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const conditions: any[] =
      status && status !== "all" ? [...baseConditions, { status }] : baseConditions;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = conditions.length > 0 ? { $and: conditions } : {};

    // 5. Total count for filtered query
    const totalCount = await LeadModel.countDocuments(filter);
    const totalPages = Math.ceil(totalCount / pageSize) || 1;
    const skip = (Math.max(1, page) - 1) * pageSize;

    // 6. Sorting map
    const sortFieldMap: Record<string, string> = {
      name: "restaurantName",
      restaurantName: "restaurantName",
      dealAmount: "dealAmount",
      payment: "receivedAmount",
      receivedAmount: "receivedAmount",
      paymentDueDate: "paymentDueDate",
      status: "status",
      createdAt: "createdAt",
    };

    const sortKey = sortFieldMap[sortBy] || "createdAt";
    const sortDirection = sortOrder === "asc" ? 1 : -1;

    // 7. Execute paginated query
    const docs = await LeadModel.find(filter)
      .sort({ [sortKey]: sortDirection })
      .skip(skip)
      .limit(pageSize)
      .lean();

    const leads = docs.map((d) => this.mapDocument(d));

    // Flag duplicate phone numbers (last 10 digits) across current & future leads in the org
    if (organisationId && leads.length > 0) {
      const normalizePhone10 = (p?: string) => {
        const digits = String(p || "").replace(/\D/g, "");
        return digits.length >= 7 ? digits.slice(-10) : "";
      };
      const uniqueKeys = Array.from(
        new Set(leads.map((l) => normalizePhone10(l.phone)).filter(Boolean))
      );
      if (uniqueKeys.length > 0) {
        const suffixRegexes = uniqueKeys.map((k) => ({
          phone: { $regex: `${k.split("").join("\\D*")}\\D*$` },
        }));
        const matchingPhones = await LeadModel.find({
          organisationId,
          $or: suffixRegexes,
        })
          .select("phone")
          .lean();
        const phoneCounts = new Map<string, number>();
        for (const doc of matchingPhones) {
          const key = normalizePhone10(doc.phone);
          if (key) phoneCounts.set(key, (phoneCounts.get(key) || 0) + 1);
        }
        for (const l of leads) {
          const key = normalizePhone10(l.phone);
          const cnt = key ? phoneCounts.get(key) || 0 : 0;
          if (cnt > 1) {
            l.duplicateCount = cnt;
          }
        }
      }
    }

    // Attach Godown info & followUpReassignAt using orgSources / orgGodowns
    if (organisationId && orgGodowns.length > 0) {
      const godownById = new Map(
        orgGodowns.map((g) => [g._id.toString(), g])
      );
      const gdBySrcId = new Map<string, { id: string; name: string; retMin: number }>();
      const gdBySrcCode = new Map<string, { id: string; name: string; retMin: number }>();
      for (const s of orgSources) {
        const gd = s.godownId ? godownById.get(s.godownId) : undefined;
        if (!gd) continue;
        const info = {
          id: gd._id.toString(),
          name: gd.name,
          retMin:
            typeof gd.followUpRetentionMinutes === "number"
              ? Math.max(0, gd.followUpRetentionMinutes)
              : 0,
        };
        gdBySrcId.set(s._id.toString(), info);
        if (s.code) gdBySrcCode.set(s.code.toLowerCase(), info);
      }
      for (const l of leads) {
        const info =
          (l.sourceId ? gdBySrcId.get(l.sourceId) : undefined) ??
          gdBySrcCode.get(String(l.sourceCode || l.source || "").toLowerCase());
        if (info) {
          l.godownId = info.id;
          l.godownName = info.name;
          if (l.status === "in_discussion" && l.paymentDueDate && info.retMin > 0) {
            l.followUpReassignAt = new Date(
              new Date(l.paymentDueDate).getTime() + info.retMin * 60 * 1000
            ).toISOString();
          }
        }
      }
    }

    // 8. Compute KPI summary scoped to all active filters (except status tab)
    const summaryFilter = baseConditions.length > 0 ? { $and: baseConditions } : {};
    const allDocs = await LeadModel.find(
      summaryFilter,
      "status dealAmount receivedAmount pendingAmount createdAt paymentDueDate"
    ).lean();

    let totalPipelineValue = 0;
    let totalReceived = 0;
    let totalPending = 0;
    const statusCounts: Record<LeadStatus, number> = {
      new: 0,
      not_connected: 0,
      call_again: 0,
      in_discussion: 0,
      converted: 0,
      not_interested: 0,
      invalid_number: 0,
    };
    const dateSet = new Set<string>();

    const toDateStr = (date: Date): string => toISTKey(new Date(date));

    for (const doc of allDocs) {
      totalPipelineValue += doc.dealAmount || 0;
      totalReceived += doc.receivedAmount || 0;
      totalPending += doc.pendingAmount || 0;
      if (doc.status && statusCounts[doc.status as LeadStatus] !== undefined) {
        statusCounts[doc.status as LeadStatus]++;
      }
      if (doc.createdAt) {
        dateSet.add(toDateStr(doc.createdAt));
      }
      if (doc.paymentDueDate) {
        dateSet.add(toDateStr(doc.paymentDueDate));
      }
    }

    const availableDates = Array.from(dateSet).sort().reverse();

    return {
      leads,
      pagination: {
        page: Math.max(1, page),
        pageSize,
        totalCount,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      summary: {
        totalCount: allDocs.length,
        totalPipelineValue,
        totalReceived,
        totalPending,
        statusCounts,
        availableDates,
        godowns: orgGodowns.map((g) => ({
          id: g._id.toString(),
          name: g.name,
        })),
        challenge: calculateChallengeProgress(allDocs),
      },
    };
  }

  /**
   * Get single lead by ID
   */
  static async getLeadById(id: string): Promise<Lead | null> {
    await connectDB();
    const doc = await LeadModel.findById(id).lean();
    if (!doc) return null;
    return this.mapDocument(doc);
  }

  /**
   * Create a new Lead and record initial transaction in history
   */
  static async createLead(
    input: CreateLeadInput,
    actor?: string | { id?: string; name?: string; email?: string }
  ): Promise<Lead> {
    await connectDB();

    const actorObj =
      typeof actor === "string"
        ? { name: actor }
        : actor || {};

    const dealAmount = input.dealAmount || 0;
    const receivedAmount = input.receivedAmount || 0;
    const pendingAmount = calculatePendingAmount(dealAmount, receivedAmount);
    const paymentStatus = calculatePaymentStatus(dealAmount, receivedAmount);
    const initialStatus = input.status || "new";

    const assigned =
      input.assignedTo || {
        id: "",
        name: "Unassigned",
        email: "",
        initials: "",
      };

    const initialHistoryItem: Partial<LeadHistoryItem> = {
      action: "created",
      toStatus: initialStatus,
      dealAmount,
      receivedAmount,
      pendingAmount,
      paymentStatus,
      services: input.services,
      notes: input.notes || "Lead created in system",
      changedBy: actorObj.name || assigned.name || "Staff",
      changedById: actorObj.id || assigned.id,
      changedByEmail: actorObj.email || assigned.email,
      timestamp: new Date().toISOString(),
    };

    if (input.paymentDueDate) {
      initialHistoryItem.paymentDueDate = input.paymentDueDate;
    }

    let orgId =
      input.organisationId === "6b257f8ec2ac1311c2a819e6"
        ? "6b2fb2497f52fc26d792effa"
        : input.organisationId;
    if (!orgId) {
      const defaultOrg = await OrganisationService.ensureDefaultOrganisation();
      orgId = defaultOrg.id;
    }

    const rawSource = String(input.sourceCode || input.source || "whatsapp").trim();
    const normalizedCode =
      rawSource
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "") || "whatsapp";

    // Match existing LeadSource by ID, code, or name; auto-create if new so the exact source is preserved
    let resolvedSourceCode = normalizedCode;
    let resolvedSourceId = input.sourceId || "";

    const orgSources = await LeadSourceModel.find({
      organisationId: orgId,
    })
      .select("_id name code")
      .lean();

    const matched =
      (resolvedSourceId &&
        orgSources.find((s) => s._id.toString() === resolvedSourceId)) ||
      orgSources.find((s) => s.code === normalizedCode) ||
      orgSources.find(
        (s) => s.name.trim().toLowerCase() === rawSource.toLowerCase()
      );

    if (matched) {
      resolvedSourceCode = matched.code;
      resolvedSourceId = matched._id.toString();
    } else {
      const displayName =
        rawSource.includes(" ") || /[A-Z]/.test(rawSource)
          ? rawSource
          : rawSource
              .split("_")
              .filter(Boolean)
              .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
              .join(" ");

      try {
        const createdSource = await LeadSourceModel.create({
          organisationId: orgId,
          name: displayName || normalizedCode,
          code: normalizedCode,
          description: "Auto-created from incoming lead payload",
          isActive: true,
        });
        resolvedSourceCode = createdSource.code;
        resolvedSourceId = createdSource._id.toString();
      } catch {
        // Handle race condition if created concurrently
        const existing = await LeadSourceModel.findOne({
          organisationId: orgId,
          code: normalizedCode,
        })
          .select("_id code")
          .lean();
        if (existing) {
          resolvedSourceCode = existing.code;
          resolvedSourceId = existing._id.toString();
        }
      }
    }

    const doc = await LeadModel.create({
      organisationId: orgId,
      name: input.name.trim(),
      restaurantName: input.restaurantName.trim(),
      company: input.restaurantName.trim(),
      email: input.email ? input.email.trim().toLowerCase() : "",
      phone: input.phone.trim(),
      city: input.city.trim(),
      services: input.services || [],
      status: initialStatus,
      source: resolvedSourceCode,
      sourceId: resolvedSourceId,
      sourceCode: resolvedSourceCode,
      distributionState:
        assigned && assigned.name && assigned.name !== "Unassigned"
          ? "assigned"
          : "waiting",
      adSource: input.adSource ? input.adSource.trim() : "",
      sourceAccount: input.sourceAccount ? input.sourceAccount.trim() : "",
      zomatoUrl: input.zomatoUrl ? input.zomatoUrl.trim() : "",
      dealAmount,
      receivedAmount,
      pendingAmount,
      paymentDueDate: input.paymentDueDate ? new Date(input.paymentDueDate) : undefined,
      paymentStatus,
      customerBudget: input.customerBudget || 0,
      serviceCharge: input.serviceCharge || 0,
      trustIssueReason: input.trustIssueReason,
      trustIssueNotes: input.trustIssueNotes,
      notes: input.notes,
      assignedTo: assigned,
      assignedAt:
        assigned && assigned.name && assigned.name !== "Unassigned"
          ? new Date()
          : undefined,
      score: 60,
      history: [initialHistoryItem],
    });

    emitOrgRealtimeEvent(orgId, "LEAD_CREATED", {
      leadId: doc._id.toString(),
      source: doc.sourceCode || doc.source,
    });

    if (
      !input.skipAutoDistribution &&
      (!assigned || !assigned.name || assigned.name === "Unassigned")
    ) {
      try {
        const autoAssigned = await LeadDistributionEngine.assignWaitingLead(
          doc._id.toString()
        );
        if (autoAssigned) {
          return this.mapDocument(autoAssigned);
        }
      } catch (err) {
        console.error("Auto-assign on createLead failed:", err);
      }
    }

    return this.mapDocument(doc);
  }

  /**
   * Update lead and automatically append transition / transaction to history
   * Tracks: new -> in_discussion -> converted -> converted again -> etc.
   */
  static async updateLead(
    id: string,
    updates: UpdateLeadInput,
    actor?: string | { id?: string; name?: string; email?: string }
  ): Promise<Lead | null> {
    await connectDB();

    const actorObj =
      typeof actor === "string"
        ? { name: actor }
        : actor || {};

    const lead = await LeadModel.findById(id);
    if (!lead) return null;

    const previousStatus = lead.status;
    const targetStatus = updates.status || previousStatus;

    // Financial calculations
    const dealAmount =
      updates.dealAmount !== undefined ? updates.dealAmount : lead.dealAmount || 0;
    const receivedAmount =
      updates.receivedAmount !== undefined ? updates.receivedAmount : lead.receivedAmount || 0;
    const pendingAmount = calculatePendingAmount(dealAmount, receivedAmount);
    const paymentStatus =
      updates.paymentStatus || calculatePaymentStatus(dealAmount, receivedAmount);

    // Determine transition action
    let action: LeadHistoryItem["action"] = "status_change";

    if (updates.sales !== undefined && Array.isArray(updates.sales) && !updates.status) {
      const prevCount = Array.isArray(lead.sales) ? lead.sales.length : 0;
      const nextCount = updates.sales.length;
      action = nextCount > prevCount && prevCount > 0 ? "re_converted" : "payment_received";
    } else if (
      updates.workDone !== undefined &&
      updates.workDone !== lead.workDone &&
      !updates.status
    ) {
      action = "work_done";
    } else if (
      updates.receivedAmount !== undefined &&
      updates.receivedAmount !== lead.receivedAmount &&
      !updates.status
    ) {
      action = "payment_received";
    } else if (
      updates.assignedTo &&
      updates.assignedTo.name !== lead.assignedTo?.name &&
      !updates.status
    ) {
      action = "assigned";
    } else if (targetStatus === "converted" && updates.status === "converted") {
      if (previousStatus === "converted") {
        action = "re_converted";
      } else {
        action = "converted";
      }
    } else if (targetStatus === "not_interested") {
      action = "not_interested";
    } else if (
      updates.receivedAmount !== undefined &&
      updates.receivedAmount !== lead.receivedAmount
    ) {
      action = "payment_received";
    } else if (updates.services && updates.services.length > 0) {
      action = "services_updated";
    }

    // Build history transaction log
    const historyItem = {
      action,
      fromStatus: previousStatus,
      toStatus: targetStatus,
      dealAmount,
      receivedAmount,
      pendingAmount,
      paymentDueDate: updates.paymentDueDate
        ? new Date(updates.paymentDueDate)
        : lead.paymentDueDate,
      paymentStatus,
      services: updates.services || lead.services,
      customerBudget:
        updates.customerBudget !== undefined ? updates.customerBudget : lead.customerBudget,
      serviceCharge:
        updates.serviceCharge !== undefined ? updates.serviceCharge : lead.serviceCharge,
      trustIssueReason:
        updates.trustIssueReason !== undefined ? updates.trustIssueReason : lead.trustIssueReason,
      trustIssueNotes:
        updates.trustIssueNotes !== undefined ? updates.trustIssueNotes : lead.trustIssueNotes,
      notes:
        updates.notes ||
        updates.notInterestedNotes ||
        (action === "work_done"
          ? updates.workDone
            ? "Work marked as Done"
            : "Work marked as In Progress"
          : action === "assigned" && updates.assignedTo
          ? updates.assignedTo.name === "Unassigned"
            ? "Lead unassigned"
            : `Lead assigned to ${updates.assignedTo.name}${
                updates.assignedTo.email ? ` (${updates.assignedTo.email})` : ""
              }`
          : action === "payment_received"
          ? `Payment updated: ₹${receivedAmount.toLocaleString("en-IN")} received of ₹${dealAmount.toLocaleString("en-IN")} (₹${pendingAmount.toLocaleString("en-IN")} due)`
          : action === "services_updated"
          ? "Opted services updated"
          : previousStatus === targetStatus
          ? "Customer details updated"
          : `Status changed from ${previousStatus} to ${targetStatus}`),
      reason: updates.notInterestedReason || lead.notInterestedReason,
      recordingUrl: updates.recordingUrl,
      callDurationSec: updates.callDurationSec,
      ringingDurationSec: updates.ringingDurationSec,
      callOutcome: updates.callOutcome,
      changedBy: actorObj.name || "Staff",
      changedById: actorObj.id,
      changedByEmail: actorObj.email,
      timestamp: new Date(),
    };

    // Apply updates
    if (updates.status) {
      lead.status = updates.status;
      if (updates.status === "in_discussion" || updates.status === "call_again") {
        lead.distributionState = "held";
        lead.cooldownUntil = undefined;
      } else if (
        updates.status === "converted" ||
        updates.status === "not_interested" ||
        updates.status === "invalid_number"
      ) {
        lead.distributionState = "closed";
        lead.cooldownUntil = undefined;
      }
    }
    if (updates.name) lead.name = updates.name.trim();
    if (updates.restaurantName) {
      lead.restaurantName = updates.restaurantName.trim();
      lead.company = updates.restaurantName.trim();
    }
    if (updates.email !== undefined) lead.email = updates.email.trim().toLowerCase();
    if (updates.zomatoUrl !== undefined) lead.zomatoUrl = updates.zomatoUrl.trim();
    if (updates.phone) lead.phone = updates.phone.trim();
    if (updates.city) lead.city = updates.city.trim();
    if (updates.services) lead.services = updates.services;
    if (updates.dealAmount !== undefined) lead.dealAmount = dealAmount;
    if (updates.collectNowAmount !== undefined) {
      lead.collectNowAmount = Math.max(0, Number(updates.collectNowAmount) || 0);
    }
    if (updates.receivedAmount !== undefined) lead.receivedAmount = receivedAmount;
    lead.pendingAmount = pendingAmount;
    lead.paymentStatus = paymentStatus;
    if (updates.completedServices !== undefined) {
      const opted = Array.isArray(lead.services) ? lead.services : [];
      const uniqueCompleted = Array.from(
        new Set(updates.completedServices.filter((s) => opted.includes(s)))
      ) as ServiceType[];
      lead.completedServices = uniqueCompleted;
      const allDone = opted.length > 0 && uniqueCompleted.length === opted.length;
      lead.workDone = allDone;
      lead.workDoneAt = allDone ? lead.workDoneAt || new Date() : undefined;
    } else if (updates.workDone !== undefined) {
      lead.workDone = updates.workDone;
      lead.workDoneAt = updates.workDone ? new Date() : undefined;
      lead.completedServices = updates.workDone
        ? ([...(Array.isArray(lead.services) ? lead.services : [])] as ServiceType[])
        : [];
    }

    if (updates.customerStatus !== undefined) {
      lead.customerStatus = updates.customerStatus;
    } else if (updates.workDone !== undefined) {
      if (updates.workDone) {
        lead.customerStatus = "completed";
      } else if (lead.customerStatus === "completed") {
        lead.customerStatus = "active";
      }
    }
    if (updates.customerStatusNote !== undefined) {
      lead.customerStatusNote = updates.customerStatusNote.trim();
    }

    if (updates.sales !== undefined && Array.isArray(updates.sales)) {
      const normalizedSales = updates.sales.map((s, idx) => {
        const sDeal = Math.max(0, Number(s.dealAmount) || 0);
        const sPayments = Array.isArray(s.payments)
          ? s.payments
              .filter((p) => (Number(p.amount) || 0) > 0 && p.paidAt)
              .map((p, pIdx) => ({
                id: p.id || `pay-${Date.now()}-${pIdx + 1}`,
                amount: Math.max(0, Number(p.amount) || 0),
                paidAt: new Date(p.paidAt),
                note: (p.note || "").trim(),
              }))
              .sort((a, b) => a.paidAt.getTime() - b.paidAt.getTime())
          : [];
        const sRec =
          sPayments.length > 0
            ? sPayments.reduce((sum, p) => sum + p.amount, 0)
            : Math.max(0, Number(s.receivedAmount) || 0);
        const sPend = Math.max(0, sDeal - sRec);
        const sPayStatus: PaymentStatus =
          sDeal > 0 && sRec >= sDeal ? "paid" : sRec > 0 ? "partial" : "unpaid";
        const sServices = Array.isArray(s.services) ? s.services : [];
        const rawItems = Array.isArray(s.serviceItems) ? s.serviceItems : [];
        const sServiceItems =
          rawItems.length > 0
            ? rawItems
                .filter((it) => it && it.service && sServices.includes(it.service))
                .map((it) => {
                  const qty = Math.max(1, Math.round(Number(it.qty) || 1));
                  const completedQty = Math.min(
                    qty,
                    Math.max(0, Math.round(Number(it.completedQty) || 0))
                  );
                  return { service: it.service, qty, completedQty };
                })
            : sServices.map((svc) => ({
                service: svc,
                qty: 1,
                completedQty: Array.isArray(s.completedServices) && s.completedServices.includes(svc)
                  ? 1
                  : 0,
              }));
        const sCompleted =
          sServiceItems.length > 0
            ? sServiceItems
                .filter((it) => it.completedQty >= it.qty)
                .map((it) => it.service)
            : Array.isArray(s.completedServices)
            ? Array.from(new Set(s.completedServices.filter((svc) => sServices.includes(svc))))
            : [];
        const sAllDone =
          sServiceItems.length > 0 &&
          sServiceItems.every((it) => it.completedQty >= it.qty);
        const sWorkDone = sAllDone || (sServiceItems.length === 0 && Boolean(s.workDone));
        const rawLifecycle = s.customerStatus || "active";
        const sLifecycle =
          sWorkDone && rawLifecycle === "active"
            ? "completed"
            : !sWorkDone && rawLifecycle === "completed"
            ? "active"
            : rawLifecycle;

        return {
          id: s.id || `sale-${Date.now()}-${idx + 1}`,
          title: (s.title || `Sale ${idx + 1}`).trim(),
          services: sServices,
          completedServices: sCompleted,
          serviceItems: sServiceItems,
          dealAmount: sDeal,
          receivedAmount: sRec,
          pendingAmount: sPend,
          paymentStatus: sPayStatus,
          customerStatus: sLifecycle,
          customerStatusNote: (s.customerStatusNote || "").trim(),
          convertedAt: s.convertedAt ? new Date(s.convertedAt) : undefined,
          paymentDueDate: s.paymentDueDate ? new Date(s.paymentDueDate) : undefined,
          workDone: sWorkDone,
          payments: sPayments,
        };
      });

      lead.sales = normalizedSales;
      lead.markModified("sales");

      if (normalizedSales.length > 0) {
        const totalDeal = normalizedSales.reduce((sum, s) => sum + s.dealAmount, 0);
        const totalRec = normalizedSales.reduce((sum, s) => sum + s.receivedAmount, 0);
        const totalPend = Math.max(0, totalDeal - totalRec);
        lead.dealAmount = totalDeal;
        lead.receivedAmount = totalRec;
        lead.pendingAmount = totalPend;
        lead.paymentStatus =
          totalDeal > 0 && totalRec >= totalDeal ? "paid" : totalRec > 0 ? "partial" : "unpaid";

        const allServices = Array.from(
          new Set(normalizedSales.flatMap((s) => s.services))
        ) as ServiceType[];
        const allCompleted = Array.from(
          new Set(normalizedSales.flatMap((s) => s.completedServices))
        ) as ServiceType[];
        lead.services = allServices;
        lead.completedServices = allCompleted;
        lead.workDone = normalizedSales.every((s) => s.workDone);
        lead.workDoneAt = lead.workDone ? lead.workDoneAt || new Date() : undefined;

        if (normalizedSales.every((s) => s.customerStatus === "completed")) {
          lead.customerStatus = "completed";
        } else if (normalizedSales.some((s) => s.customerStatus === "active")) {
          lead.customerStatus = "active";
        } else {
          lead.customerStatus = normalizedSales[normalizedSales.length - 1].customerStatus;
        }

        const latestDue = normalizedSales
          .filter((s) => s.pendingAmount > 0 && s.paymentDueDate)
          .map((s) => s.paymentDueDate!)
          .sort((a, b) => a.getTime() - b.getTime())[0];
        lead.paymentDueDate = latestDue;

        const firstConverted = normalizedSales
          .filter((s) => s.convertedAt)
          .map((s) => s.convertedAt!)
          .sort((a, b) => a.getTime() - b.getTime())[0];
        if (firstConverted) lead.convertedAt = firstConverted;

        historyItem.dealAmount = totalDeal;
        historyItem.receivedAmount = totalRec;
        historyItem.pendingAmount = totalPend;
        historyItem.paymentStatus = lead.paymentStatus;
        historyItem.services = allServices;
      } else {
        lead.dealAmount = 0;
        lead.receivedAmount = 0;
        lead.pendingAmount = 0;
        lead.paymentStatus = "unpaid";
        lead.services = [];
        lead.completedServices = [];
        lead.workDone = false;
        lead.workDoneAt = undefined;
        lead.paymentDueDate = undefined;
        lead.customerStatus = "active";

        historyItem.dealAmount = 0;
        historyItem.receivedAmount = 0;
        historyItem.pendingAmount = 0;
        historyItem.paymentStatus = "unpaid";
        historyItem.services = [];
      }
    }

    if (updates.customerBudget !== undefined) lead.customerBudget = updates.customerBudget;
    if (updates.serviceCharge !== undefined) lead.serviceCharge = updates.serviceCharge;
    if (updates.trustIssueReason !== undefined) lead.trustIssueReason = updates.trustIssueReason;
    if (updates.trustIssueNotes !== undefined) lead.trustIssueNotes = updates.trustIssueNotes;
    if (updates.notes !== undefined) lead.notes = updates.notes;
    if (updates.source !== undefined || updates.sourceCode !== undefined) {
      const resolvedSrc = String(updates.sourceCode || updates.source || "whatsapp")
        .trim()
        .toLowerCase();
      lead.source = resolvedSrc;
      lead.sourceCode = resolvedSrc;
    }
    if (updates.sourceId !== undefined) lead.sourceId = updates.sourceId;
    if (updates.adSource !== undefined) lead.adSource = updates.adSource.trim();
    if (updates.sourceAccount !== undefined) lead.sourceAccount = updates.sourceAccount.trim();

    if (updates.paymentDueDate !== undefined) {
      lead.paymentDueDate = updates.paymentDueDate
        ? new Date(updates.paymentDueDate)
        : undefined;
    }

    if (updates.convertedAt !== undefined) {
      const nextConvertedDate = updates.convertedAt
        ? new Date(updates.convertedAt)
        : undefined;
      if (nextConvertedDate && !isNaN(nextConvertedDate.getTime())) {
        lead.convertedAt = nextConvertedDate;
        if (Array.isArray(lead.history)) {
          for (let i = lead.history.length - 1; i >= 0; i--) {
            if (
              lead.history[i].action === "converted" ||
              lead.history[i].action === "re_converted"
            ) {
              lead.history[i].timestamp = nextConvertedDate.toISOString();
              lead.markModified("history");
              break;
            }
          }
        }
      }
    }

    if (updates.notInterestedReason !== undefined) {
      lead.notInterestedReason = updates.notInterestedReason;
    }
    if (updates.notInterestedNotes !== undefined) {
      lead.notInterestedNotes = updates.notInterestedNotes;
    }
    if (updates.assignedTo) {
      lead.assignedTo = updates.assignedTo;
      lead.assignedAt =
        updates.assignedTo.name && updates.assignedTo.name !== "Unassigned"
          ? new Date()
          : undefined;
    }

    // Append to transaction history
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lead.history.push(historyItem as any);

    await lead.save();
    return this.mapDocument(lead);
  }

  /**
   * Delete lead
   */
  static async deleteLead(id: string): Promise<boolean> {
    await connectDB();
    const res = await LeadModel.findByIdAndDelete(id);
    return !!res;
  }

  /**
   * Compute comprehensive sales analytics across pipeline, revenue, services, channels & drop-offs
   */
  static async getSalesAnalytics(
    timeRange: string = "all",
    organisationId?: string
  ): Promise<SalesAnalyticsData> {
    await connectDB();

    const now = new Date();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};

    if (organisationId) {
      filter.organisationId = organisationId;
    }

    if (timeRange === "today") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      filter.createdAt = { $gte: start };
    } else if (timeRange === "week") {
      const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filter.createdAt = { $gte: start };
    } else if (timeRange === "month" || timeRange === "30d") {
      const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filter.createdAt = { $gte: start };
    } else if (timeRange.includes("..")) {
      const [startStr, endStr] = timeRange.split("..");
      const [sy, sm, sd] = (startStr || "").split("-").map(Number);
      const [ey, em, ed] = (endStr || "").split("-").map(Number);
      if (!isNaN(sy) && !isNaN(sm) && !isNaN(sd) && !isNaN(ey) && !isNaN(em) && !isNaN(ed)) {
        const start = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        const end = new Date(ey, em - 1, ed, 23, 59, 59, 999);
        filter.createdAt = { $gte: start, $lte: end };
      }
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(timeRange)) {
      const [y, m, d] = timeRange.split("-").map(Number);
      const start = new Date(y, m - 1, d, 0, 0, 0, 0);
      const end = new Date(y, m - 1, d, 23, 59, 59, 999);
      filter.createdAt = { $gte: start, $lte: end };
    }

    const docs = await LeadModel.find(filter).lean();
    const convertedQuery: Record<string, unknown> = { status: "converted" };
    if (organisationId) convertedQuery.organisationId = organisationId;
    const allConvertedDocs =
      timeRange === "all"
        ? docs
        : await LeadModel.find(convertedQuery).lean();

    const challengeQuery: Record<string, unknown> = organisationId ? { organisationId } : {};
    let challengeDocs = await ChallengeModel.find(challengeQuery).sort({ createdAt: -1 }).lean();
    if (challengeDocs.length === 0 && !organisationId) {
      const created = await ChallengeModel.create({
        title: CHALLENGE_CONFIG.title,
        target: CHALLENGE_CONFIG.target,
        startDate: new Date(CHALLENGE_CONFIG.startDateISO),
        endDate: new Date(CHALLENGE_CONFIG.endDateISO),
        isActive: true,
      });
      challengeDocs = [created.toObject()];
    }

    const mappedChallenges = challengeDocs.map((c) =>
      calculateChallengeProgress(allConvertedDocs, {
        id: c._id.toString(),
        title: c.title,
        target: c.target,
        startDate: c.startDate,
        endDate: c.endDate,
        isActive: c.isActive,
      })
    );
    const activeChallenge =
      mappedChallenges.find((c) => c.isActive) ||
      mappedChallenges[0] ||
      calculateChallengeProgress([]);

    let totalPipelineValue = 0;
    let totalReceived = 0;
    let totalPending = 0;
    let overdueAmount = 0;
    let overdueCount = 0;
    let totalConverted = 0;
    let totalLowBudget = 0;
    let totalTrustIssue = 0;
    let totalNotInterested = 0;
    let activeDiscussions = 0;

    const overdueLeadsList: SalesAnalyticsData["overdueLeads"] = [];
    const trustObjectionsMap = new Map<string, number>();
    const notInterestedMap = new Map<string, number>();

    let totalBudgetSum = 0;
    let totalServiceChargeSum = 0;
    let lowBudgetLeadCount = 0;

    const serviceStats = new Map<string, { leads: number; converted: number; revenue: number }>();

    const sourceStats: Record<LeadSource, { leads: number; converted: number; revenue: number }> = {
      whatsapp: { leads: 0, converted: 0, revenue: 0 },
      instagram: { leads: 0, converted: 0, revenue: 0 },
      website: { leads: 0, converted: 0, revenue: 0 },
      other: { leads: 0, converted: 0, revenue: 0 },
    };

    const teamMap = new Map<string, {
      name: string;
      initials: string;
      email: string;
      avatar?: string;
      assignedCount: number;
      convertedCount: number;
      revenue: number;
      received: number;
      pending: number;
    }>();

    if (organisationId) {
      const orgMembers = await OrganizationMemberModel.find({
        organisationId,
        status: "Active",
      })
        .select("name email avatar")
        .lean();

      for (const m of orgMembers) {
        const key = (m.email || m.name).toLowerCase();
        teamMap.set(key, {
          name: m.name,
          initials: m.name
            .split(" ")
            .map((p) => p[0])
            .join("")
            .toUpperCase()
            .slice(0, 2) || "M",
          email: m.email || "",
          avatar: m.avatar || "",
          assignedCount: 0,
          convertedCount: 0,
          revenue: 0,
          received: 0,
          pending: 0,
        });
      }
    }

    // 14 days timeline map
    const timelineMap = new Map<string, { newLeads: number; convertedLeads: number; revenueCollected: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      timelineMap.set(key, { newLeads: 0, convertedLeads: 0, revenueCollected: 0 });
    }

    for (const doc of docs) {
      const deal = doc.dealAmount || 0;
      const rec = doc.receivedAmount || 0;
      const pend = doc.pendingAmount || 0;

      totalPipelineValue += deal;
      totalReceived += rec;
      totalPending += pend;

      const isConverted = doc.status === "converted";
      if (isConverted) totalConverted++;
      if (doc.status === "in_discussion") activeDiscussions++;
      if (doc.status === "not_interested") totalNotInterested++;

      // Check overdue payments
      if (doc.paymentDueDate && pend > 0 && doc.status !== "not_interested") {
        const dueDate = new Date(doc.paymentDueDate);
        if (dueDate <= now) {
          overdueAmount += pend;
          overdueCount++;
          const diffDays = Math.max(0, Math.floor((now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)));
          overdueLeadsList.push({
            id: doc._id.toString(),
            restaurantName: doc.restaurantName || doc.name,
            name: doc.name,
            phone: doc.phone,
            dealAmount: deal,
            receivedAmount: rec,
            pendingAmount: pend,
            paymentDueDate: dueDate.toISOString(),
            daysOverdue: diffDays,
          });
        }
      }

      // Services breakdown
      if (Array.isArray(doc.services)) {
        for (const s of doc.services as ServiceType[]) {
          if (!s) continue;
          const curr = serviceStats.get(s) ?? { leads: 0, converted: 0, revenue: 0 };
          curr.leads++;
          if (isConverted) {
            curr.converted++;
            curr.revenue += deal;
          }
          serviceStats.set(s, curr);
        }
      }

      // Sources breakdown
      const src = (doc.source as LeadSource) || "whatsapp";
      const bucket = sourceStats[src] ?? sourceStats.other;
      bucket.leads++;
      if (isConverted) {
        bucket.converted++;
        bucket.revenue += deal;
      }

      // Low budget tracking
      if (doc.customerBudget && doc.customerBudget > 0) {
        totalBudgetSum += doc.customerBudget || 0;
        totalServiceChargeSum += doc.serviceCharge || 0;
        lowBudgetLeadCount++;
      }

      // Trust objections tracking
      if (doc.trustIssueReason) {
        const reason = doc.trustIssueReason || "Refused advance payment";
        trustObjectionsMap.set(reason, (trustObjectionsMap.get(reason) || 0) + 1);
      }

      // Not interested tracking
      if (doc.status === "not_interested" || doc.notInterestedReason) {
        const reason = doc.notInterestedReason || "Dropped - General";
        notInterestedMap.set(reason, (notInterestedMap.get(reason) || 0) + 1);
      }

      // Timeline tracking
      if (doc.createdAt) {
        const d = new Date(doc.createdAt);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        if (timelineMap.has(key)) {
          const item = timelineMap.get(key)!;
          item.newLeads++;
          if (isConverted) item.convertedLeads++;
          item.revenueCollected += rec;
        }
      }

      // Team rep performance
      const rep = doc.assignedTo;
      const isUnassigned = !rep || !rep.name || rep.name === "Unassigned";
      const repKey = isUnassigned
        ? "unassigned"
        : (rep.email || rep.name).toLowerCase();
      if (!teamMap.has(repKey)) {
        const repName = isUnassigned ? "Unassigned" : rep.name;
        teamMap.set(repKey, {
          name: repName,
          initials: isUnassigned
            ? "--"
            : rep.initials ||
              repName
                .split(" ")
                .map((p: string) => p[0])
                .join("")
                .toUpperCase()
                .slice(0, 2),
          email: isUnassigned ? "" : rep.email || "",
          avatar: "",
          assignedCount: 0,
          convertedCount: 0,
          revenue: 0,
          received: 0,
          pending: 0,
        });
      }
      const t = teamMap.get(repKey)!;
      t.assignedCount++;
      if (isConverted) {
        t.convertedCount++;
        t.revenue += deal;
        t.received += rec;
        t.pending += pend;
      }
    }

    const totalLeads = docs.length;
    const conversionRate = totalLeads > 0 ? Number(((totalConverted / totalLeads) * 100).toFixed(1)) : 0;
    const avgDealSize = totalConverted > 0 ? Math.round(totalPipelineValue / totalConverted) : 0;

    // Sort overdue leads by largest pending amount
    overdueLeadsList.sort((a, b) => b.pendingAmount - a.pendingAmount);

    // Funnel calculation
    const engagedCount = docs.filter((d) =>
      ["in_discussion", "converted"].includes(d.status)
    ).length;
    const inDiscussionCount = activeDiscussions + totalConverted;

    const funnel = [
      {
        stage: "intake",
        label: "Total Leads Received",
        count: totalLeads,
        pct: 100,
        color: "bg-sky-500",
      },
      {
        stage: "engaged",
        label: "Engaged & Pitched",
        count: engagedCount,
        pct: totalLeads > 0 ? Number(((engagedCount / totalLeads) * 100).toFixed(1)) : 0,
        color: "bg-amber-500",
      },
      {
        stage: "discussion",
        label: "In Active Discussion",
        count: inDiscussionCount,
        pct: totalLeads > 0 ? Number(((inDiscussionCount / totalLeads) * 100).toFixed(1)) : 0,
        color: "bg-indigo-600",
      },
      {
        stage: "converted",
        label: "Closed Deals (Converted)",
        count: totalConverted,
        pct: totalLeads > 0 ? Number(((totalConverted / totalLeads) * 100).toFixed(1)) : 0,
        color: "bg-emerald-600",
      },
    ];

    // Services breakdown array
    const servicesBreakdown = Array.from(serviceStats.entries()).map(([serviceKey, s]) => {
      const cfg = SERVICES_CONFIG[serviceKey as keyof typeof SERVICES_CONFIG];
      return {
        service: serviceKey as ServiceType,
        label:
          cfg?.label ||
          serviceKey.replace(/[_-]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
        leadsCount: s.leads,
        convertedCount: s.converted,
        revenue: s.revenue,
        sharePct: totalPipelineValue > 0 ? Number(((s.revenue / totalPipelineValue) * 100).toFixed(1)) : 0,
      };
    }).sort((a, b) => b.revenue - a.revenue || b.leadsCount - a.leadsCount);

    // Sources breakdown array
    const sourcesBreakdown = (Object.keys(sourceStats) as LeadSource[]).map((sourceKey) => {
      const s = sourceStats[sourceKey];
      return {
        source: sourceKey,
        label: SOURCE_LABELS[sourceKey] || sourceKey,
        leadsCount: s.leads,
        convertedCount: s.converted,
        revenue: s.revenue,
        conversionRate: s.leads > 0 ? Number(((s.converted / s.leads) * 100).toFixed(1)) : 0,
      };
    }).sort((a, b) => b.revenue - a.revenue || b.leadsCount - a.leadsCount);

    // Objections
    const trustIssues = Array.from(trustObjectionsMap.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    const notInterested = Array.from(notInterestedMap.entries())
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    const lowBudgetStats = {
      count: lowBudgetLeadCount,
      avgBudget: lowBudgetLeadCount > 0 ? Math.round(totalBudgetSum / lowBudgetLeadCount) : 0,
      avgServiceCharge: lowBudgetLeadCount > 0 ? Math.round(totalServiceChargeSum / lowBudgetLeadCount) : 0,
      totalGap: Math.max(0, totalServiceChargeSum - totalBudgetSum),
    };

    // Timeline array
    const recentTimeline = Array.from(timelineMap.entries()).map(([dateStr, item]) => {
      const [year, month, day] = dateStr.split("-").map(Number);
      const d = new Date(year, month - 1, day);
      return {
        date: dateStr,
        label: d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
        newLeads: item.newLeads,
        convertedLeads: item.convertedLeads,
        revenueCollected: item.revenueCollected,
      };
    });

    // Team array
    const teamPerformance = Array.from(teamMap.values()).map((t) => ({
      ...t,
      conversionRate: t.assignedCount > 0 ? Number(((t.convertedCount / t.assignedCount) * 100).toFixed(1)) : 0,
    })).sort((a, b) => b.revenue - a.revenue);

    return {
      summary: {
        totalLeads,
        totalConverted,
        conversionRate,
        totalPipelineValue,
        totalReceived,
        totalPending,
        overdueAmount,
        overdueCount,
        avgDealSize,
        totalLowBudget,
        totalTrustIssue,
        totalNotInterested,
        activeDiscussions,
      },
      funnel,
      servicesBreakdown,
      sourcesBreakdown,
      overdueLeads: overdueLeadsList.slice(0, 10),
      objections: {
        trustIssues,
        lowBudgetStats,
        notInterested,
      },
      recentTimeline,
      teamPerformance,
      challenge: activeChallenge,
      challenges: mappedChallenges,
    };
  }

  /**
   * Compute personal sales dashboard analytics for a single sales executive
   */
  static async getMySalesAnalytics(params: {
    userEmail: string;
    userName?: string;
    memberId?: string;
    timeRange?: string;
    organisationId?: string;
  }): Promise<MySalesAnalyticsData> {
    await connectDB();

    const {
      userEmail,
      userName,
      memberId,
      timeRange = "all",
      organisationId,
    } = params;

    const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    // Match leads assigned to this executive OR converted by this executive in history
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const identityOr: any[] = [];
    if (memberId) {
      identityOr.push({ "assignedTo.id": memberId });
    }
    if (userEmail) {
      identityOr.push({
        "assignedTo.email": { $regex: `^${escapeRegex(userEmail.trim())}$`, $options: "i" },
      });
      identityOr.push({
        history: {
          $elemMatch: {
            action: { $in: ["converted", "re_converted"] },
            changedBy: { $regex: escapeRegex(userEmail.trim()), $options: "i" },
          },
        },
      });
    }
    if (userName && userName.trim().length > 1) {
      identityOr.push({
        history: {
          $elemMatch: {
            action: { $in: ["converted", "re_converted"] },
            changedBy: { $regex: `^${escapeRegex(userName.trim())}$`, $options: "i" },
          },
        },
      });
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const baseFilter: any = {};
    if (organisationId) {
      baseFilter.organisationId = organisationId;
    }
    if (identityOr.length > 0) {
      baseFilter.$or = identityOr;
    }

    const safeIso = (val: unknown): string | undefined => {
      if (!val) return undefined;
      const dt = new Date(val as string | number | Date);
      return isNaN(dt.getTime()) ? undefined : dt.toISOString();
    };

    const getEffectiveConvertedAt = (doc: {
      convertedAt?: unknown;
      history?: Array<{ action?: string; timestamp?: unknown }>;
      updatedAt?: unknown;
      createdAt?: unknown;
    }): string => {
      const historyArr = Array.isArray(doc.history) ? doc.history : [];
      const convHistory = [...historyArr]
        .reverse()
        .find((h) => h.action === "converted" || h.action === "re_converted");
      return (
        safeIso(doc.convertedAt) ||
        safeIso(convHistory?.timestamp) ||
        safeIso(doc.updatedAt) ||
        safeIso(doc.createdAt) ||
        new Date().toISOString()
      );
    };

    const toDateKey = (val: unknown): string | null => {
      if (!val) return null;
      const dt = new Date(val as string | number | Date);
      if (isNaN(dt.getTime())) return null;
      return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(dt.getDate()).padStart(2, "0")}`;
    };

    // Determine optional timeRange window [rangeStart, rangeEnd]
    let rangeStart: Date | null = null;
    let rangeEnd: Date | null = null;
    const now = new Date();
    if (timeRange === "today") {
      rangeStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      rangeEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
    } else if (timeRange === "week") {
      rangeStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeRange === "month" || timeRange === "30d") {
      rangeStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (timeRange.includes("..")) {
      const [startStr, endStr] = timeRange.split("..");
      const [sy, sm, sd] = (startStr || "").split("-").map(Number);
      const [ey, em, ed] = (endStr || "").split("-").map(Number);
      if (!isNaN(sy) && !isNaN(sm) && !isNaN(sd) && !isNaN(ey) && !isNaN(em) && !isNaN(ed)) {
        rangeStart = new Date(sy, sm - 1, sd, 0, 0, 0, 0);
        rangeEnd = new Date(ey, em - 1, ed, 23, 59, 59, 999);
      }
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(timeRange)) {
      const [y, m, d] = timeRange.split("-").map(Number);
      rangeStart = new Date(y, m - 1, d, 0, 0, 0, 0);
      rangeEnd = new Date(y, m - 1, d, 23, 59, 59, 999);
    }

    const allDocs = await LeadModel.find(baseFilter).sort({ updatedAt: -1, createdAt: -1 }).lean();

    const availableDatesSet = new Set<string>();
    const docs = allDocs.filter((doc) => {
      const isConverted = doc.status === "converted";
      const refDateStr = isConverted
        ? getEffectiveConvertedAt(doc)
        : safeIso(doc.createdAt) || safeIso(doc.updatedAt);
      const key = toDateKey(refDateStr);
      if (key) availableDatesSet.add(key);

      if (!rangeStart && !rangeEnd) return true;
      if (!refDateStr) return false;
      const refMs = new Date(refDateStr).getTime();
      if (isNaN(refMs)) return false;
      if (rangeStart && refMs < rangeStart.getTime()) return false;
      if (rangeEnd && refMs > rangeEnd.getTime()) return false;
      return true;
    });

    let convertedCount = 0;
    let inDiscussionCount = 0;
    let notConnectedCount = 0;
    let notInterestedCount = 0;
    let totalSales = 0;
    let totalReceived = 0;
    let totalPending = 0;

    const serviceStats = new Map<string, { leads: number; converted: number; revenue: number }>();

    const convertedCustomers: MySalesCustomerItem[] = [];

    for (const doc of docs) {
      const isConverted = doc.status === "converted";
      const deal = Number(doc.dealAmount) || 0;
      const rec = Number(doc.receivedAmount) || 0;
      const pend = Math.max(0, deal - rec);

      if (doc.status === "in_discussion") inDiscussionCount++;
      else if (doc.status === "not_connected") notConnectedCount++;
      else if (doc.status === "not_interested") notInterestedCount++;

      const svcs = (Array.isArray(doc.services) ? doc.services : []) as ServiceType[];
      for (const s of svcs) {
        if (!s) continue;
        const curr = serviceStats.get(s) ?? { leads: 0, converted: 0, revenue: 0 };
        curr.leads++;
        if (isConverted) {
          curr.converted++;
          curr.revenue += deal;
        }
        serviceStats.set(s, curr);
      }

      if (isConverted) {
        convertedCount++;
        totalSales += deal;
        totalReceived += rec;
        totalPending += pend;

        const historyArr = Array.isArray(doc.history) ? doc.history : [];
        const convHistory = [...historyArr]
          .reverse()
          .find((h) => h.action === "converted" || h.action === "re_converted");
        const convertedAt =
          safeIso(doc.convertedAt) ||
          safeIso(convHistory?.timestamp) ||
          safeIso(doc.updatedAt) ||
          safeIso(doc.createdAt) ||
          new Date().toISOString();

        const storedCompleted = Array.isArray(doc.completedServices)
          ? (doc.completedServices as ServiceType[]).filter((s) => svcs.includes(s))
          : [];
        const completedServices =
          storedCompleted.length > 0
            ? Array.from(new Set(storedCompleted))
            : doc.workDone
            ? [...svcs]
            : [];

        const mappedHistory = [...historyArr]
          .map((h, idx) => {
            const rawId = (h as unknown as { _id?: unknown })._id ?? h.id;
            return {
              id: rawId ? String(rawId) : `${doc._id.toString()}-h-${idx}`,
              action: h.action,
              fromStatus: h.fromStatus,
              toStatus: h.toStatus,
              dealAmount: h.dealAmount,
              receivedAmount: h.receivedAmount,
              pendingAmount: h.pendingAmount,
              paymentDueDate: safeIso(h.paymentDueDate),
              paymentStatus: h.paymentStatus,
              services: Array.isArray(h.services) ? (h.services as ServiceType[]) : undefined,
              notes: h.notes,
              reason: h.reason,
              changedBy: h.changedBy || "Staff",
              changedById: h.changedById,
              changedByEmail: h.changedByEmail,
              timestamp: safeIso(h.timestamp) || safeIso(doc.createdAt) || new Date().toISOString(),
            };
          })
          .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

        const rawSales = Array.isArray(doc.sales) ? doc.sales : [];
        const effectiveLifecycle =
          doc.workDone && (!doc.customerStatus || doc.customerStatus === "active")
            ? "completed"
            : (doc.customerStatus as MySalesCustomerItem["customerStatus"]) || "active";

        const mappedSales =
          rawSales.length > 0
            ? rawSales.map((s, idx) => ({
                id: s.id || `${doc._id.toString()}-sale-${idx + 1}`,
                title: s.title || `Sale ${idx + 1}`,
                services: (Array.isArray(s.services) ? s.services : []) as ServiceType[],
                completedServices: (Array.isArray(s.completedServices)
                  ? s.completedServices
                  : []) as ServiceType[],
                serviceItems:
                  Array.isArray(s.serviceItems) && s.serviceItems.length > 0
                    ? s.serviceItems.map((it) => ({
                        service: it.service as ServiceType,
                        qty: Math.max(1, Number(it.qty) || 1),
                        completedQty: Math.min(
                          Math.max(1, Number(it.qty) || 1),
                          Math.max(0, Number(it.completedQty) || 0)
                        ),
                      }))
                    : (Array.isArray(s.services) ? s.services : []).map((svc) => ({
                        service: svc as ServiceType,
                        qty: 1,
                        completedQty:
                          (Array.isArray(s.completedServices) && s.completedServices.includes(svc)) ||
                          Boolean(s.workDone)
                            ? 1
                            : 0,
                      })),
                dealAmount: Number(s.dealAmount) || 0,
                receivedAmount: Number(s.receivedAmount) || 0,
                pendingAmount: Math.max(
                  0,
                  (Number(s.dealAmount) || 0) - (Number(s.receivedAmount) || 0)
                ),
                paymentStatus: (s.paymentStatus as PaymentStatus) || "unpaid",
                customerStatus:
                  (s.customerStatus as MySalesCustomerItem["customerStatus"]) || "active",
                customerStatusNote: s.customerStatusNote || "",
                convertedAt: safeIso(s.convertedAt) || convertedAt,
                paymentDueDate: safeIso(s.paymentDueDate),
                workDone: Boolean(s.workDone),
                payments: Array.isArray(s.payments)
                  ? s.payments.map((p, pIdx) => ({
                      id: p.id || `${doc._id.toString()}-pay-${idx + 1}-${pIdx + 1}`,
                      amount: Number(p.amount) || 0,
                      paidAt: safeIso(p.paidAt) || convertedAt,
                      note: p.note || "",
                    }))
                  : [],
              }))
            : [
                {
                  id: `${doc._id.toString()}-sale-1`,
                  title: "Sale 1",
                  services: svcs,
                  completedServices,
                  dealAmount: deal,
                  receivedAmount: rec,
                  pendingAmount: pend,
                  paymentStatus:
                    (doc.paymentStatus as MySalesCustomerItem["paymentStatus"]) || "unpaid",
                  customerStatus: effectiveLifecycle,
                  customerStatusNote: doc.customerStatusNote || "",
                  convertedAt,
                  paymentDueDate: safeIso(doc.paymentDueDate),
                  workDone: Boolean(doc.workDone),
                },
              ];

        convertedCustomers.push({
          id: doc._id.toString(),
          restaurantName: doc.restaurantName || "Unnamed Restaurant",
          name: doc.name || "Unknown",
          phone: doc.phone || "",
          city: doc.city || "",
          services: svcs,
          completedServices,
          dealAmount: deal,
          receivedAmount: rec,
          pendingAmount: pend,
          paymentStatus: (doc.paymentStatus as MySalesCustomerItem["paymentStatus"]) || "unpaid",
          paymentDueDate: safeIso(doc.paymentDueDate),
          workDone: Boolean(doc.workDone),
          customerStatus: effectiveLifecycle,
          customerStatusNote: doc.customerStatusNote || "",
          sales: mappedSales,
          history: mappedHistory,
          createdAt: safeIso(doc.createdAt) || new Date().toISOString(),
          convertedAt,
        });
      }
    }

    const totalLeads = docs.length;
    const conversionRate =
      totalLeads > 0 ? Number(((convertedCount / totalLeads) * 100).toFixed(1)) : 0;
    const avgDealSize = convertedCount > 0 ? Math.round(totalSales / convertedCount) : 0;

    const serviceBreakdown = Array.from(serviceStats.entries())
      .map(([service, stats]) => ({
        service: service as ServiceType,
        label:
          SERVICES_CONFIG[service as keyof typeof SERVICES_CONFIG]?.label ||
          service.replace(/[_-]+/g, " ").replace(/\b\w/g, (ch) => ch.toUpperCase()),
        ...stats,
      }))
      .filter((s) => s.leads > 0)
      .sort((a, b) => b.revenue - a.revenue || b.converted - a.converted);

    return {
      executive: {
        name: userName || userEmail,
        email: userEmail,
      },
      summary: {
        totalLeads,
        convertedCount,
        conversionRate,
        inDiscussionCount,
        notConnectedCount,
        notInterestedCount,
        totalSales,
        totalReceived,
        totalPending,
        avgDealSize,
      },
      serviceBreakdown,
      convertedCustomers,
      availableDates: Array.from(availableDatesSet).sort(),
    };
  }
}