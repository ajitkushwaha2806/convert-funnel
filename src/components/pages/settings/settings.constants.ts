export const SETTINGS_ENDPOINTS = {
  USER_SETTINGS: "/api/settings",
} as const;

export const SETTINGS_QUERY_KEYS = {
  all: ["settings"] as const,
  user: () => [...SETTINGS_QUERY_KEYS.all, "user"] as const,
  nativeDialer: () => [...SETTINGS_QUERY_KEYS.all, "native-dialer"] as const,
} as const;

export const DEFAULT_AUTO_SIM_OPTION = {
  slotIndex: -1,
  title: "Ask Every Time",
  subtitle: "System prompt",
} as const;

export const FALLBACK_SIM_OPTIONS = [
  { slotIndex: 0, title: "SIM 1", subtitle: "Primary slot" },
  { slotIndex: 1, title: "SIM 2", subtitle: "Secondary slot" },
] as const;

export const SAVED_MESSAGE_TIMEOUT_MS = 2500;

export const SETTINGS_COPY = {
  DIALER_SECTION: "Dialer",
  PAYMENTS_SECTION: "Payments & Automation",
  SIM_SECTION: "Preferred Calling SIM",
  PERMISSIONS_SECTION: "Device Permissions",
  AUTO_ACCEPT_TITLE: "Auto-Accept Laptop Calls",
  AUTO_PAYMENT_LINK_TITLE: "Auto-Send Payment Link",
  SIM_ASK_EVERY_TIME: "Ask every time",
  SIM_DEFAULT_SUBTITLE: "Office SIM",
  SIM_PREFIX: "SIM",
  PERMISSIONS_ALL_GRANTED: "All granted",
  PERMISSIONS_PENDING_LABEL: "pending",
  PERMISSION_ALLOWED: "Allowed",
  PERMISSION_ALLOW: "Allow",
  GRANT_ALL_PERMISSIONS: "Grant All Permissions",
  APP_INFO: "App Info",
} as const;

export const SETTINGS_MESSAGES = {
  AUTO_ACCEPT_ENABLED: "Auto-accept enabled",
  AUTO_ACCEPT_DISABLED: "Auto-accept disabled",
  AUTO_PAYMENT_LINK_ENABLED: "Auto payment link enabled",
  AUTO_PAYMENT_LINK_DISABLED: "Auto payment link disabled",
  SIM_ASK_EVERY_TIME: "Ask every time",
  PERMISSIONS_CHECKED: "Permissions checked",
  SAVE_FAILED: "Failed to save setting",
  simSelected: (slotIndex: number) =>
    `${SETTINGS_COPY.SIM_PREFIX} ${slotIndex + 1} selected`,
} as const;

export const SETTINGS_FORMATTERS = {
  simSlotTitle: (slotIndex: number, carrierName?: string) =>
    `${SETTINGS_COPY.SIM_PREFIX} ${slotIndex + 1}${carrierName ? ` · ${carrierName}` : ""}`,
  simSlotBadge: (slotIndex: number) =>
    slotIndex === -1
      ? SETTINGS_COPY.SIM_ASK_EVERY_TIME
      : `${SETTINGS_COPY.SIM_PREFIX} ${slotIndex + 1}`,
  pendingPermissions: (count: number) =>
    `${count} ${SETTINGS_COPY.PERMISSIONS_PENDING_LABEL}`,
} as const;

export const SETTINGS_PERMISSION_ITEMS = {
  CALL_PHONE: {
    key: "callPhone",
    title: "Phone Calls",
    subtitle: "Place calls directly from Leadio",
    icon: "phoneCall",
  },
  PHONE_STATE: {
    key: "phoneState",
    title: "SIM & Call State",
    subtitle: "Detect ringing, pickup & SIM slots",
    icon: "smartphone",
  },
  CALL_LOG: {
    key: "callLog",
    title: "Call History",
    subtitle: "Read call duration after hangup",
    icon: "history",
  },
  MEDIA_AUDIO: {
    key: "mediaAudio",
    title: "Call Recordings",
    subtitle: "Access audio files to upload recordings",
    icon: "fileAudio",
  },
  OVERLAY: {
    key: "overlay",
    title: "Display Over Other Apps",
    subtitle: "Show incoming dial prompt in background",
    icon: "layers",
  },
  BATTERY: {
    key: "battery",
    title: "Unrestricted Battery",
    subtitle: "Keep background listener alive",
    icon: "battery",
  },
} as const;
