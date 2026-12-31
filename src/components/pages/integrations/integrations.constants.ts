import type { RazorpayFormState } from "./integrations.types";

export const INTEGRATIONS_ENDPOINTS = {
  RAZORPAY: "/api/integrations/razorpay",
  MEMBERS: "/api/organisations/members",
} as const;

export const INTEGRATIONS_QUERY_KEYS = {
  all: ["integrations"] as const,
  accounts: (organisationId: string | undefined) =>
    [...INTEGRATIONS_QUERY_KEYS.all, "razorpay", organisationId ?? "none"] as const,
  members: (organisationId: string | undefined) =>
    [...INTEGRATIONS_QUERY_KEYS.all, "members", organisationId ?? "none"] as const,
} as const;

export const INTEGRATIONS_CACHE = {
  STALE_TIME_MS: 60_000,
  GC_TIME_MS: 5 * 60_000,
} as const;

export const DEFAULT_RAZORPAY_FORM_STATE: RazorpayFormState = {
  label: "",
  keyId: "",
  keySecret: "",
  webhookSecret: "",
};

export const INTEGRATIONS_COPY = {
  TITLE: "Razorpay",
  ENCRYPTED_BADGE: "Encrypted",
  WEBHOOK_BADGE: "Webhook",
  STATUS_ACTIVE: "Active",
  STATUS_PAUSED: "Paused",
  BTN_CONNECT: "Connect",
  BTN_CONNECT_EMPTY: "Connect Razorpay",
  BTN_EDIT: "Edit",
  BTN_PAUSE: "Pause",
  BTN_ENABLE: "Enable",
  BTN_CANCEL: "Cancel",
  BTN_SAVE: "Save",
  BTN_SAVING: "Saving...",
  BTN_CONNECTING: "Connecting...",
  REFRESH_ARIA: "Refresh integrations",
  REMOVE_ARIA: "Remove account",
  NO_ACCESS: "You do not have permission to manage integrations.",
  EMPTY_TITLE: "No Razorpay accounts yet",
  NO_USERS_ASSIGNED: "No users assigned",
  NO_ACTIVE_MEMBERS: "No active members",
  SEARCH_MEMBERS_PLACEHOLDER: "Search member...",
  MODAL_SUBTITLE: "AES-256 encrypted & SHA-256 hashed",
  LABEL_FIELD: "Label",
  KEY_ID_FIELD: "Key ID",
  KEY_SECRET_FIELD: "Key Secret",
  WEBHOOK_SECRET_FIELD: "Webhook Secret (Optional)",
  LABEL_PLACEHOLDER: "e.g. Primary Razorpay",
  KEY_ID_PLACEHOLDER: "rzp_live_...",
  KEY_SECRET_PLACEHOLDER: "Enter secret",
  WEBHOOK_PLACEHOLDER: "Optional",
  OPTIONAL_HINT: "(optional)",
  REQUIRED_LABEL_ERROR: "Account label is required.",
  REQUIRED_CREDENTIALS_ERROR: "Razorpay Key ID and Key Secret are required.",
  LOAD_ERROR: "Failed to load integrations",
  SAVE_ERROR: "Failed to save Razorpay credentials",
  TOGGLE_ERROR: "Failed to update account status",
  ASSIGN_ERROR: "Failed to update assigned members",
  DELETE_ERROR: "Failed to remove Razorpay account",
  formatAccountCount: (count: number) =>
    `${count} ${count === 1 ? "account" : "accounts"} connected`,
  formatAssignButton: (count: number) => `Assign (${count})`,
  formatSaveAssignButton: (count: number) => `Save (${count})`,
  formatEditTitle: (label: string) => `Edit ${label}`,
  formatMovesFrom: (label: string) => `Moves from ${label}`,
  formatDeleteConfirm: (label: string) =>
    `Remove Razorpay account "${label}"?`,
} as const;
