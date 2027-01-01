export const PERMISSIONS = {
  LEADS_VIEW_OWN: "leads.view_own",
  LEADS_VIEW_ALL: "leads.view_all",
  LEADS_CREATE: "leads.create",
  LEADS_EDIT: "leads.edit",
  LEADS_ASSIGN: "leads.assign",
  LEADS_DELETE: "leads.delete",
  DIALER_USE: "dialer.use",
  RECORDINGS_VIEW: "recordings.view",
  DISTRIBUTION_MANAGE: "distribution.manage",
  REPORTING_VIEW: "reporting.view",
  PAYMENTS_VIEW: "payments.view",
  PAYMENTS_MANAGE: "payments.manage",
  INTEGRATIONS_MANAGE: "integrations.manage",
  MEMBERS_VIEW: "members.view",
  MEMBERS_MANAGE: "members.manage",
  MEMBERS_ASSIGN_ROLE: "members.assign_role",
  MEMBERS_TOGGLE_STATUS: "members.toggle_status",
  MEMBERS_SESSIONS_VIEW: "members.sessions_view",
  MEMBERS_SESSIONS_REVOKE: "members.sessions_revoke",
  MY_SALES_VIEW: "my_sales.view",
  MY_SALES_ADD_SALE: "my_sales.add_sale",
  MY_SALES_EDIT_SALE: "my_sales.edit_sale",
  MY_SALES_ADD_PAYMENT: "my_sales.add_payment",
  MY_SALES_MARK_WORK: "my_sales.mark_work",
  MY_SALES_DELETE_SALE: "my_sales.delete_sale",
  SERVICES_VIEW: "services.view",
  SERVICES_CREATE: "services.create",
  SERVICES_EDIT: "services.edit",
  SERVICES_DELETE: "services.delete",
  ROLES_MANAGE: "roles.manage",
  ORG_SETTINGS: "org.settings",
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: PermissionKey[] = Object.values(PERMISSIONS);

export interface PermissionDefinition {
  key: PermissionKey;
  label: string;
  description: string;
}

export interface PermissionGroupDefinition {
  id: string;
  title: string;
  permissions: PermissionDefinition[];
}

export const PERMISSION_GROUPS: PermissionGroupDefinition[] = [
  {
    id: "leads",
    title: "Leads & Pipeline",
    permissions: [
      {
        key: PERMISSIONS.LEADS_VIEW_OWN,
        label: "View Own Leads",
        description: "Access leads assigned to the user in Lead Desk and My Leads",
      },
      {
        key: PERMISSIONS.LEADS_VIEW_ALL,
        label: "View All Leads",
        description: "View all organisation leads across all team members",
      },
      {
        key: PERMISSIONS.LEADS_CREATE,
        label: "Create & Import Leads",
        description: "Add new leads manually or upload CSV/bulk lead lists",
      },
      {
        key: PERMISSIONS.LEADS_EDIT,
        label: "Edit Leads & Dispositions",
        description: "Update lead status, remarks, follow-ups, and details",
      },
      {
        key: PERMISSIONS.LEADS_ASSIGN,
        label: "Assign & Reassign Leads",
        description: "Allocate or transfer leads to team members",
      },
      {
        key: PERMISSIONS.LEADS_DELETE,
        label: "Delete Leads",
        description: "Permanently remove leads from the organisation",
      },
    ],
  },
  {
    id: "dialer",
    title: "Dialer & Call Recordings",
    permissions: [
      {
        key: PERMISSIONS.DIALER_USE,
        label: "Use Dialer & Lead Desk",
        description: "Place calls via web or mobile dialer and work lead queues",
      },
      {
        key: PERMISSIONS.RECORDINGS_VIEW,
        label: "Listen to Call Recordings",
        description: "Access and play recorded customer calls",
      },
    ],
  },
  {
    id: "distribution",
    title: "Lead Distribution & Godowns",
    permissions: [
      {
        key: PERMISSIONS.DISTRIBUTION_MANAGE,
        label: "Manage Lead Distribution",
        description: "Configure godowns, routing rules, priority, and agent caps",
      },
    ],
  },
  {
    id: "reporting",
    title: "Reporting & Analytics",
    permissions: [
      {
        key: PERMISSIONS.REPORTING_VIEW,
        label: "View Reporting & Analytics",
        description: "Access call reports, godown analytics, and agent metrics",
      },
    ],
  },
  {
    id: "payments",
    title: "Payments & Integrations",
    permissions: [
      {
        key: PERMISSIONS.PAYMENTS_VIEW,
        label: "View Payments",
        description: "View Razorpay payment links and collection status",
      },
      {
        key: PERMISSIONS.PAYMENTS_MANAGE,
        label: "Manage Payment Links",
        description: "Create payment links and trigger Razorpay collections",
      },
      {
        key: PERMISSIONS.INTEGRATIONS_MANAGE,
        label: "Manage Integrations",
        description: "Connect and configure Razorpay and external webhooks",
      },
    ],
  },
  {
    id: "my_sales",
    title: "My Sales & Fulfillment",
    permissions: [
      {
        key: PERMISSIONS.MY_SALES_VIEW,
        label: "View My Sales",
        description: "Access the My Sales page, KPIs, sale cards, and customer history",
      },
      {
        key: PERMISSIONS.MY_SALES_ADD_SALE,
        label: "Add New Sale Cards",
        description: "Create repeat Sale 2 / Sale 3 cards for converted customers",
      },
      {
        key: PERMISSIONS.MY_SALES_EDIT_SALE,
        label: "Edit Sale Details",
        description: "Edit deal amounts, dates, services, quantities, and customer status",
      },
      {
        key: PERMISSIONS.MY_SALES_ADD_PAYMENT,
        label: "Add Payment Installments",
        description: "Record payment transactions directly on a sale card without full edit access",
      },
      {
        key: PERMISSIONS.MY_SALES_MARK_WORK,
        label: "Mark Work & Service Progress",
        description: "Toggle work done and increment completed service quantities",
      },
      {
        key: PERMISSIONS.MY_SALES_DELETE_SALE,
        label: "Delete Sale Cards",
        description: "Remove sale cards from a customer record",
      },
    ],
  },
  {
    id: "services",
    title: "Services Catalog",
    permissions: [
      {
        key: PERMISSIONS.SERVICES_VIEW,
        label: "View Services Catalog",
        description: "Access the Services page and view service offerings and pricing",
      },
      {
        key: PERMISSIONS.SERVICES_CREATE,
        label: "Create Services",
        description: "Add new custom services to the organisation catalog",
      },
      {
        key: PERMISSIONS.SERVICES_EDIT,
        label: "Edit Services",
        description: "Update service names, badge colors, default prices, and active status",
      },
      {
        key: PERMISSIONS.SERVICES_DELETE,
        label: "Delete Services",
        description: "Permanently remove services from the organisation catalog",
      },
    ],
  },
  {
    id: "team",
    title: "Team, Roles & Settings",
    permissions: [
      {
        key: PERMISSIONS.MEMBERS_VIEW,
        label: "View Team Members",
        description: "See team roster and member statuses",
      },
      {
        key: PERMISSIONS.MEMBERS_MANAGE,
        label: "Manage Team Members",
        description: "Invite members, activate or remove users",
      },
      {
        key: PERMISSIONS.MEMBERS_ASSIGN_ROLE,
        label: "Change Member Roles",
        description: "Assign or change roles of team members in Members table",
      },
      {
        key: PERMISSIONS.MEMBERS_TOGGLE_STATUS,
        label: "Activate / Deactivate Members",
        description: "Mark team members as Active or Inactive",
      },
      {
        key: PERMISSIONS.MEMBERS_SESSIONS_VIEW,
        label: "View Member Active Devices",
        description: "See logged-in devices, IP, browser, OS, and session details for members",
      },
      {
        key: PERMISSIONS.MEMBERS_SESSIONS_REVOKE,
        label: "Force Logout Member Devices",
        description: "Remotely log out a member from one or all active devices",
      },
      {
        key: PERMISSIONS.ROLES_MANAGE,
        label: "Manage Roles & Permissions",
        description: "Create roles and assign permissions to each role",
      },
      {
        key: PERMISSIONS.ORG_SETTINGS,
        label: "Manage Organisation Settings",
        description: "Update organisation-wide automation and escalation rules",
      },
    ],
  },
];

export interface DefaultRoleDefinition {
  key: string;
  name: string;
  description: string;
  baseAccess: "Admin" | "Member";
  isSystem: boolean;
  permissions: PermissionKey[];
}

export const SYSTEM_ROLE_KEYS = {
  ADMIN: "ADMIN",
  TEAM_LEADER: "TEAM_LEADER",
  SALES_EXECUTIVE: "SALES_EXECUTIVE",
} as const;

export const DEFAULT_ROLE_DEFINITIONS: DefaultRoleDefinition[] = [
  {
    key: SYSTEM_ROLE_KEYS.ADMIN,
    name: "Admin",
    description: "Full access to all leads, reporting, billing, team, and settings",
    baseAccess: "Admin",
    isSystem: true,
    permissions: [...ALL_PERMISSIONS],
  },
  {
    key: SYSTEM_ROLE_KEYS.TEAM_LEADER,
    name: "Team Leader",
    description: "Supervises sales executives, views team reports, and assigns leads",
    baseAccess: "Member",
    isSystem: true,
    permissions: [
      PERMISSIONS.LEADS_VIEW_OWN,
      PERMISSIONS.LEADS_VIEW_ALL,
      PERMISSIONS.LEADS_CREATE,
      PERMISSIONS.LEADS_EDIT,
      PERMISSIONS.LEADS_ASSIGN,
      PERMISSIONS.DIALER_USE,
      PERMISSIONS.RECORDINGS_VIEW,
      PERMISSIONS.REPORTING_VIEW,
      PERMISSIONS.PAYMENTS_VIEW,
      PERMISSIONS.MY_SALES_VIEW,
      PERMISSIONS.MY_SALES_ADD_SALE,
      PERMISSIONS.MY_SALES_EDIT_SALE,
      PERMISSIONS.MY_SALES_ADD_PAYMENT,
      PERMISSIONS.MY_SALES_MARK_WORK,
      PERMISSIONS.SERVICES_VIEW,
      PERMISSIONS.MEMBERS_VIEW,
    ],
  },
  {
    key: SYSTEM_ROLE_KEYS.SALES_EXECUTIVE,
    name: "Sales Executive",
    description: "Works assigned leads, places calls, and updates dispositions",
    baseAccess: "Member",
    isSystem: true,
    permissions: [
      PERMISSIONS.LEADS_VIEW_OWN,
      PERMISSIONS.LEADS_EDIT,
      PERMISSIONS.DIALER_USE,
      PERMISSIONS.MY_SALES_VIEW,
      PERMISSIONS.MY_SALES_ADD_PAYMENT,
      PERMISSIONS.MY_SALES_MARK_WORK,
    ],
  },
];

export function normalizeRoleKey(role?: string | null): string {
  const raw = String(role || "").trim();
  if (!raw) return SYSTEM_ROLE_KEYS.SALES_EXECUTIVE;
  const upper = raw.toUpperCase().replace(/[\s-]+/g, "_");
  if (upper === "ADMIN") return SYSTEM_ROLE_KEYS.ADMIN;
  if (upper === "MEMBER" || upper === "SALES_EXECUTIVE") {
    return SYSTEM_ROLE_KEYS.SALES_EXECUTIVE;
  }
  if (upper === "TEAM_LEADER") return SYSTEM_ROLE_KEYS.TEAM_LEADER;
  return upper;
}

export function toLegacyBaseAccess(roleKey: string): "Admin" | "Member" {
  return normalizeRoleKey(roleKey) === SYSTEM_ROLE_KEYS.ADMIN
    ? "Admin"
    : "Member";
}
