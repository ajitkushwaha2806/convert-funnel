import { connectDB } from "@/lib/db";
import { LeadModel } from "@/models/Lead.model";
import { ChallengeModel } from "@/models/Challenge.model";
import {
  CreateLeadInput,
  Lead,
  LeadHistoryItem,
  LeadQueryParams,
  LeadSource,
  LeadStatus,
  LeadSummaryMeta,
  PaginationMeta,
  SalesAnalyticsData,
  ServiceType,
  UpdateLeadInput,
} from "@/types/lead";
import { calculatePaymentStatus, calculatePendingAmount } from "@/helpers/lead.helper";
import { SERVICES_CONFIG, SOURCE_LABELS } from "@/constants/lead.constants";
import { calculateChallengeProgress, CHALLENGE_CONFIG } from "@/helpers/challenge.helper";

export class LeadService {
  /**
   * Helper to map a Mongoose document to clean client-ready Lead object
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private static mapDocument(doc: any): Lead {
    return {
      id: doc._id.toString(),
      name: doc.name,
      restaurantName: doc.restaurantName,
      company: doc.company || doc.restaurantName,
      email: doc.email || "",
      phone: doc.phone,
      city: doc.city,
      services: doc.services || [],
      status: doc.status as LeadStatus,
      source: doc.source,
      dealAmount: doc.dealAmount || 0,
      receivedAmount: doc.receivedAmount || 0,
      pendingAmount: doc.pendingAmount || 0,
      paymentDueDate: doc.paymentDueDate ? doc.paymentDueDate.toISOString() : undefined,
      paymentStatus: doc.paymentStatus,
      workDone: !!doc.workDone,
      workDoneAt: doc.workDoneAt ? doc.workDoneAt.toISOString() : undefined,
      notInterestedReason: doc.notInterestedReason,
      notInterestedNotes: doc.notInterestedNotes,
      customerBudget: doc.customerBudget || 0,
      serviceCharge: doc.serviceCharge || 0,
      trustIssueReason: doc.trustIssueReason,
      trustIssueNotes: doc.trustIssueNotes,
      notes: doc.notes || "",
      score: doc.score || 50,
      assignedTo: doc.assignedTo || { name: "Staff", email: "staff@leadio.in", initials: "ST" },
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      history: (doc.history || []).map((h: any) => ({
        id: h._id ? h._id.toString() : "",
        action: h.action,
        fromStatus: h.fromStatus,
        toStatus: h.toStatus,
        dealAmount: h.dealAmount,
        receivedAmount: h.receivedAmount,
        pendingAmount: h.pendingAmount,
        paymentDueDate: h.paymentDueDate ? h.paymentDueDate.toISOString() : undefined,
        paymentStatus: h.paymentStatus,
        services: h.services,
        customerBudget: h.customerBudget,
        serviceCharge: h.serviceCharge,
        trustIssueReason: h.trustIssueReason,
        trustIssueNotes: h.trustIssueNotes,
        notes: h.notes,
        reason: h.reason,
        changedBy: h.changedBy,
        timestamp: h.timestamp ? h.timestamp.toISOString() : new Date().toISOString(),
      })),
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : new Date().toISOString(),
      updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : new Date().toISOString(),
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
      page = 1,
      pageSize = 10,
      search = "",
      sortBy = "createdAt",
      sortOrder = "desc",
      status = "all",
      service = "all",
      source = "all",
      selectedDate = "today",
    } = params;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const conditions: any[] = [];

    // 1. Text Search (across restaurantName, name, phone, city, email)
    if (search && search.trim()) {
      const q = search.trim();
      conditions.push({
        $or: [
          { restaurantName: { $regex: q, $options: "i" } },
          { name: { $regex: q, $options: "i" } },
          { phone: { $regex: q, $options: "i" } },
          { city: { $regex: q, $options: "i" } },
          { email: { $regex: q, $options: "i" } },
        ],
      });
    }

    // 2. Filter by status
    if (status && status !== "all") {
      conditions.push({ status });
    }

    // 3. Filter by food-tech service
    if (service && service !== "all") {
      conditions.push({ services: service });
    }

    // 4. Filter by source
    if (source && source !== "all") {
      conditions.push({ source });
    }

    // 5. Filter by Date (all, today, or YYYY-MM-DD)
    // When searching globally under the default "today" filter, search across all dates
    const isSearching = Boolean(search && search.trim());
    if (selectedDate && selectedDate !== "all" && !(isSearching && selectedDate === "today")) {
      if (selectedDate === "today") {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        conditions.push({
          $or: [
            {
              paymentDueDate: { $lte: endOfToday },
              pendingAmount: { $gt: 0 },
              status: { $ne: "not_interested" },
            },
            {
              createdAt: { $gte: startOfToday, $lte: endOfToday },
            },
            {
              updatedAt: { $gte: startOfToday, $lte: endOfToday },
            },
            {
              status: "new",
            },
          ],
        });
      } else {
        const [year, month, day] = selectedDate.split("-").map(Number);
        if (!isNaN(year) && !isNaN(month) && !isNaN(day)) {
          const start = new Date(year, month - 1, day, 0, 0, 0, 0);
          const end = new Date(year, month - 1, day, 23, 59, 59, 999);

          conditions.push({
            $or: [
              { createdAt: { $gte: start, $lte: end } },
              { paymentDueDate: { $gte: start, $lte: end } },
            ],
          });
        }
      }
    }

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

    // 8. Compute KPI summary for all leads in DB
    const allDocs = await LeadModel.find(
      {},
      "status dealAmount receivedAmount pendingAmount createdAt paymentDueDate"
    ).lean();

    let totalPipelineValue = 0;
    let totalReceived = 0;
    let totalPending = 0;
    const statusCounts: Record<LeadStatus, number> = {
      new: 0,
      contacted: 0,
      not_connected: 0,
      in_discussion: 0,
      converted: 0,
      not_interested: 0,
      lapsed: 0,
      low_budget: 0,
      trust_issue: 0,
    };
    const dateSet = new Set<string>();

    const toDateStr = (date: Date): string => {
      const d = new Date(date);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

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
  static async createLead(input: CreateLeadInput): Promise<Lead> {
    await connectDB();

    const dealAmount = input.dealAmount || 0;
    const receivedAmount = input.receivedAmount || 0;
    const pendingAmount = calculatePendingAmount(dealAmount, receivedAmount);
    const paymentStatus = calculatePaymentStatus(dealAmount, receivedAmount);
    const initialStatus = input.status || "new";

    const assigned =
      input.assignedTo || {
        id: "sales-1",
        name: "Staff",
        email: "staff@leadio.in",
        initials: "ST",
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
      changedBy: assigned.name,
      timestamp: new Date().toISOString(),
    };

    if (input.paymentDueDate) {
      initialHistoryItem.paymentDueDate = input.paymentDueDate;
    }

    const doc = await LeadModel.create({
      name: input.name.trim(),
      restaurantName: input.restaurantName.trim(),
      company: input.restaurantName.trim(),
      email: input.email ? input.email.trim().toLowerCase() : "",
      phone: input.phone.trim(),
      city: input.city.trim(),
      services: input.services || [],
      status: initialStatus,
      source: input.source || "website",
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
      score: 60,
      history: [initialHistoryItem],
    });

    return this.mapDocument(doc);
  }

  /**
   * Update lead and automatically append transition / transaction to history
   * Tracks: new -> in_discussion -> converted -> converted again -> etc.
   */
  static async updateLead(id: string, updates: UpdateLeadInput): Promise<Lead | null> {
    await connectDB();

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

    if (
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
    } else if (targetStatus === "converted") {
      if (previousStatus === "converted") {
        action = "re_converted";
      } else {
        action = "converted";
      }
    } else if (targetStatus === "not_interested") {
      action = "not_interested";
    } else if (targetStatus === "lapsed") {
      action = "lapsed";
    } else if (targetStatus === "low_budget") {
      action = "low_budget";
    } else if (targetStatus === "trust_issue") {
      action = "trust_issue";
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
          : `Status changed from ${previousStatus} to ${targetStatus}`),
      reason: updates.notInterestedReason || lead.notInterestedReason,
      changedBy: "Staff",
      timestamp: new Date(),
    };

