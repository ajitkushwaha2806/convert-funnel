import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { OrganisationModel, IOrganisationDocument } from "@/models/Organisation.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { OrganizationInviteModel } from "@/models/OrganizationInvite.model";
import { LeadModel } from "@/models/Lead.model";
import { ChallengeModel } from "@/models/Challenge.model";
import { RbacService } from "@/services/rbac.service";
import { ALL_PERMISSIONS, SYSTEM_ROLE_KEYS, normalizeRoleKey, toLegacyBaseAccess } from "@/constants/rbac.constants";
import {
  CreateOrganisationInput,
  Organisation,
  UpdateOrganisationInput,
} from "@/components/generic/organisation/organisation.types";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "") || "org"
  );
}

export class OrganisationService {
  private static mapDoc(
    doc: IOrganisationDocument | Record<string, unknown>,
    role?: "Admin" | "Member",
    roleKey?: string,
    roleName?: string,
    permissions?: string[]
  ): Organisation {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const d = doc as any;
    return {
      id: d._id.toString(),
      ownerId: d.ownerId,
      name: d.name,
      slug: d.slug,
      logo: d.logo || "/logo.png",
      email: d.email || "",
      phone: d.phone || "",
      website: d.website || "",
      address: d.address || "",
      isDefault: !!d.isDefault,
      autoTriggerPaymentLinkOnDiscussion: !!d.autoTriggerPaymentLinkOnDiscussion,
      followUpMissedAction:
        d.followUpMissedAction === "return_to_godown"
          ? "return_to_godown"
          : "wait_for_owner",
      followUpGraceMinutes:
        typeof d.followUpGraceMinutes === "number" ? d.followUpGraceMinutes : 120,
      role,
      roleKey,
      roleName,
      permissions,
      createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
      updatedAt: d.updatedAt ? new Date(d.updatedAt).toISOString() : new Date().toISOString(),
    };
  }

  /**
   * Ensures at least one default organisation exists for unauthenticated/legacy callers.
   */
  static async ensureDefaultOrganisation(): Promise<Organisation> {
    await connectDB();
    let defaultOrg = await OrganisationModel.findOne({ isDefault: true }).lean();
    if (!defaultOrg) {
      defaultOrg = await OrganisationModel.findOne().sort({ createdAt: 1 }).lean();
    }

    if (!defaultOrg) {
      const created = await OrganisationModel.create({
        name: "Leadio Agency",
        slug: "leadio-agency",
        logo: "/logo.png",
        isDefault: true,
      });
      defaultOrg = created.toObject();
    }

    const defaultId = defaultOrg._id.toString();

    await Promise.all([
      LeadModel.updateMany(
        {
          $or: [
            { organisationId: { $exists: false } },
            { organisationId: null },
            { organisationId: "" },
          ],
        },
        { $set: { organisationId: defaultId } }
      ),
      ChallengeModel.updateMany(
        {
          $or: [
            { organisationId: { $exists: false } },
            { organisationId: null },
            { organisationId: "" },
          ],
        },
        { $set: { organisationId: defaultId } }
      ),
    ]);

    return this.mapDoc(defaultOrg);
  }

  static async listOrganisations(userId?: string, email?: string): Promise<Organisation[]> {
    await connectDB();
    const cleanEmail = email?.trim().toLowerCase();

    if (userId || cleanEmail) {
      const memberFilter: Record<string, unknown>[] = [];
      if (userId) memberFilter.push({ userId });
      if (cleanEmail) memberFilter.push({ email: cleanEmail });

      const memberships = await OrganizationMemberModel.find({
        status: "Active",
        $or: memberFilter,
      })
        .select("organisationId role")
        .lean();

      const roleKeyByOrgId = new Map<string, string>();
      for (const m of memberships) {
        if (m.organisationId) {
          roleKeyByOrgId.set(m.organisationId, normalizeRoleKey(m.role));
        }
      }

      const memberOrgIds = memberships
        .map((m) => m.organisationId)
        .filter((id): id is string => Boolean(id) && mongoose.Types.ObjectId.isValid(id))
        .map((id) => new mongoose.Types.ObjectId(id));

      const orgOr: Record<string, unknown>[] = [];
      if (userId) orgOr.push({ ownerId: userId });
      if (memberOrgIds.length > 0) orgOr.push({ _id: { $in: memberOrgIds } });

      if (orgOr.length === 0) return [];

      const docs = await OrganisationModel.find({ $or: orgOr })
        .sort({ isDefault: -1, createdAt: 1 })
        .lean();
      return Promise.all(
        docs.map(async (d) => {
          const orgId = d._id.toString();
          const roleKey =
            userId && d.ownerId === userId
              ? SYSTEM_ROLE_KEYS.ADMIN
              : roleKeyByOrgId.get(orgId) || SYSTEM_ROLE_KEYS.SALES_EXECUTIVE;
          const role = toLegacyBaseAccess(roleKey);
          const roleInfo = await RbacService.getRoleInfo(orgId, roleKey);
          return this.mapDoc(
            d,
            role,
            roleKey,
            roleInfo.name,
            roleInfo.permissions
          );
        })
      );
    }

    await this.ensureDefaultOrganisation();
    const docs = await OrganisationModel.find().sort({ isDefault: -1, createdAt: 1 }).lean();
    return docs.map((d) =>
      this.mapDoc(
        d,
        "Admin",
        SYSTEM_ROLE_KEYS.ADMIN,
        "Admin",
        [...ALL_PERMISSIONS]
      )
    );
  }

