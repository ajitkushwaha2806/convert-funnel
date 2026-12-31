import type { MembersStats } from "./members.types";

export const MEMBERS_ENDPOINTS = {
  LIST: "/api/organisations/members",
  byId: (id: string) => `/api/organisations/members?id=${encodeURIComponent(id)}`,
  INVITE: "/api/organisations/invite",
  inviteById: (id: string) => `/api/organisations/invite?id=${encodeURIComponent(id)}`,
  AUTH_ME: "/api/auth/me",
} as const;

export const MEMBERS_QUERY_KEYS = {
  all: ["members"] as const,
  byOrg: (organisationId: string | undefined) =>
    [...MEMBERS_QUERY_KEYS.all, organisationId ?? "none"] as const,
  currentUser: () => [...MEMBERS_QUERY_KEYS.all, "current-user"] as const,
} as const;

export const MEMBERS_CACHE = {
  STALE_TIME_MS: 60_000,
  GC_TIME_MS: 5 * 60_000,
  TOAST_TIMEOUT_MS: 2600,
} as const;

export const DEFAULT_MEMBERS_STATS: MembersStats = {
  totalMembers: 0,
  adminsCount: 0,
  pendingInvitesCount: 0,
  totalInvitesCount: 0,
};

export const MEMBERS_COPY = {
  NO_ACCESS: "You do not have permission to view organisation members.",
  SEARCH_MEMBERS: "Search name, email, role...",
  SEARCH_INVITES: "Search invited email or role...",
  REFRESH_ARIA: "Refresh members",
  BTN_INVITE: "Invite",
  BTN_RESET_FILTERS: "Reset filters",
  TAB_MEMBERS: "Members",
  TAB_INVITES: "Invitations",
  FILTER_ALL_STATUS: "All",
  FILTER_ACTIVE: "Active",
  FILTER_BLOCKED: "Blocked",
  KPI_TOTAL: "Total Members",
  KPI_ACTIVE: "Active",
  KPI_BLOCKED: "Blocked",
  KPI_INVITES: "Pending Invites",
  COL_MEMBER: "Member",
  COL_ROLE: "Role",
  COL_STATUS: "Status",
  COL_JOINED: "Joined",
  COL_ACTIONS: "Actions",
  COL_INVITED_EMAIL: "Email",
  COL_INVITED_BY: "Invited By",
  COL_SENT_AT: "Sent",
  STATUS_ACTIVE: "Active",
  STATUS_BLOCKED: "Blocked",
  BADGE_YOU: "You",
  BTN_BLOCK: "Block",
  BTN_UNBLOCK: "Unblock",
  BTN_REMOVE: "Remove",
  BTN_COPY_LINK: "Copy Link",
  BTN_COPIED: "Copied",
  BTN_REVOKE: "Revoke",
  EMPTY_MEMBERS_TITLE: "No members found",
  EMPTY_MEMBERS_DESC: "Try adjusting your search or status filter.",
  EMPTY_INVITES_TITLE: "No invitations found",
  EMPTY_INVITES_DESC: "Invite team members to collaborate in this workspace.",
  INVITE_SHEET_TITLE: "Invite to Organization",
  INVITE_EMAIL_LABEL: "Email Address *",
  INVITE_EMAIL_PLACEHOLDER: "colleague@company.com",
  INVITE_ROLE_LABEL: "Role in Organization",
  INVITE_CANCEL: "Cancel",
  INVITE_SUBMIT: "Send Invite",
  INVITE_SENDING: "Sending...",
  INVITE_INVALID_EMAIL: "Please enter a valid email address.",
  INVITE_NO_ORG: "No active organisation selected.",
  INVITE_SENT_COPIED: "Invite sent & link copied to clipboard",
  INVITE_SENT: "Invitation sent successfully",
  ROLE_UPDATED: "Role updated",
  MEMBER_REMOVED: "Member removed",
  INVITE_REVOKED: "Invitation revoked",
  LINK_COPIED: "Invite link copied",
  LOAD_ERROR: "Failed to load members",
  UPDATE_ERROR: "Failed to update member",
  REMOVE_ERROR: "Failed to remove member",
  INVITE_ERROR: "Failed to send invite",
  REVOKE_ERROR: "Failed to revoke invitation",
  formatBlockedMsg: (name: string) => `${name} has been blocked`,
  formatUnblockedMsg: (name: string) => `${name} is now active`,
  formatRemoveConfirm: (label: string) =>
    `Remove ${label} from this organisation?`,
  formatPermsCount: (count: number) => `${count} perms`,
} as const;
