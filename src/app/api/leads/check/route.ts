import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { LeadModel } from "@/models/Lead.model";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

/**
 * GET /api/leads/check
 * Quick check endpoint for Chrome Extension:
 * - ?phone=9064420696: checks if a single phone exists
 * - No params (or ?all=true): returns compact dictionary of all existing phones & statuses
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const phoneParam = searchParams.get("phone");
    const organisationId = searchParams.get("organisationId");

    if (phoneParam) {
      const clean = phoneParam.replace(/\D/g, "").slice(-10);
      if (!clean) {
        return NextResponse.json({ exists: false }, { headers: corsHeaders });
      }

      const matchQuery: Record<string, unknown> = { phone: { $regex: clean } };
      if (organisationId) matchQuery.organisationId = organisationId;

      const match = await LeadModel.findOne(matchQuery).lean();

      if (match) {
        return NextResponse.json(
          {
            exists: true,
            lead: {
              id: match._id.toString(),
              name: match.name,
              restaurantName: match.restaurantName,
              phone: match.phone,
              status: match.status,
            },
          },
          { headers: corsHeaders }
        );
      }

      return NextResponse.json({ exists: false }, { headers: corsHeaders });
    }

    // Return all existing leads compactly for instant badge lookup
    const listQuery = organisationId ? { organisationId } : {};
    const allLeads = await LeadModel.find(
      listQuery,
      { _id: 1, name: 1, restaurantName: 1, phone: 1, status: 1 }
    ).lean();

    const compact = allLeads.map((l) => ({
      id: l._id.toString(),
      name: l.name,
      restaurantName: l.restaurantName,
      phone: l.phone,
      cleanPhone: (l.phone || "").replace(/\D/g, "").slice(-10),
      status: l.status,
    }));

    return NextResponse.json({ total: compact.length, leads: compact }, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("GET /api/leads/check error:", error);
    const message = error instanceof Error ? error.message : "Failed to check lead";
    return NextResponse.json({ error: message }, { status: 500, headers: corsHeaders });
  }
}

