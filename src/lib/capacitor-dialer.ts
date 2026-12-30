export type NativeCallOutcome =
  | "ringing_no_answer"
  | "busy"
  | "answered"
  | "unknown";

export interface NativeCallEndedEvent {
  leadId: string;
  phone: string;
  outcome: NativeCallOutcome;
  durationSec: number;
  ringingDurationSec?: number;
  recordingBase64?: string;
  recordingMimeType?: string;
}

export interface SimCardInfo {
  slotIndex: number;
  displayName: string;
  carrierName: string;
  number?: string;
}

export interface NativePermissionStatus {
  callPhone: boolean;
  phoneState: boolean;
  callLog: boolean;
  mediaAudio: boolean;
  overlay: boolean;
  battery: boolean;
}

interface LeadioDialerPluginInterface {
  requestCallPermissions(): Promise<{ granted: boolean }>;
  getPermissionStatus?(): Promise<NativePermissionStatus>;
  requestSinglePermission?(options: { alias: string }): Promise<{ granted: boolean }>;
  openAppInfoSettings?(): Promise<{ ok: boolean }>;
  openBatterySettings?(): Promise<{ ok: boolean }>;
  placeCall(options: { phone: string; leadId: string }): Promise<{ started: boolean }>;
  getSimCards?(): Promise<{ sims: SimCardInfo[] }>;
  setPreferredSim?(options: { slotIndex: number }): Promise<{ ok: boolean }>;
  setBackgroundDialer?(options: {
    enabled: boolean;
    autoAccept: boolean;
    serverUrl: string;
    token: string;
    preferredSimSlot?: number;
  }): Promise<{ ok: boolean }>;
  openBackgroundCallSettings?(): Promise<{ ok: boolean }>;
  addListener(
    eventName: "callEnded",
    listenerFunc: (event: NativeCallEndedEvent) => void
  ): Promise<{ remove: () => Promise<void> }>;
}

declare global {
  interface Window {
    Capacitor?: {
      isNativePlatform?: () => boolean;
      getPlatform?: () => string;
      Plugins?: {
        LeadioDialer?: LeadioDialerPluginInterface;
      };
    };
  }
}

export function isNativeCapacitorDialer(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(
    window.Capacitor?.isNativePlatform?.() &&
      window.Capacitor?.Plugins?.LeadioDialer
  );
}

export async function requestNativeDialerPermissions(): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin) return false;
  const res = await plugin.requestCallPermissions();
  return Boolean(res?.granted);
}

export async function placeNativeCall(
  phone: string,
  leadId: string
): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin) return false;
  const res = await plugin.placeCall({ phone, leadId });
  return Boolean(res?.started);
}

export async function subscribeNativeCallEnded(
  callback: (event: NativeCallEndedEvent) => void
): Promise<() => void> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin) return () => {};
  const handle = await plugin.addListener("callEnded", callback);
  return () => {
    handle.remove().catch(() => {});
  };
}

export async function getNativeSimCards(): Promise<SimCardInfo[]> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.getSimCards) return [];
  try {
    const res = await plugin.getSimCards();
    return Array.isArray(res?.sims) ? res.sims : [];
  } catch {
    return [];
  }
}

export async function setNativePreferredSim(slotIndex: number): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.setPreferredSim) return false;
  const res = await plugin.setPreferredSim({ slotIndex });
  return Boolean(res?.ok);
}

export async function syncNativeBackgroundDialer(options: {
  enabled: boolean;
  autoAccept: boolean;
  serverUrl: string;
  token: string;
  preferredSimSlot?: number;
}): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.setBackgroundDialer) return false;
  const res = await plugin.setBackgroundDialer(options);
  return Boolean(res?.ok);
}

export async function openNativeBackgroundSettings(): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.openBackgroundCallSettings) return false;
  const res = await plugin.openBackgroundCallSettings();
  return Boolean(res?.ok);
}

export async function getNativePermissionStatus(): Promise<NativePermissionStatus | null> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.getPermissionStatus) return null;
  try {
    return await plugin.getPermissionStatus();
  } catch {
    return null;
  }
}

export async function requestSingleNativePermission(alias: string): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.requestSinglePermission) {
    return requestNativeDialerPermissions();
  }
  const res = await plugin.requestSinglePermission({ alias });
  return Boolean(res?.granted);
}

export async function openNativeAppInfoSettings(): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.openAppInfoSettings) {
    return openNativeBackgroundSettings();
  }
  const res = await plugin.openAppInfoSettings();
  return Boolean(res?.ok);
}

export async function openNativeBatterySettings(): Promise<boolean> {
  const plugin = window.Capacitor?.Plugins?.LeadioDialer;
  if (!plugin?.openBatterySettings) {
    return openNativeBackgroundSettings();
  }
  const res = await plugin.openBatterySettings();
  return Boolean(res?.ok);
}

export function base64ToBlob(base64: string, mimeType = "audio/mp4"): Blob {
  const clean = base64.includes(",") ? base64.split(",")[1] : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

export async function base64ToBlobAsync(
  base64: string,
  mimeType = "audio/mp4"
): Promise<Blob> {
  const clean = base64.includes(",") ? base64.split(",")[1] : base64;
  const res = await fetch(`data:${mimeType};base64,${clean}`);
  return res.blob();
}
