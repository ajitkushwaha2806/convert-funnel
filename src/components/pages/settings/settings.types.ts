import type { NativePermissionStatus } from "@/lib/capacitor-dialer";

export interface SimOption {
  slotIndex: number;
  title: string;
  subtitle: string;
}

export type PermissionIconKey =
  | "phoneCall"
  | "smartphone"
  | "history"
  | "fileAudio"
  | "layers"
  | "battery";

export type RuntimePermissionAlias =
  | "callPhone"
  | "phoneState"
  | "callLog"
  | "mediaAudio";

export interface PermissionRowItem {
  key: string;
  title: string;
  subtitle: string;
  icon: PermissionIconKey;
  granted: boolean;
  onTap: () => void;
}

export interface PermissionActionHandlers {
  onTapRuntime: (alias: RuntimePermissionAlias, granted: boolean) => void;
  onOpenBackground: () => void;
  onOpenBattery: () => void;
}

export interface SyncDialerWithSettingsParams {
  isNativeApp: boolean;
  dialerToken: string;
  autoAcceptCall: boolean;
  preferredSimSlot: number;
}

export interface SimSelectorProps {
  options: SimOption[];
  preferredSimSlot: number;
  disabled?: boolean;
  onSelect: (slotIndex: number) => void;
}

export interface SettingsStatusMessage {
  type: "success" | "error";
  text: string;
}

export interface PermissionsSectionProps {
  permStatus: NativePermissionStatus | null;
  rows: PermissionRowItem[];
  missingCount: number;
  onRequestAll: () => void;
  onOpenAppInfo: () => void;
}
