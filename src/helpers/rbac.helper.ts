import type { Organisation } from "@/components/generic/organisation/organisation.types";
import type { PermissionKey } from "@/constants/rbac.constants";

export function hasPermission(
  org: Organisation | null | undefined,
  permission: PermissionKey
): boolean {
  if (!org) return false;
  if (Array.isArray(org.permissions)) {
    return org.permissions.includes(permission);
  }
  return org.role !== "Member";
}

export function hasAnyPermission(
  org: Organisation | null | undefined,
  permissions: PermissionKey[]
): boolean {
  return permissions.some((permission) => hasPermission(org, permission));
}
