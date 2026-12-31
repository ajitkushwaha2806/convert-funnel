import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { LeadModel } from "@/models/Lead.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { RbacService } from "@/services/rbac.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { LeadService } from "@/services/lead.service";
import { getSessionFromCookies } from "@/lib/auth-session";
import { CreateLeadInput } from "@/components/pages/leads/leads.types";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, PATCH, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

function normalizePhoneKey(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length > 10 ? digits.slice(-10) : digits;
}

/**
 * POST /api/leads/batch
 * Bulk import multiple leads from WhatsApp / CSV
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const leadsInput: CreateLeadInput[] = Array.isArray(body)
      ? body
      : Array.isArray(body.leads)
      ? body.leads
      : [];

    if (leadsInput.length === 0) {
      return NextResponse.json(
        { error: "No leads provided in payload" },
        { status: 400, headers: corsHeaders }
      );
    }

    const session = await getSessionFromCookies();
    let actor: { id?: string; name?: string; email?: string } | undefined;
    let memberAutoAssign:
      | { id: string; name: string; email: string; initials: string }
      | undefined;

    if (session) {
      const emailLower = session.email?.toLowerCase();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const orConds: any[] = [];
      if (session.userId) orConds.push({ userId: session.userId });
      if (emailLower) orConds.push({ email: emailLower });

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const query: any = orConds.length > 0 ? { $or: orConds } : {};
      if (body.organisationId) query.organisationId = body.organisationId;

      const member =
        orConds.length > 0
          ? await OrganizationMemberModel.findOne(query)
              .select("_id name email role status")
              .lean()
          : null;

      if (member) {
        actor = {
          id: member._id.toString(),
          name: member.name || session.name || session.email,
          email: member.email || session.email,
        };
        const memberPerms = body.organisationId
          ? await RbacService.getPermissionsForRole(
              body.organisationId,
              member.role
            )
          : [];
        if (!memberPerms.includes(PERMISSIONS.LEADS_ASSIGN)) {
          const mName = member.name || session.name || session.email || "Member";
          memberAutoAssign = {
            id: member._id.toString(),
            name: mName,
            email: member.email || session.email || "",
            initials:
              mName
                .split(" ")
                .filter(Boolean)
                .map((p: string) => p[0])
                .join("")
                .toUpperCase()
                .slice(0, 2) || "M",
          };
        }
      } else {
        actor = {
          id: session.userId,
          name: session.name || session.email,
          email: session.email,
        };
      }
    }

    const skipDuplicates = Boolean(
      !Array.isArray(body) && body?.skipDuplicates
    );
    const existingPhoneKeys = new Set<string>();
    if (skipDuplicates) {
      const orgId = !Array.isArray(body) ? body?.organisationId : undefined;
      const phoneQuery = orgId ? { organisationId: orgId } : {};
      const existingLeads = await LeadModel.find(phoneQuery)
        .select("phone")
        .lean();
      for (const l of existingLeads) {
        if (l.phone) {
          const key = normalizePhoneKey(String(l.phone));
          if (key) existingPhoneKeys.add(key);
        }
      }
    }

    const createdList = [];
    const skippedList = [];
    let duplicateCount = 0;

    for (const item of leadsInput) {
      const phone = (item.phone || "").trim();
      if (!phone) {
        skippedList.push({ item, reason: "Missing phone" });
        continue;
      }

      const phoneKey = normalizePhoneKey(phone);
      if (skipDuplicates && phoneKey && existingPhoneKeys.has(phoneKey)) {
        duplicateCount++;
        skippedList.push({ item, reason: "Duplicate / already exists" });
        continue;
      }

      const name = (item.name || item.restaurantName || phone).trim();
      const restaurantName = (item.restaurantName || item.name || phone).trim();
      const city = (item.city || "Unspecified").trim();
      const assigned = item.assignedTo || body.assignedTo || memberAutoAssign;

      const sourceAccount = (
        (item as CreateLeadInput & { account?: string }).sourceAccount ||
        (item as CreateLeadInput & { account?: string }).account ||
        body.sourceAccount ||
        body.account ||
        ""
      ).trim();

      const payload: CreateLeadInput = {
        organisationId: item.organisationId || body.organisationId,
        name,
        restaurantName,
        phone,
        email: item.email || "",
        city,
        source: item.source || body.source || "whatsapp",
        sourceId: item.sourceId || body.sourceId || undefined,
        sourceCode: item.sourceCode || body.sourceCode || undefined,
        adSource: item.adSource || body.adSource || "",
        sourceAccount,
        status: item.status || "new",
        services: Array.isArray(item.services) ? item.services : [],
        dealAmount: item.dealAmount || 0,
        receivedAmount: item.receivedAmount || 0,
        notes: item.notes && !/^Imported via /i.test(item.notes) ? item.notes : "",
        ...(assigned ? { assignedTo: assigned } : {}),
      };

      try {
        const created = await LeadService.createLead(payload, actor);
        createdList.push(created);
        if (skipDuplicates && phoneKey) {
          existingPhoneKeys.add(phoneKey);
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to create lead";
        skippedList.push({ item, reason: msg });
      }
    }

    return NextResponse.json(
      {
        success: true,
        count: createdList.length,
        duplicateCount,
        created: createdList,
        skipped: skippedList,
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error: unknown) {
    console.error("POST /api/leads/batch error:", error);
    const message = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}

/**
 * PATCH /api/leads/batch
 * Bulk-assign selected leads to a team member (or Unassigned), or blank/reset leads to New
 */
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const ids: string[] = Array.isArray(body.ids) ? body.ids : [];
    const assignNextCount = Number(body.assignNextCount || 0);
    const filters = body.filters || {};
    const action: string | undefined = body.action;
    const assignedTo = body.assignedTo;
    const assignees: Array<{ id?: string; name: string; email?: string; initials?: string }> =
      Array.isArray(body.assignees)
        ? body.assignees.filter((a: unknown) => a && typeof (a as { name?: unknown }).name === "string")
        : [];

    if (ids.length === 0 && !(assignNextCount > 0)) {
      return NextResponse.json(
        { error: "ids array or assignNextCount is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    if (
      action !== "blank" &&
      assignees.length === 0 &&
      (!assignedTo || typeof assignedTo.name !== "string")
    ) {
      return NextResponse.json(
        { error: "assignedTo, assignees, or action='blank' is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    let validObjectIds = ids
      .filter((id) => mongoose.Types.ObjectId.isValid(id))
      .map((id) => new mongoose.Types.ObjectId(id));

    if (validObjectIds.length === 0 && assignNextCount > 0) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const conds: any[] = [
        {
          "assignedTo.email": { $in: [null, ""] },
          "assignedTo.id": { $in: [null, ""] },
        },
      ];

      const orgId = filters.organisationId || body.organisationId;
      if (orgId) conds.push({ organisationId: orgId });
      if (filters.status && filters.status !== "all") {
        conds.push({ status: filters.status });
      }
      if (filters.source && filters.source !== "all") {
        conds.push({ source: filters.source });
      }
      if (filters.service && filters.service !== "all") {
        const svcList = String(filters.service)
          .split(",")
          .map((s: string) => s.trim())
          .filter(Boolean);
        if (svcList.length === 1) conds.push({ services: svcList[0] });
        else if (svcList.length > 1) conds.push({ services: { $in: svcList } });
      }
      if (filters.search && String(filters.search).trim()) {
        const escapedQ = String(filters.search)
          .trim()
          .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        conds.push({
          $or: [
            { restaurantName: { $regex: escapedQ, $options: "i" } },
            { name: { $regex: escapedQ, $options: "i" } },
            { phone: { $regex: escapedQ, $options: "i" } },
            { city: { $regex: escapedQ, $options: "i" } },
          ],
        });
      }
      if (filters.selectedDate && filters.selectedDate !== "all") {
        const now = new Date();
        if (filters.selectedDate === "today") {
          const s = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
          const e = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
          conds.push({ createdAt: { $gte: s, $lte: e } });
        } else if (String(filters.selectedDate).includes("..")) {
          const [sStr, eStr] = String(filters.selectedDate).split("..");
          const [sy, sm, sd] = (sStr || "").split("-").map(Number);
          const [ey, em, ed] = (eStr || "").split("-").map(Number);
          if (sy && sm && sd && ey && em && ed) {
            conds.push({
              createdAt: {
                $gte: new Date(sy, sm - 1, sd, 0, 0, 0, 0),
                $lte: new Date(ey, em - 1, ed, 23, 59, 59, 999),
              },
            });
          }
        } else {
          const [y, m, d] = String(filters.selectedDate).split("-").map(Number);
          if (y && m && d) {
            conds.push({
              createdAt: {
                $gte: new Date(y, m - 1, d, 0, 0, 0, 0),
                $lte: new Date(y, m - 1, d, 23, 59, 59, 999),
              },
            });
          }
        }
      }

      const limit = Math.min(1000, Math.max(1, assignNextCount));
      const matched = await LeadModel.find({ $and: conds })
        .sort({ createdAt: -1 })
        .limit(limit)
        .select("_id")
        .lean();
      validObjectIds = matched.map((m) => m._id as mongoose.Types.ObjectId);
      if (validObjectIds.length === 0) {
        return NextResponse.json(
          { success: true, modifiedCount: 0 },
          { headers: corsHeaders }
        );
      }
    }

    if (validObjectIds.length === 0) {
      return NextResponse.json(
        { error: "No valid lead IDs provided" },
        { status: 400, headers: corsHeaders }
      );
    }

    const session = await getSessionFromCookies();
    let actorName = session?.name || session?.email || "Staff";
    let actorId: string | undefined = session?.userId;
    let actorEmail: string | undefined = session?.email;

    if (session) {
      let targetOrgId: string | undefined = body.organisationId;
      if (!targetOrgId) {
        const sampleLead = await LeadModel.findOne({ _id: { $in: validObjectIds } })
          .select("organisationId")
          .lean();
        targetOrgId = sampleLead?.organisationId;
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const orConds: any[] = [];
      if (session.userId) orConds.push({ userId: session.userId });
      if (session.email) orConds.push({ email: session.email.toLowerCase() });
      if (orConds.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const memberQuery: any = { $or: orConds };
        if (targetOrgId) memberQuery.organisationId = targetOrgId;
        const member = await OrganizationMemberModel.findOne(memberQuery)
          .select("_id name email")
          .lean();
        if (member) {
          actorId = member._id.toString();
          actorName = member.name || actorName;
          actorEmail = member.email || actorEmail;
        }
      }
    }

    if (action === "blank") {
      const existingLeads = await LeadModel.find({ _id: { $in: validObjectIds } })
        .select("_id status")
        .lean();

      if (existingLeads.length === 0) {
        return NextResponse.json(
          { success: true, modifiedCount: 0 },
          { headers: corsHeaders }
        );
      }

      const now = new Date();
      const bulkOps = existingLeads.map((leadDoc) => ({
        updateOne: {
          filter: { _id: leadDoc._id },
          update: {
            $set: {
              status: "new",
              distributionState: "waiting",
              assignedTeamId: "",
              returnedCount: 0,
              lastReturnedById: "",
              notes: "",
              dealAmount: 0,
              collectNowAmount: 0,
              receivedAmount: 0,
              pendingAmount: 0,
              customerBudget: 0,
              serviceCharge: 0,
              paymentStatus: "unpaid",
              paymentLinkId: "",
              paymentLinkUrl: "",
              paymentLinkAmount: 0,
              workDone: false,
              notInterestedReason: "",
              notInterestedNotes: "",
              trustIssueReason: "",
              trustIssueNotes: "",
              assignedTo: {
                id: "",
                name: "Unassigned",
                email: "",
                initials: "--",
              },
            },
            $unset: {
              paymentDueDate: 1,
              assignedAt: 1,
              cooldownUntil: 1,
              lastReturnedAt: 1,
              paymentLinkStatus: 1,
              paymentLinkSentAt: 1,
              paymentLinkSentBy: 1,
              paymentLinkAccountLabel: 1,
              workDoneAt: 1,
            },
            $push: {
              history: {
                action: "status_change",
                fromStatus: leadDoc.status,
                toStatus: "new",
                changedBy: actorName,
                changedById: actorId,
                changedByEmail: actorEmail,
                timestamp: now,
              },
            },
          },
        },
      }));

      const result = await LeadModel.bulkWrite(bulkOps);

      return NextResponse.json(
        { success: true, modifiedCount: result.modifiedCount },
        { headers: corsHeaders }
      );
    }

    // Round-robin distribution when multiple assignees are provided
    if (assignees.length > 0) {
      const now = new Date();
      const bulkOps = validObjectIds.map((objId, idx) => {
        const target = assignees[idx % assignees.length];
        const isTargetUnassign = target.name === "Unassigned";
        const note = isTargetUnassign
          ? "Lead unassigned"
          : `Lead assigned to ${target.name}${
              target.email ? ` (${target.email})` : ""
            }`;

        return {
          updateOne: {
            filter: { _id: objId },
            update: {
              $set: {
                assignedTo: {
                  id: String(target.id || ""),
                  name: String(target.name),
                  email: String(target.email || ""),
                  initials: String(target.initials || "--"),
                },
                ...(isTargetUnassign ? {} : { assignedAt: now }),
              },
              ...(isTargetUnassign ? { $unset: { assignedAt: 1 } } : {}),
              $push: {
                history: {
                  action: "assigned",
                  notes: note,
                  changedBy: actorName,
                  changedById: actorId,
                  changedByEmail: actorEmail,
                  timestamp: now,
                },
              },
            },
          },
        };
      });

      const result = await LeadModel.bulkWrite(bulkOps);
      return NextResponse.json(
        { success: true, modifiedCount: result.modifiedCount },
        { headers: corsHeaders }
      );
    }

    const assignNote =
      assignedTo.name === "Unassigned"
        ? "Lead unassigned"
        : `Lead assigned to ${assignedTo.name}${
            assignedTo.email ? ` (${assignedTo.email})` : ""
          }`;

    const isUnassign = assignedTo.name === "Unassigned";
    const result = await LeadModel.updateMany(
      { _id: { $in: validObjectIds } },
      {
        $set: {
          assignedTo: {
            id: String(assignedTo.id || ""),
            name: String(assignedTo.name),
            email: String(assignedTo.email || ""),
            initials: String(assignedTo.initials || "--"),
          },
          ...(isUnassign ? {} : { assignedAt: new Date() }),
        },
        ...(isUnassign ? { $unset: { assignedAt: 1 } } : {}),
        $push: {
          history: {
            action: "assigned",
            notes: assignNote,
            changedBy: actorName,
            changedById: actorId,
            changedByEmail: actorEmail,
            timestamp: new Date(),
          },
        },
      }
    );

    return NextResponse.json(
      { success: true, modifiedCount: result.modifiedCount },
      { headers: corsHeaders }
    );
  } catch (error: unknown) {
    console.error("PATCH /api/leads/batch error:", error);
    const message = error instanceof Error ? error.message : "Failed to bulk assign leads";
    return NextResponse.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
