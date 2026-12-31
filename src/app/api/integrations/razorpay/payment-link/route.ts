import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { RazorpayIntegrationModel } from "@/models/RazorpayIntegration.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { LeadModel } from "@/models/Lead.model";
import { decryptIntegrationSecret } from "@/lib/integration-crypto";
import {
  calculatePaymentStatus,
  calculatePendingAmount,
} from "@/helpers/lead.helper";

function normalizeIndianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith("91")) return `+${digits}`;
  if (digits.length >= 10) return `+${digits}`;
  return "";
}

/**
 * Strips 4-byte UTF-8 characters (emojis / surrogate pairs) so Razorpay's
 * utf8mb3 MySQL backend never throws Error 3988.
 */
function sanitizeForRazorpay(raw: string, fallback: string): string {
  const cleaned = raw
    .replace(/[\uD800-\uDFFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || fallback;
}

/**
 * POST /api/integrations/razorpay/payment-link
 * Creates a Razorpay Payment Link using the current user's mapped Razorpay account
 * (or the org's first active Razorpay account for Admins without a specific mapping).
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const leadId = String(body?.leadId || "").trim();
    const amount = Number(body?.amount || 0);
    const dealAmount =
      body?.dealAmount !== undefined ? Number(body.dealAmount) : undefined;
    const description = String(body?.description || "").trim();
    const notifyCustomer = body?.notifyCustomer !== false;

    if (!leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }
    if (!Number.isFinite(amount) || amount < 1) {
      return NextResponse.json(
        { error: "Amount must be at least ₹1" },
        { status: 400 }
      );
    }

    const lead = await LeadModel.findById(leadId);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found" }, { status: 404 });
    }

    const organisationId = String(
      body?.organisationId || lead.organisationId || ""
    ).trim();
    if (!organisationId) {
      return NextResponse.json(
        { error: "organisationId is required" },
        { status: 400 }
      );
    }

    const { permissions } = await OrganisationService.getUserPermissions(
      organisationId,
      session.userId,
      session.email
    );
    const canManagePayments = permissions.includes(PERMISSIONS.PAYMENTS_MANAGE);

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

    let integration = member
      ? await RazorpayIntegrationModel.findOne({
          organisationId,
          isActive: true,
          assignedMemberIds: member._id.toString(),
        }).lean()
      : null;

    if (!integration && canManagePayments) {
      integration = await RazorpayIntegrationModel.findOne({
        organisationId,
        isActive: true,
      })
        .sort({ createdAt: -1 })
        .lean();
    }

    if (!integration) {
      return NextResponse.json(
        {
          error: !canManagePayments
            ? "No Razorpay account assigned to you. Ask your Admin to assign one in Integrations."
            : "No active Razorpay account connected. Connect one in Integrations first.",
        },
        { status: 400 }
      );
    }

    const keySecret = decryptIntegrationSecret(integration.keySecretEncrypted);
    const authHeader = Buffer.from(
      `${integration.keyId}:${keySecret}`,
      "utf8"
    ).toString("base64");

    const contact = normalizeIndianPhone(lead.phone || "");
    const email =
      lead.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim())
        ? lead.email.trim()
        : undefined;

    const customer: Record<string, string> = {
      name: sanitizeForRazorpay(
        lead.name || lead.restaurantName || "",
        "Customer"
      ).slice(0, 80),
    };
    if (contact) customer.contact = contact;
    if (email) customer.email = email;

    const cleanDesc = sanitizeForRazorpay(
      description || `${lead.restaurantName || lead.name || "Leadio"} Payment`,
      "Leadio Payment"
    ).slice(0, 200);

    const payload = {
      amount: Math.round(amount * 100),
      currency: "INR",
      accept_partial: false,
      reference_id: `${lead._id.toString()}_${Date.now().toString().slice(-6)}`,
      description: cleanDesc,
      customer,
      notify: {
        sms: Boolean(notifyCustomer && contact),
        email: Boolean(notifyCustomer && email),
      },
      reminder_enable: true,
      notes: {
        leadId: lead._id.toString(),
        organisationId,
        integrationId: integration._id.toString(),
      },
    };

    const rzpRes = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: {
        Authorization: `Basic ${authHeader}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const rzpData = await rzpRes.json();
    if (!rzpRes.ok) {
      const msg =
        rzpData?.error?.description ||
        rzpData?.error?.reason ||
        "Razorpay failed to create payment link";
      return NextResponse.json({ error: msg }, { status: 400 });
    }

    const nextDealAmount =
      dealAmount !== undefined && Number.isFinite(dealAmount) && dealAmount >= 0
        ? dealAmount
        : lead.dealAmount || 0;
    const received = lead.receivedAmount || 0;
    const pendingAmount = calculatePendingAmount(nextDealAmount, received);
    const paymentStatus = calculatePaymentStatus(nextDealAmount, received);

    lead.dealAmount = nextDealAmount;
    lead.collectNowAmount = amount;
    lead.pendingAmount = pendingAmount;
    lead.paymentStatus = paymentStatus;
    lead.paymentLinkId = rzpData.id;
    lead.paymentLinkUrl = rzpData.short_url;
    lead.paymentLinkStatus = "created";
    lead.paymentLinkAmount = amount;
    lead.paymentLinkSentAt = new Date();
    lead.paymentLinkSentBy = {
      id: session.userId,
      name: session.name || session.email,
      email: session.email,
    };
    lead.paymentLinkAccountLabel = integration.label;

    lead.history.push({
      action: "note_added",
      fromStatus: lead.status,
      toStatus: lead.status,
      dealAmount: nextDealAmount,
      receivedAmount: received,
      pendingAmount,
      paymentStatus,
      notes: `Payment link sent for ₹${amount.toLocaleString("en-IN")} via ${integration.label}: ${rzpData.short_url}`,
      changedBy: session.name || session.email,
      changedById: session.userId,
      changedByEmail: session.email,
      timestamp: new Date(),
    } as never);

    await lead.save();

    return NextResponse.json({
      paymentLinkId: rzpData.id,
      paymentLinkUrl: rzpData.short_url,
      paymentLinkStatus: "created",
      paymentLinkAmount: amount,
      integrationLabel: integration.label,
    });
  } catch (err: unknown) {
    console.error("Create Razorpay payment link error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create payment link",
      },
      { status: 500 }
    );
  }
}
