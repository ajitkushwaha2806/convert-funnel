import { connectDB } from "@/lib/db";
import { NextRequest, NextResponse } from "next/server";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { ServiceCatalogModel, type ServiceColorKey } from "@/models/ServiceCatalog.model";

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

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const body = await request.json();

    const doc = await ServiceCatalogModel.findById(id);
    if (!doc) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const { permissions } = await OrganisationService.getUserPermissions(
      doc.organisationId,
      session.userId,
      session.email
    );
    if (
      !permissions.includes(PERMISSIONS.LEADS_EDIT) &&
      !permissions.includes(PERMISSIONS.ORG_SETTINGS)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (typeof body.label === "string" && body.label.trim()) {
      doc.label = body.label.trim();
    }
    if (typeof body.shortLabel === "string" && body.shortLabel.trim()) {
      doc.shortLabel = body.shortLabel.trim().slice(0, 20);
    }
    if (body.defaultPrice !== undefined) {
      doc.defaultPrice = Math.max(0, Number(body.defaultPrice) || 0);
    }
    if (typeof body.colorKey === "string" && VALID_COLORS.has(body.colorKey as ServiceColorKey)) {
      doc.colorKey = body.colorKey as ServiceColorKey;
    }
    if (typeof body.isActive === "boolean") {
      doc.isActive = body.isActive;
    }

    await doc.save();

    return NextResponse.json({
      success: true,
      service: {
        id: doc._id.toString(),
        organisationId: doc.organisationId,
        key: doc.key,
        label: doc.label,
        shortLabel: doc.shortLabel,
        colorKey: doc.colorKey,
        defaultPrice: doc.defaultPrice,
        isActive: doc.isActive,
        isSystem: doc.isSystem,
        createdAt: doc.createdAt.toISOString(),
      },
    });
  } catch (error) {
    console.error("PATCH /api/services/[id] error:", error);
    return NextResponse.json({ error: "Failed to update service" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await context.params;
    const doc = await ServiceCatalogModel.findById(id).lean();
    if (!doc) {
      return NextResponse.json({ error: "Service not found" }, { status: 404 });
    }

    const { permissions } = await OrganisationService.getUserPermissions(
      doc.organisationId,
      session.userId,
      session.email
    );
    if (
      !permissions.includes(PERMISSIONS.LEADS_EDIT) &&
      !permissions.includes(PERMISSIONS.ORG_SETTINGS)
    ) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (doc.isSystem) {
      return NextResponse.json(
        { error: "Default system services cannot be deleted. Toggle inactive instead." },
        { status: 400 }
      );
    }

    await ServiceCatalogModel.deleteOne({ _id: id });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/services/[id] error:", error);
    return NextResponse.json({ error: "Failed to delete service" }, { status: 500 });
  }
}
