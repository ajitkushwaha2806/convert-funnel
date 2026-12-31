import { connectDB } from "@/lib/db";
import { RoleModel, type IRoleDocument } from "@/models/Role.model";
import { OrganizationMemberModel } from "@/models/OrganizationMember.model";
import { ALL_PERMISSIONS, DEFAULT_ROLE_DEFINITIONS, PERMISSIONS, SYSTEM_ROLE_KEYS, normalizeRoleKey, toLegacyBaseAccess } from "@/constants/rbac.constants";

export interface RoleDTO {
  id: string;
  organisationId: string;
  key: string;
  name: string;
  description: string;
  permissions: string[];
  baseAccess: "Admin" | "Member";
  isSystem: boolean;
  memberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateRoleInput {
  name: string;
  key?: string;
  description?: string;
  permissions?: string[];
}

export interface UpdateRoleInput {
  name?: string;
  description?: string;
  permissions?: string[];
}

const VALID_PERMISSION_SET = new Set<string>(ALL_PERMISSIONS);

function sanitizePermissions(permissions?: string[]): string[] {
  if (!Array.isArray(permissions)) return [];
  return Array.from(
    new Set(permissions.filter((p) => VALID_PERMISSION_SET.has(p)))
  );
}

export class RbacService {
  static async ensureDefaultRoles(organisationId: string): Promise<void> {
    await connectDB();
    const existing = await RoleModel.find({ organisationId })
      .select("key")
      .lean();
    const existingKeys = new Set(existing.map((r) => r.key));

    const missing = DEFAULT_ROLE_DEFINITIONS.filter(
      (def) => !existingKeys.has(def.key)
    );
    if (missing.length === 0) return;

    await RoleModel.insertMany(
      missing.map((def) => ({
        organisationId,
        key: def.key,
        name: def.name,
        description: def.description,
        permissions: def.permissions,
        baseAccess: def.baseAccess,
        isSystem: def.isSystem,
      })),
      { ordered: false }
    ).catch(() => {
      // Ignore duplicate key races on concurrent first requests
    });
  }

  static mapRoleDoc(doc: IRoleDocument, memberCount = 0): RoleDTO {
    return {
      id: doc._id.toString(),
      organisationId: doc.organisationId,
      key: doc.key,
      name: doc.name,
      description: doc.description || "",
      permissions: Array.isArray(doc.permissions) ? doc.permissions : [],
      baseAccess: doc.baseAccess === "Admin" ? "Admin" : "Member",
      isSystem: Boolean(doc.isSystem),
      memberCount,
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : String(doc.createdAt || ""),
      updatedAt:
        doc.updatedAt instanceof Date
          ? doc.updatedAt.toISOString()
          : String(doc.updatedAt || ""),
    };
  }

  static async listRoles(organisationId: string): Promise<RoleDTO[]> {
    await this.ensureDefaultRoles(organisationId);

    const [roles, members] = await Promise.all([
      RoleModel.find({ organisationId })
        .sort({ isSystem: -1, createdAt: 1 })
        .lean(),
      OrganizationMemberModel.find({ organisationId })
        .select("role")
        .lean(),
    ]);

    const countByRoleKey = new Map<string, number>();
    for (const member of members) {
      const normalized = normalizeRoleKey(member.role);
      countByRoleKey.set(normalized, (countByRoleKey.get(normalized) ?? 0) + 1);
    }

    return roles.map((doc) =>
      this.mapRoleDoc(
        doc as unknown as IRoleDocument,
        countByRoleKey.get(doc.key) ?? 0
      )
    );
  }

