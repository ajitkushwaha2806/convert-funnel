import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { OrganisationModel } from "@/models/Organisation.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { OrganizationInviteModel } from "@/models/OrganizationInvite.model";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { RbacService } from "@/services/rbac.service";
import { PERMISSIONS, normalizeRoleKey } from "@/constants/rbac.constants";
import { sendOrganizationInviteEmail } from "@/lib/mailer";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const token = String(request.nextUrl.searchParams.get("token") || "").trim();
    if (!token) {
      return NextResponse.json(
        { valid: false, status: "invalid", message: "Invitation token is missing." },
        { status: 400 }
      );
    }

    const invite = await OrganizationInviteModel.findOne({ token }).lean();
    if (!invite) {
      return NextResponse.json({
        valid: false,
        status: "revoked",
        message: "This invitation was revoked or is no longer valid.",
      });
    }

    const org = await OrganisationModel.findById(invite.organisationId)
      .select("name")
      .lean();
    const organizationName = org?.name || "Leadio Organization";

    if (invite.status === "Accepted") {
      return NextResponse.json({
        valid: false,
        status: "accepted",
        email: invite.email,
        role: invite.role,
        organizationName,
        message: `This invitation to ${organizationName} has already been accepted. Please sign in.`,
      });
    }

    if (invite.expiresAt && new Date(invite.expiresAt) < new Date()) {
      return NextResponse.json({
        valid: false,
        status: "expired",
        email: invite.email,
        role: invite.role,
        organizationName,
        message: `This invitation to ${organizationName} has expired. Ask your admin for a new invite.`,
      });
    }

    return NextResponse.json({
      valid: true,
      status: "pending",
      email: invite.email,
      role: invite.role,
      organizationName,
      invitedByName: invite.invitedByName || "Admin",
    });
  } catch (error) {
    console.error("GET /api/organisations/invite error:", error);
    return NextResponse.json(
      { valid: false, status: "error", message: "Failed to verify invitation." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const organisationId = String(body.organisationId || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const requestedRole = normalizeRoleKey(body.role);
    const isValidRole = organisationId
      ? await RbacService.isValidRoleKey(organisationId, requestedRole)
      : false;
    const role = isValidRole ? requestedRole : normalizeRoleKey("SALES_EXECUTIVE");

    if (!organisationId || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: "Valid organisation and email address are required." },
        { status: 400 }
      );
    }

    const callerSession = await getSessionFromCookies();
    if (callerSession) {
      const caller = await OrganisationService.getUserPermissions(
        organisationId,
        callerSession.userId,
        callerSession.email
      );
      if (!caller.permissions.includes(PERMISSIONS.MEMBERS_MANAGE)) {
        return NextResponse.json(
          { error: "Forbidden: Members management permission required" },
          { status: 403 }
        );
      }
    }

    const existingMember = await OrganizationMemberModel.findOne({
      organisationId,
      email,
    }).lean();
    if (existingMember) {
      return NextResponse.json(
        { error: "This user is already a member of the organisation." },
        { status: 409 }
      );
    }

    const existingPending = await OrganizationInviteModel.findOne({
      organisationId,
      email,
      status: "Pending",
      expiresAt: { $gt: new Date() },
    }).lean();
    if (existingPending) {
      return NextResponse.json(
        { error: "A pending invitation has already been sent to this email." },
        { status: 409 }
      );
    }

    const org = await OrganisationModel.findById(organisationId).lean();
    const session = await getSessionFromCookies();
    const token = crypto.randomBytes(24).toString("hex");
    const origin = request.nextUrl.origin;
    const inviteLink = `${origin}/sign-up?invite=${token}&email=${encodeURIComponent(email)}`;

    const invite = await OrganizationInviteModel.create({
      organisationId,
      email,
      role,
      token,
      status: "Pending",
      invitedByName: session?.name || "Admin",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    await sendOrganizationInviteEmail({
      to: email,
      organizationName: org?.name || "Leadio Organization",
      role,
      inviteLink,
      invitedByName: session?.name || "Admin",
    });

    return NextResponse.json(
      {
        invite: {
          id: invite._id.toString(),
          organisationId: invite.organisationId,
          email: invite.email,
          role: invite.role,
          token: invite.token,
          status: invite.status,
          invitedByName: invite.invitedByName,
          expiresAt: invite.expiresAt.toISOString(),
          createdAt: invite.createdAt.toISOString(),
        },
        inviteLink,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/organisations/invite error:", error);
    return NextResponse.json({ error: "Failed to send invitation" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connectDB();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Invite ID is required" }, { status: 400 });
    }
    await OrganizationInviteModel.findByIdAndDelete(id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/organisations/invite error:", error);
    return NextResponse.json({ error: "Failed to revoke invitation" }, { status: 500 });
  }
}
