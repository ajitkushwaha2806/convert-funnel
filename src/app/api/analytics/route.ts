import { NextRequest, NextResponse } from "next/server";
import { LeadService } from "@/services/lead.service";
import { OrganisationService } from "@/services/organisation.service";
import { getSessionFromCookies } from "@/lib/auth-session";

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
    const { searchParams } = new URL(request.url);
    const timeRange = searchParams.get("timeRange") || "all";
    const organisationId = searchParams.get("organisationId") || undefined;

    if (organisationId) {
      const session = await getSessionFromCookies();
      if (session) {
        const role = await OrganisationService.getUserRoleInOrganisation(
          organisationId,
          session.userId,
          session.email
        );
        if (role !== "Admin") {
          return NextResponse.json(
            { error: "Forbidden: Admin access required" },
            { status: 403, headers: corsHeaders }
          );
        }
      }
    }

    const analytics = await LeadService.getSalesAnalytics(timeRange, organisationId);
    return NextResponse.json(analytics, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("GET /api/analytics error:", error);
    const message = error instanceof Error ? error.message : "Failed to load sales analytics";
    return NextResponse.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
