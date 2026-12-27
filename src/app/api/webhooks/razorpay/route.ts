import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { RazorpayIntegrationModel } from "@/models/RazorpayIntegration.model";
import { LeadModel } from "@/models/Lead.model";
import { decryptIntegrationSecret } from "@/lib/integration-crypto";
import { emitOrgRealtimeEvent } from "@/lib/realtime-bus";
import {
  calculatePaymentStatus,
  calculatePendingAmount,
} from "@/helpers/lead.helper";

function verifyHmacSignature(
  rawBody: string,
  signature: string,
  secret: string
): boolean {
  if (!signature || !secret) return false;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const sigBuf = Buffer.from(signature, "utf8");
  if (expectedBuf.length !== sigBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, sigBuf);
}

/**
 * POST /api/webhooks/razorpay
 * Verifies x-razorpay-signature and updates the matching Lead on payment_link.* / payment.failed events.
 */
export async function POST(request: NextRequest) {
  try {
    await connectDB();

    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";

    if (!signature) {
      return NextResponse.json(
        { error: "Missing x-razorpay-signature" },
        { status: 400 }
      );
    }

    const eventPayload = JSON.parse(rawBody);
    const eventName = String(eventPayload?.event || "");
    const plEntity = eventPayload?.payload?.payment_link?.entity;
    const payEntity = eventPayload?.payload?.payment?.entity;

    const notes = plEntity?.notes || payEntity?.notes || {};
    const leadId = notes?.leadId ? String(notes.leadId) : "";
    const integrationId = notes?.integrationId
      ? String(notes.integrationId)
      : "";
    const paymentLinkId = plEntity?.id ? String(plEntity.id) : "";

    const lead = leadId
      ? await LeadModel.findById(leadId)
      : paymentLinkId
      ? await LeadModel.findOne({ paymentLinkId })
      : null;

    if (!lead) {
      return NextResponse.json({ received: true, ignored: "lead_not_found" });
    }

    // Verify signature against the integration's stored webhookSecret
    let verified = false;
    if (integrationId) {
      const integration = await RazorpayIntegrationModel.findById(
        integrationId
      ).lean();
      if (integration?.webhookSecretEncrypted) {
        const secret = decryptIntegrationSecret(
          integration.webhookSecretEncrypted
        );
        verified = verifyHmacSignature(rawBody, signature, secret);
      }
    }

    if (!verified && lead.organisationId) {
      const orgIntegrations = await RazorpayIntegrationModel.find({
        organisationId: lead.organisationId,
        hasWebhookSecret: true,
      }).lean();

      for (const item of orgIntegrations) {
        if (!item.webhookSecretEncrypted) continue;
        try {
          const secret = decryptIntegrationSecret(item.webhookSecretEncrypted);
          if (verifyHmacSignature(rawBody, signature, secret)) {
            verified = true;
            break;
          }
        } catch {
          // ignore malformed secret
        }
      }
    }

    if (!verified) {
      return NextResponse.json(
        { error: "Invalid webhook signature" },
        { status: 401 }
      );
    }

    const previousStatus = lead.status;

    if (
      eventName === "payment_link.paid" ||
      eventName === "payment_link.partially_paid"
    ) {
      const amountPaise = Number(
        plEntity?.amount_paid ?? payEntity?.amount ?? plEntity?.amount ?? 0
      );
      const paidInr = Math.round(amountPaise / 100);
      const refId = String(payEntity?.id || plEntity?.id || "");

      // Guard against duplicate webhook delivery for the same payment reference
      const alreadyRecorded = lead.history?.some(
        (h) => h.notes && refId && h.notes.includes(refId)
      );
      if (alreadyRecorded) {
        return NextResponse.json({ received: true, duplicate: true });
      }

      const nextReceived =
        eventName === "payment_link.paid" && plEntity?.amount_paid
          ? Math.max(lead.receivedAmount || 0, paidInr)
          : (lead.receivedAmount || 0) + paidInr;

      const dealAmount = Math.max(lead.dealAmount || 0, nextReceived);
      const pendingAmount = calculatePendingAmount(dealAmount, nextReceived);
      const paymentStatus = calculatePaymentStatus(dealAmount, nextReceived);

      lead.dealAmount = dealAmount;
      lead.receivedAmount = nextReceived;
      lead.pendingAmount = pendingAmount;
      lead.paymentStatus = paymentStatus;
      lead.paymentLinkStatus =
        eventName === "payment_link.paid" ? "paid" : "partially_paid";

      if (eventName === "payment_link.paid") {
        lead.status = "converted";
      }

      lead.history.push({
        action: "payment_received",
        fromStatus: previousStatus,
        toStatus: lead.status,
        dealAmount,
        receivedAmount: nextReceived,
        pendingAmount,
        paymentStatus,
        notes: `Razorpay payment received: ₹${paidInr.toLocaleString("en-IN")} (${eventName}) · Ref ${refId}`,
        changedBy: "Razorpay Webhook",
        timestamp: new Date(),
      } as never);

      await lead.save();
      emitOrgRealtimeEvent(lead.organisationId, "PAYMENT_RECEIVED", {
        leadId: lead._id.toString(),
        amount: paidInr,
        event: eventName,
      });
    } else if (
      eventName === "payment_link.expired" ||
      eventName === "payment_link.cancelled"
    ) {
      const nextLinkStatus =
        eventName === "payment_link.expired" ? "expired" : "cancelled";
      lead.paymentLinkStatus = nextLinkStatus;
      lead.history.push({
        action: "note_added",
        fromStatus: previousStatus,
        toStatus: lead.status,
        notes: `Razorpay payment link ${nextLinkStatus} (${plEntity?.id || ""})`,
        changedBy: "Razorpay Webhook",
        timestamp: new Date(),
      } as never);
      await lead.save();
      emitOrgRealtimeEvent(lead.organisationId, "PAYMENT_RECEIVED", {
        leadId: lead._id.toString(),
        event: eventName,
      });
    } else if (eventName === "payment.failed") {
      const reason =
        payEntity?.error_description ||
        payEntity?.error_reason ||
        "Payment failed";
      lead.paymentLinkStatus = "failed";
      lead.history.push({
        action: "note_added",
        fromStatus: previousStatus,
        toStatus: lead.status,
        notes: `Razorpay payment failed: ${reason} (${payEntity?.id || ""})`,
        changedBy: "Razorpay Webhook",
        timestamp: new Date(),
      } as never);
      await lead.save();
    }

    return NextResponse.json({ received: true, event: eventName });
  } catch (err: unknown) {
    console.error("Razorpay webhook error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Webhook processing failed",
      },
      { status: 500 }
    );
  }
}
