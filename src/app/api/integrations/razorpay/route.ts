import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { RazorpayIntegrationModel } from "@/models/RazorpayIntegration.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import {
  encryptIntegrationSecret,
  hashIntegrationSecret,
  maskCredential,
} from "@/lib/integration-crypto";

function sanitizeIntegration(doc: {
  _id: unknown;
  organisationId: string;
  label: string;
  keyId: string;
  keySecretHash: string;
  keySecretMasked: string;
  hasWebhookSecret: boolean;
  assignedMemberIds?: string[];
  isActive: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: String(doc._id),
    organisationId: doc.organisationId,
    label: doc.label,
    keyIdMasked: maskCredential(doc.keyId, true),
    keySecretMasked: doc.keySecretMasked,
    keySecretHashPrefix: doc.keySecretHash ? doc.keySecretHash.slice(0, 12) : "",
    hasWebhookSecret: Boolean(doc.hasWebhookSecret),
    assignedMemberIds: Array.isArray(doc.assignedMemberIds)
      ? doc.assignedMemberIds
      : [],
    isActive: Boolean(doc.isActive),
    createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
    updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
  };
}

async function requireAdmin(organisationId: string) {
  const session = await getSessionFromCookies();
  if (!session) {
    return { error: "Unauthorized", status: 401 as const, session: null };
  }
  const { permissions } = await OrganisationService.getUserPermissions(
    organisationId,
    session.userId,
    session.email
  );
  if (!permissions.includes(PERMISSIONS.INTEGRATIONS_MANAGE)) {
    return {
      error: "Forbidden: Integrations permission required",
      status: 403 as const,
      session: null,
    };
  }
  return { error: null, status: 200 as const, session };
}

/**
 * GET /api/integrations/razorpay?organisationId=...
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const scope = searchParams.get("scope")?.trim() || "admin";

    if (!organisationId) {
      return NextResponse.json(
        { error: "organisationId is required" },
        { status: 400 }
      );
    }

    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (scope === "me") {
      const member = await OrganizationMemberModel.findOne({
        organisationId,
        status: "Active",
        $or: [
          { userId: session.userId },
          { email: session.email.toLowerCase() },
        ],
      })
        .select("_id")
        .lean();

      if (!member) {
        return NextResponse.json({ account: null });
      }

      const assigned = await RazorpayIntegrationModel.findOne({
        organisationId,
        isActive: true,
        assignedMemberIds: member._id.toString(),
      }).lean();

      return NextResponse.json({
        account: assigned ? sanitizeIntegration(assigned) : null,
      });
    }

    const auth = await requireAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const accounts = await RazorpayIntegrationModel.find({ organisationId })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      accounts: accounts.map((a) => sanitizeIntegration(a)),
    });
  } catch (error: unknown) {
    console.error("GET /api/integrations/razorpay error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Razorpay integrations" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/integrations/razorpay
 * Connect a new Razorpay account to an organisation.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body?.organisationId || "").trim();
    const label = String(body?.label || "").trim();
    const keyId = String(body?.keyId || "").trim();
    const keySecret = String(body?.keySecret || "").trim();
    const webhookSecret = String(body?.webhookSecret || "").trim();
    const assignedMemberIds: string[] = Array.isArray(body?.assignedMemberIds)
      ? Array.from(
          new Set(
            body.assignedMemberIds
              .map((x: unknown) => String(x || "").trim())
              .filter(Boolean)
          )
        )
      : [];

    if (!organisationId || !label || !keyId || !keySecret) {
      return NextResponse.json(
        { error: "organisationId, label, keyId, and keySecret are required" },
        { status: 400 }
      );
    }

    const auth = await requireAdmin(organisationId);
    if (auth.error || !auth.session) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    // Enforce 1 user -> 1 Razorpay account within this organisation
    if (assignedMemberIds.length > 0) {
      await RazorpayIntegrationModel.updateMany(
        { organisationId, assignedMemberIds: { $in: assignedMemberIds } },
        { $pull: { assignedMemberIds: { $in: assignedMemberIds } } }
      );
    }

    const created = await RazorpayIntegrationModel.create({
      organisationId,
      label,
      keyId,
      keySecretEncrypted: encryptIntegrationSecret(keySecret),
      keySecretHash: hashIntegrationSecret(keySecret),
      keySecretMasked: maskCredential(keySecret, false),
      webhookSecretEncrypted: webhookSecret
        ? encryptIntegrationSecret(webhookSecret)
        : "",
      webhookSecretHash: webhookSecret
        ? hashIntegrationSecret(webhookSecret)
        : "",
      hasWebhookSecret: Boolean(webhookSecret),
      assignedMemberIds,
      isActive: true,
      createdBy: auth.session.email,
    });

    return NextResponse.json(
      { account: sanitizeIntegration(created) },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("POST /api/integrations/razorpay error:", error);
    return NextResponse.json(
      { error: "Failed to connect Razorpay account" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/integrations/razorpay
 * Update label, rotate credentials, toggle active, or assign users (1-to-1 enforced).
 */
