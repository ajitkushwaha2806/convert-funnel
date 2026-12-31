import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import type { PermissionGroupDefinition } from "@/constants/rbac.constants";
import type { CreateRoleInput, RoleDTO, UpdateRoleInput } from "@/services/rbac.service";

export const ROLES_ENDPOINTS = {
  LIST_CREATE: "/api/roles",
  byId: (roleId: string) => `/api/roles/${roleId}`,
} as const;

export interface RolesListResponse {
  roles: RoleDTO[];
  permissionGroups: PermissionGroupDefinition[];
}

export const RolesService = {
  async listRoles(organisationId: string): Promise<RolesListResponse> {
    return apiGet<RolesListResponse>(ROLES_ENDPOINTS.LIST_CREATE, {
      params: { organisationId },
    });
  },

  async createRole(
    organisationId: string,
    payload: CreateRoleInput
  ): Promise<RoleDTO> {
    const data = await apiPost<{ role: RoleDTO }>(ROLES_ENDPOINTS.LIST_CREATE, {
      organisationId,
      ...payload,
    });
    return data.role;
  },

  async updateRole(roleId: string, payload: UpdateRoleInput): Promise<RoleDTO> {
    const data = await apiPatch<{ role: RoleDTO }>(
      ROLES_ENDPOINTS.byId(roleId),
      payload
    );
    return data.role;
  },

  async deleteRole(roleId: string): Promise<void> {
    await apiDelete(ROLES_ENDPOINTS.byId(roleId));
  },
};
