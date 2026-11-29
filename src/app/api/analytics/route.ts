import { NextRequest, NextResponse } from "next/server";
import { LeadService } from "@/services/lead.service";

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

    const analytics = await LeadService.getSalesAnalytics(timeRange);
    return NextResponse.json(analytics, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("GET /api/analytics error:", error);
    const message = error instanceof Error ? error.message : "Failed to load sales analytics";
    return NextResponse.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}
