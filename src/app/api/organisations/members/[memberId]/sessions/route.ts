import { connectDB } from "@/lib/db";
import { UserModel } from "@/models/User.model";
import { NextRequest, NextResponse } from "next/server";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { getSessionFromCookies } from "@/lib/auth-session";
import { OrganisationService } from "@/services/organisation.service";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { listActiveSessions, revokeAllSessions, revokeSessionByFamily } from "@/lib/auth-refresh";

async function resolveTargetUserId(member: {
  _id: unknown;
  userId?: unknown;
  email?: string;
}): Promise<string | null> {
  const storedUserId =
    member.userId !== undefined && member.userId !== null
      ? String(member.userId).trim()
      : "";
  const email = member.email?.trim().toLowerCase() || "";

  if (storedUserId) {
    return storedUserId;
  }

  if (!email) return null;
  const user = await UserModel.findOne({ email }).select("_id").lean();
  if (!user?._id) return null;
  const resolvedId = String(user._id);
  // Lazily backfill userId on legacy member rows
  void OrganizationMemberModel.updateOne(
    { _id: String(member._id), $or: [{ userId: { $exists: false } }, { userId: "" }, { userId: null }] },
    { $set: { userId: resolvedId } }
  ).catch(() => {});
  return resolvedId;
}

async function resolveFallbackUserIdByEmail(email?: string): Promise<string | null> {
  const normalized = email?.trim().toLowerCase();
  if (!normalized) return null;
  const user = await UserModel.findOne({ email: normalized }).select("_id").lean();
  return user?._id ? String(user._id) : null;
}

/**
 * GET /api/organisations/members/:memberId/sessions?organisationId=...
 * Returns all active devices & rich session metadata for a specific organisation member.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ memberId: string }> }
) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { memberId } = await context.params;
    const organisationId =
      request.nextUrl.searchParams.get("organisationId")?.trim() || "";

    if (!memberId || !organisationId) {
      return NextResponse.json(
        { error: "memberId and organisationId are required" },
        { status: 400 }
      );
    }

    const { permissions } = await OrganisationService.getUserPermissions(
      organisationId,
      session.userId,
      session.email
    );
    if (!permissions.includes(PERMISSIONS.MEMBERS_SESSIONS_VIEW)) {
      return NextResponse.json(
        { error: "Forbidden: View member active devices permission required" },
        { status: 403 }
      );
    }

    const member = await OrganizationMemberModel.findOne({
      _id: memberId,
      organisationId,
    })
      .select("_id userId name email")
      .lean();

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    let targetUserId = await resolveTargetUserId(member);
    if (!targetUserId) {
      return NextResponse.json({
        success: true,
        sessions: [],
        count: 0,
      });
    }

    let sessions = await listActiveSessions(
      targetUserId,
      session.userId === targetUserId ? session.sid : undefined
    );

    if (sessions.length === 0 && member.email) {
      const emailUserId = await resolveFallbackUserIdByEmail(member.email);
      if (emailUserId && emailUserId !== targetUserId) {
        targetUserId = emailUserId;
        sessions = await listActiveSessions(
          targetUserId,
          session.userId === targetUserId ? session.sid : undefined
        );
      }
    }

    return NextResponse.json({
      success: true,
      sessions,
      count: sessions.length,
    });
  } catch (error) {
    console.error("GET /api/organisations/members/[memberId]/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to load member sessions" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/organisations/members/:memberId/sessions?organisationId=...&sessionId=...&all=true
 * Force-logs out a member from one specific device or all active devices.
 */
export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ memberId: string }> }
) {
  try {
    await connectDB();
    const session = await getSessionFromCookies();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { memberId } = await context.params;
    const organisationId =
      request.nextUrl.searchParams.get("organisationId")?.trim() || "";
    const sessionId =
      request.nextUrl.searchParams.get("sessionId")?.trim() || "";
    const revokeAll = request.nextUrl.searchParams.get("all") === "true";

    if (!memberId || !organisationId || (!revokeAll && !sessionId)) {
      return NextResponse.json(
        { error: "memberId, organisationId, and sessionId (or all=true) are required" },
        { status: 400 }
      );
    }

    const { permissions } = await OrganisationService.getUserPermissions(
      organisationId,
      session.userId,
      session.email
    );
    if (!permissions.includes(PERMISSIONS.MEMBERS_SESSIONS_REVOKE)) {
      return NextResponse.json(
        { error: "Forbidden: Force logout member devices permission required" },
        { status: 403 }
      );
    }

    const member = await OrganizationMemberModel.findOne({
      _id: memberId,
      organisationId,
    })
      .select("_id userId email")
      .lean();

    if (!member) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    const targetUserId = await resolveTargetUserId(member);
    if (!targetUserId) {
      return NextResponse.json({ error: "Member user not found" }, { status: 404 });
    }

    const revokedCount = revokeAll
      ? await revokeAllSessions(targetUserId)
      : await revokeSessionByFamily(targetUserId, sessionId);

    return NextResponse.json({
      success: true,
      revokedCount,
    });
  } catch (error) {
    console.error("DELETE /api/organisations/members/[memberId]/sessions error:", error);
    return NextResponse.json(
      { error: "Failed to revoke member session" },
      { status: 500 }
    );
  }
}