    // Apply updates
    if (updates.status) lead.status = updates.status;
    if (updates.name) lead.name = updates.name.trim();
    if (updates.restaurantName) {
      lead.restaurantName = updates.restaurantName.trim();
      lead.company = updates.restaurantName.trim();
    }
    if (updates.email !== undefined) lead.email = updates.email.trim().toLowerCase();
    if (updates.phone) lead.phone = updates.phone.trim();
    if (updates.city) lead.city = updates.city.trim();
    if (updates.services) lead.services = updates.services;
    if (updates.dealAmount !== undefined) lead.dealAmount = dealAmount;
    if (updates.receivedAmount !== undefined) lead.receivedAmount = receivedAmount;
    lead.pendingAmount = pendingAmount;
    lead.paymentStatus = paymentStatus;
    if (updates.workDone !== undefined) {
      lead.workDone = updates.workDone;
      lead.workDoneAt = updates.workDone ? new Date() : undefined;
    }

    if (updates.customerBudget !== undefined) lead.customerBudget = updates.customerBudget;
    if (updates.serviceCharge !== undefined) lead.serviceCharge = updates.serviceCharge;
    if (updates.trustIssueReason !== undefined) lead.trustIssueReason = updates.trustIssueReason;
    if (updates.trustIssueNotes !== undefined) lead.trustIssueNotes = updates.trustIssueNotes;
    if (updates.notes !== undefined) lead.notes = updates.notes;

