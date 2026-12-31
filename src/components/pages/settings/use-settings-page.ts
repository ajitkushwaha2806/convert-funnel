"use client";

import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { useOrganisation } from "@/contexts/organisation-context";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { RuntimePermissionAlias, SettingsStatusMessage } from "./settings.types";
import { SAVED_MESSAGE_TIMEOUT_MS, SETTINGS_MESSAGES, SETTINGS_QUERY_KEYS } from "./settings.constants";
import { SettingsService, type UpdateUserSettingsInput, type UserSettingsResponse } from "@/services/settings.service";
import { buildPermissionRows, buildSimOptions, getMissingPermissionCount, syncDialerWithSettings } from "./settings.helper";
import { getNativePermissionStatus, getNativeSimCards, isNativeCapacitorDialer, openNativeAppInfoSettings, openNativeBackgroundSettings, openNativeBatterySettings, requestNativeDialerPermissions, requestSingleNativePermission, setNativePreferredSim } from "@/lib/capacitor-dialer";

export function useSettingsPage() {
  const queryClient = useQueryClient();
  const { activeOrg, updateOrganisation } = useOrganisation();
  const canManageOrgSettings = hasPermission(
    activeOrg,
    PERMISSIONS.ORG_SETTINGS
  );
  const autoTriggerPaymentLink = Boolean(
    activeOrg?.autoTriggerPaymentLinkOnDiscussion
  );

  const [statusMessage, setStatusMessage] =
    useState<SettingsStatusMessage | null>(null);
  const [isNativeApp, setIsNativeApp] = useState(false);

  const showSuccess = useCallback((text: string) => {
    setStatusMessage({ type: "success", text });
  }, []);

  const showError = useCallback((text: string = SETTINGS_MESSAGES.SAVE_FAILED) => {
    setStatusMessage({ type: "error", text });
  }, []);

  useEffect(() => {
    setIsNativeApp(isNativeCapacitorDialer());
  }, []);

  useEffect(() => {
    if (!statusMessage) return;
    const timer = setTimeout(
      () => setStatusMessage(null),
      SAVED_MESSAGE_TIMEOUT_MS
    );
    return () => clearTimeout(timer);
  }, [statusMessage]);

  const { data: userSettings, isLoading } = useQuery({
    queryKey: SETTINGS_QUERY_KEYS.user(),
    queryFn: SettingsService.getSettings,
  });

  const { data: nativeDialerData, refetch: refetchNativeDialer } = useQuery({
    queryKey: SETTINGS_QUERY_KEYS.nativeDialer(),
    enabled: isNativeApp,
    queryFn: async () => {
      const [permStatus, simCards] = await Promise.all([
        getNativePermissionStatus(),
        getNativeSimCards(),
      ]);
      return { permStatus, simCards };
    },
  });

  const refreshPermissions = useCallback(async () => {
    if (!isNativeCapacitorDialer()) return;
    await refetchNativeDialer();
  }, [refetchNativeDialer]);

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshPermissions();
      }
    };
    window.addEventListener("focus", refreshPermissions);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", refreshPermissions);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshPermissions]);

  const autoAcceptCall = userSettings?.autoAcceptCall ?? false;
  const preferredSimSlot = userSettings?.preferredSimSlot ?? -1;
  const dialerToken = userSettings?.dialerToken ?? "";
  const permStatus = nativeDialerData?.permStatus ?? null;
  const simCards = nativeDialerData?.simCards ?? [];

  const updateUserSettingsMutation = useMutation({
    mutationFn: (payload: UpdateUserSettingsInput) =>
      SettingsService.updateSettings(payload),
    onMutate: async (payload) => {
      setStatusMessage(null);
      await queryClient.cancelQueries({ queryKey: SETTINGS_QUERY_KEYS.user() });
      const previous = queryClient.getQueryData<UserSettingsResponse>(
        SETTINGS_QUERY_KEYS.user()
      );
      if (previous) {
        queryClient.setQueryData<UserSettingsResponse>(
          SETTINGS_QUERY_KEYS.user(),
          { ...previous, ...payload }
        );
      }
      return { previous };
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(SETTINGS_QUERY_KEYS.user(), context.previous);
      }
      showError();
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: SETTINGS_QUERY_KEYS.user(),
      });
    },
  });

  const updateOrgPaymentSettingMutation = useMutation({
    mutationFn: async (nextVal: boolean) => {
      if (!activeOrg) return;
      await updateOrganisation(activeOrg.id, {
        autoTriggerPaymentLinkOnDiscussion: nextVal,
      });
      return nextVal;
    },
    onMutate: () => setStatusMessage(null),
    onSuccess: (nextVal) => {
      if (typeof nextVal === "boolean") {
        showSuccess(
          nextVal
            ? SETTINGS_MESSAGES.AUTO_PAYMENT_LINK_ENABLED
            : SETTINGS_MESSAGES.AUTO_PAYMENT_LINK_DISABLED
        );
      }
    },
    onError: () => showError(),
  });

  const toggleAutoAccept = useCallback(
    async (nextVal: boolean) => {
      try {
        await updateUserSettingsMutation.mutateAsync({
          autoAcceptCall: nextVal,
        });
        if (isNativeApp && dialerToken) {
          if (nextVal) {
            await requestNativeDialerPermissions();
            await refreshPermissions();
          }
          await syncDialerWithSettings({
            isNativeApp,
            dialerToken,
            autoAcceptCall: nextVal,
            preferredSimSlot,
          });
        }
        showSuccess(
          nextVal
            ? SETTINGS_MESSAGES.AUTO_ACCEPT_ENABLED
            : SETTINGS_MESSAGES.AUTO_ACCEPT_DISABLED
        );
      } catch {
        // Error banner and rollback handled by mutation onError
      }
    },
    [
      dialerToken,
      isNativeApp,
      preferredSimSlot,
      refreshPermissions,
      showSuccess,
      updateUserSettingsMutation,
    ]
  );

  const selectSim = useCallback(
    async (slotIndex: number) => {
      try {
        await updateUserSettingsMutation.mutateAsync({
          preferredSimSlot: slotIndex,
        });
        if (isNativeApp) {
          await setNativePreferredSim(slotIndex);
          await syncDialerWithSettings({
            isNativeApp,
            dialerToken,
            autoAcceptCall,
            preferredSimSlot: slotIndex,
          });
        }
        showSuccess(
          slotIndex === -1
            ? SETTINGS_MESSAGES.SIM_ASK_EVERY_TIME
            : SETTINGS_MESSAGES.simSelected(slotIndex)
        );
      } catch {
        // Error banner and rollback handled by mutation onError
      }
    },
    [
      autoAcceptCall,
      dialerToken,
      isNativeApp,
      showSuccess,
      updateUserSettingsMutation,
    ]
  );

  const requestAllPermissions = useCallback(async () => {
    await requestNativeDialerPermissions();
    await refreshPermissions();
    showSuccess(SETTINGS_MESSAGES.PERMISSIONS_CHECKED);
  }, [refreshPermissions, showSuccess]);

  const handleTapRuntimePerm = useCallback(
    async (alias: RuntimePermissionAlias, granted: boolean) => {
      if (granted) return;
      await requestSingleNativePermission(alias);
      await refreshPermissions();
    },
    [refreshPermissions]
  );

  const simOptions = useMemo(() => buildSimOptions(simCards), [simCards]);

  const permissionRows = useMemo(
    () =>
      buildPermissionRows(permStatus, {
        onTapRuntime: handleTapRuntimePerm,
        onOpenBackground: () => void openNativeBackgroundSettings(),
        onOpenBattery: () => void openNativeBatterySettings(),
      }),
    [permStatus, handleTapRuntimePerm]
  );

  const missingCount = useMemo(
    () => getMissingPermissionCount(permStatus, permissionRows),
    [permStatus, permissionRows]
  );

  return {
    isLoading,
    canManageOrgSettings,
    hasActiveOrg: Boolean(activeOrg),
    isNativeApp,
    autoAcceptCall,
    autoTriggerPaymentLink,
    preferredSimSlot,
    simOptions,
    permStatus,
    permissionRows,
    missingCount,
    statusMessage,
    isSavingUserSettings: updateUserSettingsMutation.isPending,
    isSavingOrgSetting: updateOrgPaymentSettingMutation.isPending,
    toggleAutoAccept,
    toggleAutoPaymentLink: updateOrgPaymentSettingMutation.mutate,
    selectSim,
    requestAllPermissions,
    openAppInfo: openNativeAppInfoSettings,
  };
}