  static async createRole(
    organisationId: string,
    input: CreateRoleInput
  ): Promise<RoleDTO> {
    await this.ensureDefaultRoles(organisationId);

    const name = String(input.name || "").trim();
    if (!name) {
      throw new Error("Role name is required");
    }

    const rawKey = input.key?.trim() || name;
    const key = normalizeRoleKey(rawKey).replace(/[^A-Z0-9_]/g, "");
    if (!key) {
      throw new Error("Valid role key is required");
    }

    const exists = await RoleModel.exists({ organisationId, key });
    if (exists) {
      throw new Error(`Role "${key}" already exists`);
    }

    const permissions = sanitizePermissions(input.permissions);
    const created = await RoleModel.create({
      organisationId,
      key,
      name,
      description: String(input.description || "").trim(),
      permissions,
      baseAccess: toLegacyBaseAccess(key),
      isSystem: false,
    });

    return this.mapRoleDoc(created, 0);
  }

  static async updateRole(
    roleId: string,
    input: UpdateRoleInput
  ): Promise<RoleDTO | null> {
    await connectDB();
    const role = await RoleModel.findById(roleId);
    if (!role) return null;

    if (typeof input.name === "string" && input.name.trim()) {
      role.name = input.name.trim();
    }
    if (typeof input.description === "string") {
      role.description = input.description.trim();
    }
    if (Array.isArray(input.permissions)) {
      const nextPermissions = sanitizePermissions(input.permissions);
      // Prevent ADMIN role from losing access to manage roles
      if (
        role.key === SYSTEM_ROLE_KEYS.ADMIN &&
        !nextPermissions.includes(PERMISSIONS.ROLES_MANAGE)
      ) {
        nextPermissions.push(PERMISSIONS.ROLES_MANAGE);
      }
      role.permissions = nextPermissions;
    }

    await role.save();
    const memberCount = await OrganizationMemberModel.countDocuments({
      organisationId: role.organisationId,
      role: { $in: [role.key, role.key === SYSTEM_ROLE_KEYS.ADMIN ? "Admin" : ""] },
    });

    return this.mapRoleDoc(role, memberCount);
  }

  static async deleteRole(roleId: string): Promise<{ deleted: boolean; error?: string }> {
    await connectDB();
    const role = await RoleModel.findById(roleId);
    if (!role) {
      return { deleted: false, error: "Role not found" };
    }
    if (role.isSystem) {
      return { deleted: false, error: "Default system roles cannot be deleted" };
    }

    const members = await OrganizationMemberModel.find({
      organisationId: role.organisationId,
    })
      .select("role")
      .lean();
    const inUse = members.some((m) => normalizeRoleKey(m.role) === role.key);
    if (inUse) {
      return {
        deleted: false,
        error: "Reassign members using this role before deleting it",
      };
    }

    await RoleModel.findByIdAndDelete(roleId);
    return { deleted: true };
  }

  static async getRoleInfo(
    organisationId: string,
    roleKey?: string | null
  ): Promise<{ name: string; permissions: string[] }> {
    await this.ensureDefaultRoles(organisationId);
    const normalized = normalizeRoleKey(roleKey);
    const role = await RoleModel.findOne({
      organisationId,
      key: normalized,
    })
      .select("name permissions")
      .lean();

    if (role) {
      return {
        name: role.name || normalized,
        permissions: Array.isArray(role.permissions) ? role.permissions : [],
      };
    }

    const fallback = DEFAULT_ROLE_DEFINITIONS.find(
      (def) => def.key === normalized
    );
    return {
      name: fallback?.name || normalized,
      permissions: fallback ? [...fallback.permissions] : [],
    };
  }

  static async getPermissionsForRole(
    organisationId: string,
    roleKey?: string | null
  ): Promise<string[]> {
    const info = await this.getRoleInfo(organisationId, roleKey);
    return info.permissions;
  }

  static async isValidRoleKey(
    organisationId: string,
    roleKey: string
  ): Promise<boolean> {
    await this.ensureDefaultRoles(organisationId);
    const normalized = normalizeRoleKey(roleKey);
    const exists = await RoleModel.exists({ organisationId, key: normalized });
    return Boolean(exists);
  }
}
