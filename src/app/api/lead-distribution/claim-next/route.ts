import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getActiveMemberForSession } from "@/lib/employee-member";
import { LeadDistributionEngine } from "@/services/lead-distribution-engine";

/**
 * POST /api/lead-distribution/claim-next
 * Claims the next eligible lead from the Lead Godown for the current ONLINE employee.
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

    const result = await LeadDistributionEngine.claimNextLeadForEmployee(
      organisationId,
      ctx.member._id.toString()
    );

    return NextResponse.json({
      assigned: Boolean(result.lead),
      reason: result.reason,
      leadId: result.lead?._id?.toString() || null,
    });
  } catch (err) {
    console.error("POST /api/lead-distribution/claim-next error:", err);
    return NextResponse.json(
      { error: "Failed to claim next lead" },
      { status: 500 }
    );
  }
}