    if (updates.paymentDueDate !== undefined) {
      lead.paymentDueDate = updates.paymentDueDate
        ? new Date(updates.paymentDueDate)
        : undefined;
    }

    if (updates.notInterestedReason !== undefined) {
      lead.notInterestedReason = updates.notInterestedReason;
    }
    if (updates.notInterestedNotes !== undefined) {
      lead.notInterestedNotes = updates.notInterestedNotes;
    }
    if (updates.assignedTo) lead.assignedTo = updates.assignedTo;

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
  static async getSalesAnalytics(timeRange: string = "all"): Promise<SalesAnalyticsData> {
    await connectDB();

    const now = new Date();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const filter: any = {};

    if (timeRange === "today") {
      const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      filter.createdAt = { $gte: start };
    } else if (timeRange === "week") {
      const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filter.createdAt = { $gte: start };
    } else if (timeRange === "month" || timeRange === "30d") {
      const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      filter.createdAt = { $gte: start };
    }

    const docs = await LeadModel.find(filter).lean();
    const allConvertedDocs =
      timeRange === "all"
        ? docs
        : await LeadModel.find({ status: "converted" }).lean();

    let challengeDocs = await ChallengeModel.find().sort({ createdAt: -1 }).lean();
    if (challengeDocs.length === 0) {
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
      mappedChallenges.find((c) => c.isActive) || mappedChallenges[0];

    let totalPipelineValue = 0;
    let totalReceived = 0;
    let totalPending = 0;
    let overdueAmount = 0;
    let overdueCount = 0;
    let totalConverted = 0;
    let totalLapsed = 0;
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

    const serviceStats: Record<ServiceType, { leads: number; converted: number; revenue: number }> = {
      fssai_license: { leads: 0, converted: 0, revenue: 0 },
      swiggy_onboarding: { leads: 0, converted: 0, revenue: 0 },
      zomato_onboarding: { leads: 0, converted: 0, revenue: 0 },
      swiggy_menu_setup: { leads: 0, converted: 0, revenue: 0 },
      zomato_menu_setup: { leads: 0, converted: 0, revenue: 0 },
      account_handling_growth: { leads: 0, converted: 0, revenue: 0 },
    };

    const sourceStats: Record<LeadSource, { leads: number; converted: number; revenue: number }> = {
      whatsapp: { leads: 0, converted: 0, revenue: 0 },
      cold_call: { leads: 0, converted: 0, revenue: 0 },
      instagram: { leads: 0, converted: 0, revenue: 0 },
      website: { leads: 0, converted: 0, revenue: 0 },
      referral: { leads: 0, converted: 0, revenue: 0 },
      field_visit: { leads: 0, converted: 0, revenue: 0 },
    };

    const teamMap = new Map<string, {
      name: string;
      initials: string;
      email: string;
      assignedCount: number;
      convertedCount: number;
      revenue: number;
    }>();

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
      if (doc.status === "lapsed") totalLapsed++;
      if (doc.status === "low_budget") totalLowBudget++;
      if (doc.status === "trust_issue") totalTrustIssue++;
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
          if (serviceStats[s]) {
            serviceStats[s].leads++;
            if (isConverted) {
              serviceStats[s].converted++;
              serviceStats[s].revenue += deal;
            }
          }
        }
      }

