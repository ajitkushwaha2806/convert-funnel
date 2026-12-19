import { NextRequest, NextResponse } from "next/server";
import { OrganisationService } from "@/services/organisation.service";
import { getSessionFromCookies } from "@/lib/auth-session";

/**
 * GET /api/organisations
 * List organisations for the signed-in user
 */
export async function GET() {
  try {
    const session = await getSessionFromCookies();
    const organisations = await OrganisationService.listOrganisations(
      session?.userId,
      session?.email
    );
    return NextResponse.json({ organisations });
  } catch (error) {
    console.error("GET /api/organisations error:", error);
    return NextResponse.json({ error: "Failed to fetch organisations" }, { status: 500 });
  }
}

/**
 * POST /api/organisations
 * Create a new organisation for the signed-in user
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getSessionFromCookies();
    const body = await request.json();
    const name = String(body.name || "").trim();

    if (!name) {
      return NextResponse.json({ error: "Organisation name is required" }, { status: 400 });
    }

    const created = await OrganisationService.createOrganisation({
      ownerId: session?.userId,
      name,
      logo: body.logo ? String(body.logo).trim() : undefined,
      email: body.email ? String(body.email).trim() : undefined,
      phone: body.phone ? String(body.phone).trim() : undefined,
      website: body.website ? String(body.website).trim() : undefined,
      address: body.address ? String(body.address).trim() : undefined,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    console.error("POST /api/organisations error:", error);
    return NextResponse.json({ error: "Failed to create organisation" }, { status: 500 });
  }
}