  static async getUserRoleInOrganisation(
    organisationId: string,
    userId?: string,
    email?: string
  ): Promise<"Admin" | "Member" | null> {
    await connectDB();
    if (!mongoose.Types.ObjectId.isValid(organisationId)) return null;

    const org = await OrganisationModel.findById(organisationId)
      .select("ownerId")
      .lean();
    if (!org) return null;
    if (userId && org.ownerId === userId) return "Admin";

    const cleanEmail = email?.trim().toLowerCase();
    const memberFilter: Record<string, unknown>[] = [];
    if (userId) memberFilter.push({ userId });
    if (cleanEmail) memberFilter.push({ email: cleanEmail });
    if (memberFilter.length === 0) return null;

    const member = await OrganizationMemberModel.findOne({
      organisationId,
      status: "Active",
      $or: memberFilter,
    })
      .select("role")
      .lean();

    if (!member) return null;
    return toLegacyBaseAccess(member.role);
  }

  static async getUserPermissions(
    organisationId: string,
    userId?: string,
    email?: string
  ): Promise<{ roleKey: string | null; permissions: string[] }> {
    await connectDB();
    if (!mongoose.Types.ObjectId.isValid(organisationId)) {
      return { roleKey: null, permissions: [] };
    }

    const org = await OrganisationModel.findById(organisationId)
      .select("ownerId")
      .lean();
    if (!org) return { roleKey: null, permissions: [] };
    if (userId && org.ownerId === userId) {
      const permissions = await RbacService.getPermissionsForRole(
        organisationId,
        SYSTEM_ROLE_KEYS.ADMIN
      );
      return { roleKey: SYSTEM_ROLE_KEYS.ADMIN, permissions };
    }

    const cleanEmail = email?.trim().toLowerCase();
    const memberFilter: Record<string, unknown>[] = [];
    if (userId) memberFilter.push({ userId });
    if (cleanEmail) memberFilter.push({ email: cleanEmail });
    if (memberFilter.length === 0) return { roleKey: null, permissions: [] };

    const member = await OrganizationMemberModel.findOne({
      organisationId,
      status: "Active",
      $or: memberFilter,
    })
      .select("role")
      .lean();

    if (!member) return { roleKey: null, permissions: [] };
    const roleKey = normalizeRoleKey(member.role);
    const permissions = await RbacService.getPermissionsForRole(
      organisationId,
      roleKey
    );
    return { roleKey, permissions };
  }

  /**
   * Returns false if the user belongs to organisation(s) but ALL memberships are Inactive
   * (and they do not own any organisation).
   */
  static async canUserLogin(email: string, userId?: string): Promise<boolean> {
    await connectDB();
    const cleanEmail = email.trim().toLowerCase();

    if (userId) {
      const ownsOrg = await OrganisationModel.exists({ ownerId: userId });
      if (ownsOrg) return true;
    }

    const memberships = await OrganizationMemberModel.find({
      $or: [
        ...(userId ? [{ userId }] : []),
        { email: cleanEmail },
      ],
    })
      .select("status")
      .lean();

    if (memberships.length === 0) return true;
    return memberships.some((m) => m.status === "Active");
  }

  static async getOrganisationById(id: string): Promise<Organisation | null> {
    await connectDB();
    const doc = await OrganisationModel.findById(id).lean();
    return doc ? this.mapDoc(doc) : null;
  }

