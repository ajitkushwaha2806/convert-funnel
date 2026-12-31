import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { OrganizationInviteModel } from "@/models/OrganizationInvite.model";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { RbacService } from "@/services/rbac.service";
import { PERMISSIONS, SYSTEM_ROLE_KEYS, normalizeRoleKey } from "@/constants/rbac.constants";

export async function GET(request: NextRequest) {
  try {
    await connectDB();
    const organisationId = request.nextUrl.searchParams.get("organisationId");
    if (!organisationId) {
      return NextResponse.json({ error: "organisationId is required" }, { status: 400 });
    }

    const assignableOnly = request.nextUrl.searchParams.get("assignable") === "true";

    const session = await getSessionFromCookies();
    if (session) {
      const caller = await OrganisationService.getUserPermissions(
        organisationId,
        session.userId,
        session.email
      );
      if (
        !caller.roleKey ||
        (!assignableOnly && !caller.permissions.includes(PERMISSIONS.MEMBERS_VIEW))
      ) {
        return NextResponse.json(
          { error: "Forbidden: Members view permission required" },
          { status: 403 }
        );
      }
    }

    // Ensure current signed-in user is seeded as Admin if org has no members yet
    const existingCount = await OrganizationMemberModel.countDocuments({ organisationId });
    if (existingCount === 0 && session?.email) {
      await OrganizationMemberModel.create({
        organisationId,
        userId: session.userId,
        name: session.name || session.email.split("@")[0],
        email: session.email,
        role: "Admin",
        status: "Active",
        joinedAt: new Date(),
      });
    }

    const [members, invites] = await Promise.all([
      OrganizationMemberModel.find({ organisationId }).sort({ joinedAt: -1 }).lean(),
      OrganizationInviteModel.find({ organisationId }).sort({ createdAt: -1 }).lean(),
    ]);

    // Backfill missing avatars from the user's other org memberships using userId
    const missingAvatarUserIds = Array.from(
      new Set(
        members
          .filter((m) => !m.avatar && m.userId)
          .map((m) => String(m.userId))
      )
    );
    const fallbackAvatarByUserId = new Map<string, string>();
    if (missingAvatarUserIds.length > 0) {
      const otherDocs = await OrganizationMemberModel.find({
        userId: { $in: missingAvatarUserIds },
        avatar: { $exists: true, $nin: [null, ""] },
      })
        .select("userId avatar")
        .lean();
      for (const od of otherDocs) {
        if (od.userId && od.avatar && !fallbackAvatarByUserId.has(String(od.userId))) {
          fallbackAvatarByUserId.set(String(od.userId), od.avatar);
        }
      }
    }

    const mappedMembers = members.map((m) => ({
      id: m._id.toString(),
      userId: m.userId ? String(m.userId) : "",
      organisationId: m.organisationId,
      name: m.name,
      email: m.email,
      role: m.role,
      status: m.status,
      avatar: m.avatar || (m.userId ? fallbackAvatarByUserId.get(String(m.userId)) : "") || "",
      joinedAt: m.joinedAt ? new Date(m.joinedAt).toISOString() : new Date().toISOString(),
    }));

    const mappedInvites = invites.map((inv) => ({
      id: inv._id.toString(),
      organisationId: inv.organisationId,
      email: inv.email,
      role: inv.role,
      token: inv.token,
      status: inv.status,
      invitedByName: inv.invitedByName,
      expiresAt: inv.expiresAt ? new Date(inv.expiresAt).toISOString() : new Date().toISOString(),
      createdAt: inv.createdAt ? new Date(inv.createdAt).toISOString() : new Date().toISOString(),
    }));

    const adminsCount = mappedMembers.filter((m) => m.role === "Admin").length;
    const pendingInvitesCount = mappedInvites.filter((i) => i.status === "Pending").length;

    return NextResponse.json({
      members: mappedMembers,
      invites: mappedInvites,
      stats: {
        totalMembers: mappedMembers.length,
        adminsCount,
        pendingInvitesCount,
        totalInvitesCount: mappedInvites.length,
      },
    });
  } catch (error) {
    console.error("GET /api/organisations/members error:", error);
    return NextResponse.json({ error: "Failed to load members" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    await connectDB();
    const body = await request.json();
    const { id, role, status } = body;

    if (!id) {
      return NextResponse.json({ error: "Member ID is required" }, { status: 400 });
    }

    const member = await OrganizationMemberModel.findById(id);
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const isChangingRole = typeof role === "string" && Boolean(role.trim());
    const isChangingStatus = status === "Active" || status === "Inactive";

    const session = await getSessionFromCookies();
    if (session) {
      const caller = await OrganisationService.getUserPermissions(
        member.organisationId,
        session.userId,
        session.email
      );
      const hasRolePerm =
        !isChangingRole ||
        caller.permissions.includes(PERMISSIONS.MEMBERS_ASSIGN_ROLE);
      const hasStatusPerm =
        !isChangingStatus ||
        caller.permissions.includes(PERMISSIONS.MEMBERS_TOGGLE_STATUS);
      const hasGeneralPerm =
        isChangingRole ||
        isChangingStatus ||
        caller.permissions.includes(PERMISSIONS.MEMBERS_MANAGE);

      if (!hasRolePerm || !hasStatusPerm || !hasGeneralPerm) {
        return NextResponse.json(
          { error: "Forbidden: Insufficient permissions" },
          { status: 403 }
        );
      }
    }

    if (typeof role === "string" && role.trim()) {
      const nextRoleKey = normalizeRoleKey(role);
      const valid = await RbacService.isValidRoleKey(
        member.organisationId,
        nextRoleKey
      );
      if (!valid) {
        return NextResponse.json(
          { error: `Invalid role: ${role}` },
          { status: 400 }
        );
      }

      const currentRoleKey = normalizeRoleKey(member.role);
      if (
        currentRoleKey === SYSTEM_ROLE_KEYS.ADMIN &&
        nextRoleKey !== SYSTEM_ROLE_KEYS.ADMIN
      ) {
        const adminCount = await OrganizationMemberModel.countDocuments({
          organisationId: member.organisationId,
          role: { $in: ["Admin", "ADMIN"] },
        });
        if (adminCount <= 1) {
          return NextResponse.json(
            { error: "Organisation must have at least one Admin." },
            { status: 400 }
          );
        }
      }
      member.role = nextRoleKey;
    }

    if (status === "Active" || status === "Inactive") {
      member.status = status;
    }

    await member.save();

    return NextResponse.json({
      id: member._id.toString(),
      organisationId: member.organisationId,
      name: member.name,
      email: member.email,
      role: member.role,
      status: member.status,
      joinedAt: member.joinedAt.toISOString(),
    });
  } catch (error) {
    console.error("PATCH /api/organisations/members error:", error);
    return NextResponse.json({ error: "Failed to update member" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    await connectDB();
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Member ID is required" }, { status: 400 });
    }

    const member = await OrganizationMemberModel.findById(id);
    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const session = await getSessionFromCookies();
    if (session) {
      const caller = await OrganisationService.getUserPermissions(
        member.organisationId,
        session.userId,
        session.email
      );
      if (!caller.permissions.includes(PERMISSIONS.MEMBERS_MANAGE)) {
        return NextResponse.json(
          { error: "Forbidden: Members management permission required" },
          { status: 403 }
        );
      }
    }

    if (normalizeRoleKey(member.role) === SYSTEM_ROLE_KEYS.ADMIN) {
      const adminCount = await OrganizationMemberModel.countDocuments({
        organisationId: member.organisationId,
        role: { $in: ["Admin", "ADMIN"] },
      });
      if (adminCount <= 1) {
        return NextResponse.json(
          { error: "Cannot remove the last Admin from the organisation." },
          { status: 400 }
        );
      }
    }

    await OrganizationMemberModel.findByIdAndDelete(id);
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("DELETE /api/organisations/members error:", error);
    return NextResponse.json({ error: "Failed to remove member" }, { status: 500 });
  }
}
