import { NativePermissionStatus, SimCardInfo, syncNativeBackgroundDialer } from "@/lib/capacitor-dialer";
import { DEFAULT_AUTO_SIM_OPTION, FALLBACK_SIM_OPTIONS, SETTINGS_COPY, SETTINGS_FORMATTERS, SETTINGS_PERMISSION_ITEMS } from "./settings.constants";
import type { PermissionActionHandlers, PermissionRowItem, SimOption, SyncDialerWithSettingsParams } from "./settings.types";

export function buildSimOptions(simCards: SimCardInfo[]): SimOption[] {
  const options: SimOption[] = [{ ...DEFAULT_AUTO_SIM_OPTION }];

  if (simCards.length > 0) {
    for (const sim of simCards) {
      options.push({
        slotIndex: sim.slotIndex,
        title: SETTINGS_FORMATTERS.simSlotTitle(sim.slotIndex, sim.carrierName),
        subtitle:
          sim.number || sim.displayName || SETTINGS_COPY.SIM_DEFAULT_SUBTITLE,
      });
    }
    return options;
  }

  for (const fallback of FALLBACK_SIM_OPTIONS) {
    options.push({ ...fallback });
  }

  return options;
}

export function buildPermissionRows(
  permStatus: NativePermissionStatus | null,
  handlers: PermissionActionHandlers
): PermissionRowItem[] {
  return [
    {
      ...SETTINGS_PERMISSION_ITEMS.CALL_PHONE,
      granted: permStatus?.callPhone ?? false,
      onTap: () =>
        handlers.onTapRuntime("callPhone", permStatus?.callPhone ?? false),
    },
    {
      ...SETTINGS_PERMISSION_ITEMS.PHONE_STATE,
      granted: permStatus?.phoneState ?? false,
      onTap: () =>
        handlers.onTapRuntime("phoneState", permStatus?.phoneState ?? false),
    },
    {
      ...SETTINGS_PERMISSION_ITEMS.CALL_LOG,
      granted: permStatus?.callLog ?? false,
      onTap: () =>
        handlers.onTapRuntime("callLog", permStatus?.callLog ?? false),
    },
    {
      ...SETTINGS_PERMISSION_ITEMS.MEDIA_AUDIO,
      granted: permStatus?.mediaAudio ?? false,
      onTap: () =>
        handlers.onTapRuntime("mediaAudio", permStatus?.mediaAudio ?? false),
    },
    {
      ...SETTINGS_PERMISSION_ITEMS.OVERLAY,
      granted: permStatus?.overlay ?? false,
      onTap: handlers.onOpenBackground,
    },
    {
      ...SETTINGS_PERMISSION_ITEMS.BATTERY,
      granted: permStatus?.battery ?? false,
      onTap: handlers.onOpenBattery,
    },
  ];
}

export function getMissingPermissionCount(
  permStatus: NativePermissionStatus | null,
  rows: PermissionRowItem[]
): number {
  if (!permStatus) return 0;
  return rows.filter((row) => !row.granted).length;
}

export async function syncDialerWithSettings(
  params: SyncDialerWithSettingsParams
): Promise<void> {
  if (
    !params.isNativeApp ||
    !params.dialerToken ||
    typeof window === "undefined"
  ) {
    return;
  }

  await syncNativeBackgroundDialer({
    enabled: params.autoAcceptCall,
    autoAccept: params.autoAcceptCall,
    serverUrl: window.location.origin,
    token: params.dialerToken,
    preferredSimSlot: params.preferredSimSlot,
  });
}