  static async createOrganisation(input: CreateOrganisationInput): Promise<Organisation> {
    await connectDB();
    const name = input.name.trim();
    const baseSlug = slugify(name);
    let slug = baseSlug;
    let counter = 1;

    while (await OrganisationModel.exists({ slug })) {
      slug = `${baseSlug}-${counter++}`;
    }

    const created = await OrganisationModel.create({
      ownerId: input.ownerId,
      name,
      slug,
      logo: input.logo?.trim() || "/logo.png",
      email: input.email?.trim().toLowerCase() || "",
      phone: input.phone?.trim() || "",
      website: input.website?.trim() || "",
      address: input.address?.trim() || "",
      isDefault: false,
    });

    return this.mapDoc(created);
  }

  static async updateOrganisation(
    id: string,
    input: UpdateOrganisationInput
  ): Promise<Organisation | null> {
    await connectDB();
    const org = await OrganisationModel.findById(id);
    if (!org) return null;

    if (input.name !== undefined && input.name.trim()) {
      org.name = input.name.trim();
    }
    if (input.logo !== undefined) {
      org.logo = input.logo.trim() || "/logo.png";
    }
    if (input.email !== undefined) org.email = input.email.trim().toLowerCase();
    if (input.phone !== undefined) org.phone = input.phone.trim();
    if (input.website !== undefined) org.website = input.website.trim();
    if (input.address !== undefined) org.address = input.address.trim();
    if (input.autoTriggerPaymentLinkOnDiscussion !== undefined) {
      org.autoTriggerPaymentLinkOnDiscussion = Boolean(
        input.autoTriggerPaymentLinkOnDiscussion
      );
    }
    if (
      input.followUpMissedAction === "wait_for_owner" ||
      input.followUpMissedAction === "return_to_godown"
    ) {
      org.followUpMissedAction = input.followUpMissedAction;
    }
    if (input.followUpGraceMinutes !== undefined) {
      org.followUpGraceMinutes = Math.max(0, Number(input.followUpGraceMinutes) || 0);
    }

    await org.save();
    return this.mapDoc(org);
  }

  static async deleteOrganisation(id: string): Promise<{ deleted: boolean; error?: string }> {
    await connectDB();
    const count = await OrganisationModel.countDocuments();
    if (count <= 1) {
      return { deleted: false, error: "Cannot delete the last remaining organisation." };
    }

    const org = await OrganisationModel.findById(id);
    if (!org) {
      return { deleted: false, error: "Organisation not found." };
    }

    await Promise.all([
      LeadModel.deleteMany({ organisationId: id }),
      ChallengeModel.deleteMany({ organisationId: id }),
      OrganisationModel.findByIdAndDelete(id),
    ]);

    if (org.isDefault) {
      const next = await OrganisationModel.findOne().sort({ createdAt: 1 });
      if (next) {
        next.isDefault = true;
        await next.save();
      }
    }

    return { deleted: true };
  }

  /**
   * Accept pending organisation invitations for a user upon sign-up or sign-in.
   * Marks matching OrganizationInvite docs as "Accepted" and ensures an Active OrganizationMember exists.
   */
  static async acceptInvitationsForUser(params: {
    email: string;
    userId: string;
    name?: string;
    inviteToken?: string;
  }): Promise<number> {
    await connectDB();
    const cleanEmail = params.email.trim().toLowerCase();
    if (!cleanEmail) return 0;

    const now = new Date();
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const orConds: any[] = [{ email: cleanEmail }];
    if (params.inviteToken && params.inviteToken.trim()) {
      orConds.push({ token: params.inviteToken.trim() });
    }

    const pendingInvites = await OrganizationInviteModel.find({
      status: "Pending",
      expiresAt: { $gt: now },
      $or: orConds,
    });

    let acceptedCount = 0;
    for (const inv of pendingInvites) {
      // If a token was passed for a different email, only accept if email matches
      if (inv.email.toLowerCase() !== cleanEmail) continue;

      const existingMember = await OrganizationMemberModel.findOne({
        organisationId: inv.organisationId,
        email: cleanEmail,
      });

      if (!existingMember) {
        await OrganizationMemberModel.create({
          organisationId: inv.organisationId,
          userId: params.userId,
          name: params.name?.trim() || cleanEmail.split("@")[0],
          email: cleanEmail,
          role: inv.role === "Admin" ? "Admin" : "Member",
          status: "Active",
          joinedAt: now,
        });
      } else {
        existingMember.userId = params.userId;
        if (params.name?.trim() && !existingMember.name) {
          existingMember.name = params.name.trim();
        }
        if (existingMember.status !== "Active") {
          existingMember.status = "Active";
        }
        await existingMember.save();
      }

      inv.status = "Accepted";
      await inv.save();
      acceptedCount++;
    }

    return acceptedCount;
  }
}
