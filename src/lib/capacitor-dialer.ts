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

interface LeadioDialerPluginInterface {
  requestCallPermissions(): Promise<{ granted: boolean }>;
  placeCall(options: { phone: string; leadId: string }): Promise<{ started: boolean }>;
  setBackgroundDialer?(options: {
    enabled: boolean;
    autoAccept: boolean;
    serverUrl: string;
    token: string;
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

export async function syncNativeBackgroundDialer(options: {
  enabled: boolean;
  autoAccept: boolean;
  serverUrl: string;
  token: string;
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

export function base64ToBlob(base64: string, mimeType = "audio/mp4"): Blob {
  const clean = base64.includes(",") ? base64.split(",")[1] : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}