      // Sources breakdown
      const src = (doc.source as LeadSource) || "website";
      if (sourceStats[src]) {
        sourceStats[src].leads++;
        if (isConverted) {
          sourceStats[src].converted++;
          sourceStats[src].revenue += deal;
        }
      }

      // Low budget tracking
      if (doc.status === "low_budget" || (doc.customerBudget && doc.customerBudget > 0)) {
        totalBudgetSum += doc.customerBudget || 0;
        totalServiceChargeSum += doc.serviceCharge || 0;
        lowBudgetLeadCount++;
      }

      // Trust objections tracking
      if (doc.status === "trust_issue" || doc.trustIssueReason) {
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
      const rep = doc.assignedTo || { name: "Aman Verma", initials: "AV", email: "aman@leadio.in" };
      const repKey = rep.name || "Aman Verma";
      if (!teamMap.has(repKey)) {
        teamMap.set(repKey, {
          name: repKey,
          initials: rep.initials || repKey.slice(0, 2).toUpperCase(),
          email: rep.email || "staff@leadio.in",
          assignedCount: 0,
          convertedCount: 0,
          revenue: 0,
        });
      }
      const t = teamMap.get(repKey)!;
      t.assignedCount++;
      if (isConverted) {
        t.convertedCount++;
        t.revenue += deal;
      }
    }

    const totalLeads = docs.length;
    const conversionRate = totalLeads > 0 ? Number(((totalConverted / totalLeads) * 100).toFixed(1)) : 0;
    const avgDealSize = totalConverted > 0 ? Math.round(totalPipelineValue / totalConverted) : 0;

    // Sort overdue leads by largest pending amount
    overdueLeadsList.sort((a, b) => b.pendingAmount - a.pendingAmount);

    // Funnel calculation
    const contactedCount = docs.filter((d) =>
      ["contacted", "in_discussion", "converted", "lapsed", "low_budget", "trust_issue"].includes(d.status)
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
        stage: "contacted",
        label: "Contacted & Pitched",
        count: contactedCount,
        pct: totalLeads > 0 ? Number(((contactedCount / totalLeads) * 100).toFixed(1)) : 0,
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
    const servicesBreakdown = (Object.keys(serviceStats) as ServiceType[]).map((serviceKey) => {
      const s = serviceStats[serviceKey];
      const cfg = SERVICES_CONFIG[serviceKey];
      return {
        service: serviceKey,
        label: cfg?.label || serviceKey,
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
        totalLapsed,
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
}