import { NextRequest, NextResponse } from "next/server";
import { LeadService } from "@/services/lead.service";
import { CreateLeadInput, LeadStatus, ServiceType, SortOrder } from "@/types/lead";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

/**
 * GET /api/leads
 * Server-side filtered, searched, sorted & paginated lead collection
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const isExport = searchParams.get("export") === "true";
    const maxLimit = isExport ? 10000 : 100;
    const pageSize = Math.min(maxLimit, Math.max(1, parseInt(searchParams.get("pageSize") || "10", 10)));
    const search = searchParams.get("search") || "";
    const sortBy = searchParams.get("sortBy") || "createdAt";
    const sortOrder = (searchParams.get("sortOrder") || "desc") as SortOrder;
    const status = (searchParams.get("status") || "all") as LeadStatus | "all";
    const service = (searchParams.get("service") || "all") as ServiceType | "all";
    const selectedDate = searchParams.get("selectedDate") || "today";

    const result = await LeadService.getLeads({
      page,
      pageSize,
      search,
      sortBy,
      sortOrder,
      status,
      service,
      selectedDate,
    });

    return NextResponse.json(result, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("GET /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Internal server error fetching leads";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * POST /api/leads
 * Add a new restaurant lead with initial transaction history
 */
export async function POST(request: NextRequest) {
  try {
    const body: CreateLeadInput = await request.json();

    const name = (body.name || body.restaurantName || "WhatsApp Contact").trim();
    const restaurantName = (body.restaurantName || body.name || "Restaurant").trim();
    const phone = (body.phone || "").trim();
    const city = (body.city || "Unspecified").trim();

    if (!phone) {
      return NextResponse.json(
        { error: "Phone number is required" },
        { status: 400, headers: corsHeaders }
      );
    }

    const payload: CreateLeadInput = {
      ...body,
      name,
      restaurantName,
      phone,
      city,
      source: body.source || "whatsapp",
      services: Array.isArray(body.services) ? body.services : [],
      status: body.status || "new",
    };

    const created = await LeadService.createLead(payload);

    return NextResponse.json(created, { status: 201, headers: corsHeaders });
  } catch (error: unknown) {
    console.error("POST /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Failed to create lead";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * PATCH /api/leads
 * Update lead and log state change / financial transaction into history
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, updates } = body;

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400, headers: corsHeaders });
    }

    const updated = await LeadService.updateLead(id, updates || body);

    if (!updated) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json(updated, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("PATCH /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Failed to update lead";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}

/**
 * DELETE /api/leads?id=...
 * Delete a lead by ID
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Lead ID is required" }, { status: 400, headers: corsHeaders });
    }

    const deleted = await LeadService.deleteLead(id);

    if (!deleted) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json({ success: true, message: "Lead deleted successfully" }, { headers: corsHeaders });
  } catch (error: unknown) {
    console.error("DELETE /api/leads error:", error);
    const message = error instanceof Error ? error.message : "Failed to delete lead";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: corsHeaders }
    );
  }
}
