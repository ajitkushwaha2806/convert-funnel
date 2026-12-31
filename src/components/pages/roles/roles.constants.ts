export const ROLES_QUERY_KEYS = {
  all: ["roles"] as const,
  byOrg: (organisationId?: string) =>
    [...ROLES_QUERY_KEYS.all, organisationId ?? "none"] as const,
} as const;

export const ROLES_COPY = {
  PAGE_TITLE: "Roles & Permissions",
  PAGE_SUBTITLE:
    "Create custom roles and control which permissions each role has",
  NEW_ROLE_BUTTON: "New Role",
  SAVE_PERMISSIONS: "Save Permissions",
  SAVING: "Saving...",
  DELETE_ROLE: "Delete Role",
  SYSTEM_ROLE_BADGE: "Default",
  CUSTOM_ROLE_BADGE: "Custom",
  MEMBERS_UNIT: "members",
  MEMBER_UNIT: "member",
  LOADING_ROLES: "Loading roles...",
  EMPTY_ROLES: "No roles configured for this organisation.",
  NO_PERMISSION_NOTICE:
    "You do not have permission to manage roles in this organisation.",
  CREATE_DIALOG_TITLE: "Create New Role",
  CREATE_DIALOG_SUBTITLE:
    "Define a new role key, display name, and select its permissions.",
  ROLE_NAME_LABEL: "Role Name",
  ROLE_NAME_PLACEHOLDER: "e.g. Quality Analyst",
  ROLE_DESC_LABEL: "Description",
  ROLE_DESC_PLACEHOLDER: "Briefly describe what this role can do",
  CREATE_SUBMIT: "Create Role",
  CREATING: "Creating...",
  CANCEL: "Cancel",
} as const;

export const ROLES_MESSAGES = {
  ROLE_CREATED: "Role created",
  ROLE_UPDATED: "Permissions saved",
  ROLE_DELETED: "Role deleted",
  ACTION_FAILED: "Action failed",
} as const;

export const ROLES_FORMATTERS = {
  permissionRatio: (enabled: number, total: number) => `${enabled}/${total}`,
  memberLabel: (count: number) =>
    count === 1 ? ROLES_COPY.MEMBER_UNIT : ROLES_COPY.MEMBERS_UNIT,
} as const;

export const ROLE_TAB_COLORS = [
  "bg-indigo-600",
  "bg-amber-500",
  "bg-sky-500",
  "bg-emerald-600",
  "bg-purple-600",
  "bg-rose-500",
] as const;

export const ROLES_STATUS_TIMEOUT_MS = 2500;
