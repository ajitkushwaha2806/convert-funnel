import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { requireDistributionAdmin } from "@/lib/lead-distribution-auth";
import { EmployeeDistributionConfigModel } from "@/models/EmployeeDistributionConfig.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";

/**
 * POST /api/lead-distribution/manager-action
 * Admin override actions: force_offline, return_to_godown, recover_stale.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const action = String(body?.action || "").trim();
    const auth = await requireDistributionAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    if (action === "set_availability" || action === "force_offline") {
      const memberId = String(body?.memberId || "").trim();
      const targetStatus =
        action === "force_offline"
          ? "OFFLINE"
          : String(body?.status || "OFFLINE").toUpperCase() === "ONLINE"
          ? "ONLINE"
          : "OFFLINE";

      if (!memberId) {
        return NextResponse.json({ error: "memberId is required" }, { status: 400 });
      }

      const config = await EmployeeDistributionConfigModel.findOneAndUpdate(
        { organisationId, memberId },
        {
          $set: {
            availabilityStatus: targetStatus,
            lastHeartbeatAt: new Date(),
          },
          $setOnInsert: {
            organisationId,
            memberId,
            maxActiveLeads: 1,
            autoDistributionEnabled: true,
          },
        },
        { upsert: true, new: true }
      ).lean();

      const member = await OrganizationMemberModel.findById(memberId)
        .select("name email")
        .lean();

      let claimedCount = 0;
      let returnedCount = 0;

      if (targetStatus === "ONLINE" && config.autoDistributionEnabled !== false) {
        const maxActive = config.maxActiveLeads || 1;
        for (let i = 0; i < maxActive; i++) {
          const res = await LeadDistributionEngine.claimNextLeadForEmployee(
            organisationId,
            memberId
          );
          if (!res.lead) break;
          claimedCount += 1;
        }
      } else if (targetStatus === "OFFLINE") {
        returnedCount = await LeadDistributionEngine.recoverOfflineEmployeeLeads(
          organisationId,
          memberId,
          auth.session?.name || auth.session?.email || "Admin",
          auth.session?.email || "",
          `Manager switched ${member?.name || "employee"} Offline — returned to Lead Godown`
        );
      }

      emitOrgRealtimeEvent(
        organisationId,
        targetStatus === "ONLINE" ? "EMPLOYEE_ONLINE" : "EMPLOYEE_OFFLINE",
        { memberId, claimedCount, returnedCount }
      );

      return NextResponse.json({
        success: true,
        availabilityStatus: targetStatus,
        claimedCount,
        returnedCount,
      });
    }

    if (action === "return_to_godown") {
      const leadId = String(body?.leadId || "").trim();
      const memberId = String(body?.memberId || "").trim();
      if (!leadId) {
        return NextResponse.json({ error: "leadId is required" }, { status: 400 });
      }
      await LeadDistributionEngine.returnLeadToGodown({
        leadId,
        organisationId,
        memberId,
        actorName: auth.session?.name || auth.session?.email || "Admin",
        actorEmail: auth.session?.email || "",
        reason: "Manager manually returned lead to Lead Godown",
        nextStatus: "new",
      });
      return NextResponse.json({ success: true });
    }

    if (action === "recover_stale") {
      const res = await LeadDistributionEngine.recoverStaleOnlineEmployees(
        organisationId,
        5
      );
      return NextResponse.json({ success: true, ...res });
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (err) {
    console.error("POST /api/lead-distribution/manager-action error:", err);
    return NextResponse.json({ error: "Action failed" }, { status: 500 });
  }
}
