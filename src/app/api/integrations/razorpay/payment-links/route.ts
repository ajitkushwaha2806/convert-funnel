import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { LeadModel } from "@/models/Lead.model";

/**
 * GET /api/integrations/razorpay/payment-links?organisationId=...&status=all&search=
 * Admin-only endpoint returning all leads that have a Razorpay payment link sent.
 */
export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId")?.trim() || "";
    const statusFilter = searchParams.get("status")?.trim() || "all";
    const search = searchParams.get("search")?.trim().toLowerCase() || "";

    if (!organisationId) {
      return NextResponse.json(
        { error: "organisationId is required" },
        { status: 400 }
      );
    }

    const role = await OrganisationService.getUserRoleInOrganisation(
      organisationId,
      session.userId,
      session.email
    );
    if (role === "Member") {
      return NextResponse.json(
        { error: "Forbidden: Admin access required" },
        { status: 403 }
      );
    }

    const docs = await LeadModel.find({
      organisationId,
      paymentLinkUrl: { $exists: true, $ne: "" },
    })
      .select(
        "name restaurantName phone status dealAmount collectNowAmount receivedAmount pendingAmount paymentStatus paymentLinkId paymentLinkUrl paymentLinkStatus paymentLinkAmount paymentLinkSentAt paymentLinkSentBy paymentLinkAccountLabel assignedTo history updatedAt"
      )
      .sort({ paymentLinkSentAt: -1, updatedAt: -1 })
      .lean();

    let totalLinkAmount = 0;
    let totalDealAmount = 0;
    let paidCount = 0;
    let paidAmount = 0;
    let pendingCount = 0;
    let pendingAmount = 0;

    for (const d of docs) {
      const linkAmt = Number(d.paymentLinkAmount || d.collectNowAmount || 0);
      const dealAmt = Number(d.dealAmount || 0);
      const linkStatus = d.paymentLinkStatus || "created";

      totalLinkAmount += linkAmt;
      totalDealAmount += dealAmt;

      if (linkStatus === "paid") {
        paidCount += 1;
        paidAmount += Number(d.receivedAmount || linkAmt);
      } else if (linkStatus === "created" || linkStatus === "partially_paid") {
        pendingCount += 1;
        pendingAmount += linkAmt;
      }
    }

    const filtered = docs.filter((d) => {
      const linkStatus = d.paymentLinkStatus || "created";
      if (statusFilter === "pending") {
        if (linkStatus !== "created" && linkStatus !== "partially_paid") {
          return false;
        }
      } else if (statusFilter === "issues") {
        if (
          linkStatus !== "failed" &&
          linkStatus !== "expired" &&
          linkStatus !== "cancelled"
        ) {
          return false;
        }
      } else if (statusFilter !== "all" && linkStatus !== statusFilter) {
        return false;
      }

      if (search) {
        const hay = `${d.name || ""} ${d.restaurantName || ""} ${d.phone || ""} ${
          d.paymentLinkId || ""
        } ${d.assignedTo?.name || ""} ${d.paymentLinkSentBy?.name || ""} ${
          d.paymentLinkSentBy?.email || ""
        } ${d.paymentLinkAccountLabel || ""}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    const items = filtered.map((d) => {
      const linkHistory = Array.isArray(d.history)
        ? [...d.history]
            .reverse()
            .find(
              (h) =>
                typeof h.notes === "string" &&
                h.notes.includes("Payment link sent")
            )
        : undefined;

      const sentByName =
        d.paymentLinkSentBy?.name ||
        linkHistory?.changedBy ||
        (d.assignedTo?.name && d.assignedTo.name !== "Unassigned"
          ? d.assignedTo.name
          : "Staff");
      const sentByEmail =
        d.paymentLinkSentBy?.email ||
        linkHistory?.changedByEmail ||
        d.assignedTo?.email ||
        "";
      const initials =
        sentByName
          .split(" ")
          .filter(Boolean)
          .map((p: string) => p[0])
          .join("")
          .toUpperCase()
          .slice(0, 2) || "U";

      return {
        id: d._id.toString(),
        name: d.name || "",
        restaurantName: d.restaurantName || "",
        phone: d.phone || "",
        leadStatus: d.status,
        dealAmount: Number(d.dealAmount || 0),
        collectNowAmount: Number(d.collectNowAmount || 0),
        receivedAmount: Number(d.receivedAmount || 0),
        paymentLinkId: d.paymentLinkId || "",
        paymentLinkUrl: d.paymentLinkUrl || "",
        paymentLinkStatus: d.paymentLinkStatus || "created",
        paymentLinkAmount: Number(d.paymentLinkAmount || d.collectNowAmount || 0),
        paymentLinkSentAt: d.paymentLinkSentAt
          ? new Date(d.paymentLinkSentAt).toISOString()
          : d.updatedAt
          ? new Date(d.updatedAt).toISOString()
          : undefined,
        sentBy: {
          name: sentByName,
          email: sentByEmail,
          initials,
        },
        accountLabel: d.paymentLinkAccountLabel || "",
        assignedTo: d.assignedTo || { name: "Unassigned", initials: "--" },
      };
    });

    return NextResponse.json({
      summary: {
        totalSent: docs.length,
        totalLinkAmount,
        totalDealAmount,
        paidCount,
        paidAmount,
        pendingCount,
        pendingAmount,
      },
      items,
    });
  } catch (err: unknown) {
    console.error("GET /api/integrations/razorpay/payment-links error:", err);
    return NextResponse.json(
      { error: "Failed to load payment links" },
      { status: 500 }
    );
  }
}
