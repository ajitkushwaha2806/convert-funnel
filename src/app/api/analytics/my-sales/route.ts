import { connectDB } from "@/lib/db";
import { LeadService } from "@/services/lead.service";
import { NextRequest, NextResponse } from "next/server";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
};

export async function GET(request: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized: Please sign in" },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get("timeRange")?.trim() || "all";
    const organisationId = searchParams.get("organisationId")?.trim() || undefined;

    let memberId: string | undefined;
    let memberName: string | undefined = session.name;
    const userEmail = session.email || "";

    if (organisationId) {
      await connectDB();
      const { permissions } = await OrganisationService.getUserPermissions(
        organisationId,
        session.userId,
        session.email
      );
      if (!permissions.includes(PERMISSIONS.MY_SALES_VIEW)) {
        return NextResponse.json(
          { error: "Forbidden: View My Sales permission required" },
          { status: 403, headers: NO_STORE_HEADERS }
        );
      }

      const memberOr: Array<Record<string, string>> = [];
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

    return NextResponse.json(analytics, { headers: NO_STORE_HEADERS });
  } catch (error: unknown) {
    console.error("GET /api/analytics/my-sales error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load personal sales analytics";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
