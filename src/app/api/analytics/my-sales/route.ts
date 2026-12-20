import { NextRequest, NextResponse } from "next/server";
import { LeadService } from "@/services/lead.service";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { getSessionFromCookies } from "@/lib/auth-session";
import { connectDB } from "@/lib/db";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in" },
        { status: 401, headers: corsHeaders }
      );
    }

    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get("timeRange") || "all";
    const organisationId = searchParams.get("organisationId") || undefined;

    let memberId: string | undefined;
    let memberName: string | undefined = session.name;
    const userEmail = session.email || "";

    if (organisationId) {
      await connectDB();
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const memberOr: any[] = [];
      if (session.userId) memberOr.push({ userId: session.userId });
      if (userEmail) memberOr.push({ email: userEmail.toLowerCase() });

      const member =
        memberOr.length > 0
          ? await OrganizationMemberModel.findOne({
              organisationId,
              $or: memberOr,
            })
              .select("_id name")
              .lean()
          : null;

      if (member) {
        memberId = member._id.toString();
        if (member.name) memberName = member.name;
      }
    }

    const analytics = await LeadService.getMySalesAnalytics({
      userEmail,
      userName: memberName,
      memberId,
      timeRange,
      organisationId,
    });

    return NextResponse.json(analytics, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("GET /api/analytics/my-sales error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load personal sales analytics";
    return NextResponse.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
