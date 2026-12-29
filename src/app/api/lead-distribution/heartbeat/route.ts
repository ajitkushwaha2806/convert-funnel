import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { EmployeeDistributionConfigModel } from "@/models/EmployeeDistributionConfig.model";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";

/**
 * POST /api/lead-distribution/heartbeat
 * Keeps an ONLINE employee's session alive so stale recovery doesn't trigger.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const ctx = await getActiveMemberForSession(organisationId);
    if (ctx.error || !ctx.member) {
      return NextResponse.json({ error: ctx.error }, { status: ctx.status });
    }

    const memberId = ctx.member._id.toString();
    await EmployeeDistributionConfigModel.findOneAndUpdate(
      {
        organisationId,
        memberId,
        availabilityStatus: "ONLINE",
      },
      { $set: { lastHeartbeatAt: new Date() } },
      { new: true }
    ).lean();

    return NextResponse.json({ ok: true, timestamp: new Date().toISOString() });
  } catch (err) {
    console.error("POST /api/lead-distribution/heartbeat error:", err);
    return NextResponse.json({ error: "Heartbeat failed" }, { status: 500 });
  }
}
