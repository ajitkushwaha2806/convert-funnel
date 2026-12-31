import type { PermissionGroupDefinition } from "@/constants/rbac.constants";

export interface RolesStatusMessage {
  type: "success" | "error";
  text: string;
}

export interface RolePermissionsCardProps {
  isAdminBaseRole: boolean;
  draftPermissions: string[];
  permissionGroups: PermissionGroupDefinition[];
  isSaving: boolean;
  onTogglePermission: (permissionKey: string, enabled: boolean) => void;
}

export interface CreateRoleDialogProps {
  open: boolean;
  isCreating: boolean;
  permissionGroups: PermissionGroupDefinition[];
  onClose: () => void;
  onCreate: (input: {
    name: string;
    description: string;
    permissions: string[];
  }) => Promise<void>;
}
