import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { LeadService } from "@/services/lead.service";
import { CreateLeadInput } from "@/types/lead";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

/**
 * POST /api/leads/batch
 * Bulk import multiple leads from WhatsApp in 1 single transaction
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

    const createdList = [];
    const skippedList = [];

    for (const item of leadsInput) {
      const phone = (item.phone || "").trim();
      if (!phone) {
        skippedList.push({ item, reason: "Missing phone" });
        continue;
      }

      const name = (item.name || item.restaurantName || phone).trim();
      const restaurantName = (item.restaurantName || item.name || phone).trim();
      const city = (item.city || "Delhi NCR").trim();

      const payload: CreateLeadInput = {
        name,
        restaurantName,
        phone,
        email: item.email || "",
        city,
        source: "whatsapp",
        status: "new",
        services: Array.isArray(item.services) ? item.services : [],
        dealAmount: item.dealAmount || 0,
        receivedAmount: item.receivedAmount || 0,
        notes: item.notes || "Imported via WhatsApp Bulk Lead Capturer",
      };

      try {
        const created = await LeadService.createLead(payload);
        createdList.push(created);
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Failed to create lead";
        skippedList.push({ item, reason: msg });
      }
    }

    return NextResponse.json(
      {
        success: true,
        count: createdList.length,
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
