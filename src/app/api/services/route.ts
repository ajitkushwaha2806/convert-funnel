import { connectDB } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { ServiceCatalogModel, type ServiceColorKey } from "@/models/ServiceCatalog.model";

const DEFAULT_SYSTEM_SERVICES: Array<{
  key: string;
  label: string;
  shortLabel: string;
  colorKey: ServiceColorKey;
  defaultPrice: number;
}> = [
  { key: "fssai_license", label: "FSSAI License", shortLabel: "FSSAI", colorKey: "sky", defaultPrice: 0 },
  { key: "swiggy_onboarding", label: "Swiggy Onboarding", shortLabel: "Swiggy Onb.", colorKey: "orange", defaultPrice: 0 },
  { key: "zomato_onboarding", label: "Zomato Onboarding", shortLabel: "Zomato Onb.", colorKey: "rose", defaultPrice: 0 },
  { key: "swiggy_menu_setup", label: "Swiggy Menu Setup", shortLabel: "Swiggy Menu", colorKey: "amber", defaultPrice: 0 },
  { key: "zomato_menu_setup", label: "Zomato Menu Setup", shortLabel: "Zomato Menu", colorKey: "rose", defaultPrice: 0 },
  { key: "account_handling_growth", label: "Account Handling & Growth", shortLabel: "Growth & Mgt", colorKey: "indigo", defaultPrice: 0 },
];

const VALID_COLORS = new Set<ServiceColorKey>([
  "sky",
  "orange",
  "rose",
  "amber",
  "indigo",
  "emerald",
  "violet",
  "slate",
]);

function toSlugKey(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function mapDoc(doc: {
  _id: { toString(): string };
  organisationId: string;
  key: string;
  label: string;
  shortLabel: string;
  colorKey: ServiceColorKey;
  defaultPrice?: number;
  isActive: boolean;
  isSystem: boolean;
  createdAt?: Date;
}) {
  return {
    id: doc._id.toString(),
    organisationId: doc.organisationId,
    key: doc.key,
    label: doc.label,
    shortLabel: doc.shortLabel,
    colorKey: doc.colorKey,
    defaultPrice: Number(doc.defaultPrice) || 0,
    isActive: Boolean(doc.isActive),
    isSystem: Boolean(doc.isSystem),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  };
}

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const organisationId = request.nextUrl.searchParams.get("organisationId")?.trim() || "";
    if (!organisationId) {
      return NextResponse.json({ error: "organisationId is required" }, { status: 400 });
    }

    const existingCount = await ServiceCatalogModel.countDocuments({ organisationId });
    if (existingCount === 0) {
      await ServiceCatalogModel.insertMany(
        DEFAULT_SYSTEM_SERVICES.map((svc) => ({
          ...svc,
          organisationId,
          isActive: true,
          isSystem: true,
        })),
        { ordered: false }
      ).catch(() => {});
    }

    const docs = await ServiceCatalogModel.find({ organisationId })
      .sort({ isSystem: -1, createdAt: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      services: docs.map(mapDoc),
    });
  } catch (error) {
    console.error("GET /api/services error:", error);
    return NextResponse.json({ error: "Failed to load services" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const organisationId = String(body.organisationId || "").trim();
    const label = String(body.label || "").trim();
    const shortLabel = String(body.shortLabel || label).trim().slice(0, 20);
    const defaultPrice = Math.max(0, Number(body.defaultPrice) || 0);
    const rawColor = String(body.colorKey || "sky") as ServiceColorKey;
    const colorKey: ServiceColorKey = VALID_COLORS.has(rawColor) ? rawColor : "sky";
    const isActive = body.isActive !== false;

    if (!organisationId || !label) {
      return NextResponse.json(
        { error: "organisationId and service name are required" },
        { status: 400 }
      );
    }

    const { permissions } = await OrganisationService.getUserPermissions(
      organisationId,
      session.userId,
      session.email
    );
    if (
      !permissions.includes(PERMISSIONS.LEADS_EDIT) &&
      !permissions.includes(PERMISSIONS.ORG_SETTINGS)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const key = toSlugKey(String(body.key || label));
    if (!key) {
      return NextResponse.json({ error: "Invalid service name" }, { status: 400 });
    }

    const existing = await ServiceCatalogModel.findOne({ organisationId, key }).lean();
    if (existing) {
      return NextResponse.json(
        { error: "A service with this name already exists" },
        { status: 409 }
      );
    }

    const created = await ServiceCatalogModel.create({
      organisationId,
      key,
      label,
      shortLabel: shortLabel || label.slice(0, 20),
      colorKey,
      defaultPrice,
      isActive,
      isSystem: false,
    });

    return NextResponse.json({ success: true, service: mapDoc(created) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/services error:", error);
    return NextResponse.json({ error: "Failed to create service" }, { status: 500 });
  }
}