export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const id = String(body?.id || "").trim();
    const organisationId = String(body?.organisationId || "").trim();

    if (!id || !mongoose.Types.ObjectId.isValid(id) || !organisationId) {
      return NextResponse.json(
        { error: "Valid id and organisationId are required" },
        { status: 400 }
      );
    }

    const auth = await requireAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const doc = await RazorpayIntegrationModel.findOne({
      _id: id,
      organisationId,
    });
    if (!doc) {
      return NextResponse.json(
        { error: "Razorpay account not found" },
        { status: 404 }
      );
    }

    if (typeof body.label === "string" && body.label.trim()) {
      doc.label = body.label.trim();
    }
    if (typeof body.keyId === "string" && body.keyId.trim()) {
      doc.keyId = body.keyId.trim();
    }
    if (typeof body.keySecret === "string" && body.keySecret.trim()) {
      const secret = body.keySecret.trim();
      doc.keySecretEncrypted = encryptIntegrationSecret(secret);
      doc.keySecretHash = hashIntegrationSecret(secret);
      doc.keySecretMasked = maskCredential(secret, false);
    }
    if (typeof body.webhookSecret === "string" && body.webhookSecret.trim()) {
      const ws = body.webhookSecret.trim();
      doc.webhookSecretEncrypted = encryptIntegrationSecret(ws);
      doc.webhookSecretHash = hashIntegrationSecret(ws);
      doc.hasWebhookSecret = true;
    }
    if (typeof body.isActive === "boolean") {
      doc.isActive = body.isActive;
    }

    if (Array.isArray(body.assignedMemberIds)) {
      const uniqueIds: string[] = Array.from(
        new Set(
          body.assignedMemberIds
            .map((x: unknown) => String(x || "").trim())
            .filter(Boolean)
        )
      );

      // Enforce 1 user -> 1 Razorpay account: remove these users from any other account in this org
      if (uniqueIds.length > 0) {
        await RazorpayIntegrationModel.updateMany(
          {
            organisationId,
            _id: { $ne: doc._id },
            assignedMemberIds: { $in: uniqueIds },
          },
          { $pull: { assignedMemberIds: { $in: uniqueIds } } }
        );
      }

      doc.assignedMemberIds = uniqueIds;
    }

    await doc.save();

    return NextResponse.json({ account: sanitizeIntegration(doc) });
  } catch (error: unknown) {
    console.error("PATCH /api/integrations/razorpay error:", error);
    return NextResponse.json(
      { error: "Failed to update Razorpay account" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/integrations/razorpay?id=...&organisationId=...
 */
export async function DELETE(request: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id")?.trim() || "";
    const organisationId = searchParams.get("organisationId")?.trim() || "";

    if (!id || !mongoose.Types.ObjectId.isValid(id) || !organisationId) {
      return NextResponse.json(
        { error: "Valid id and organisationId are required" },
        { status: 400 }
      );
    }

    const auth = await requireAdmin(organisationId);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    await RazorpayIntegrationModel.deleteOne({ _id: id, organisationId });
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    console.error("DELETE /api/integrations/razorpay error:", error);
    return NextResponse.json(
      { error: "Failed to remove Razorpay account" },
      { status: 500 }
    );
  }
}
