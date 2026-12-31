"use client";

import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { AlertCircle, CheckCircle2, PhoneCall, Zap } from "lucide-react";
import { GlobalBadge, GlobalLoader, SectionHeader, SwitchRow } from "@/components/global";
import { ActiveSessionsSection, PermissionsSection, SETTINGS_COPY, SimSelector, useSettingsPage } from "@/components/pages/settings";

export default function SettingsPage() {
  const {
    isLoading,
    canManageOrgSettings,
    hasActiveOrg,
    isNativeApp,
    autoAcceptCall,
    autoTriggerPaymentLink,
    preferredSimSlot,
    simOptions,
    permStatus,
    permissionRows,
    missingCount,
    statusMessage,
    isSavingUserSettings,
    isSavingOrgSetting,
    toggleAutoAccept,
    toggleAutoPaymentLink,
    selectSim,
    requestAllPermissions,
    openAppInfo,
  } = useSettingsPage();

  const statusBadge = statusMessage ? (
    <GlobalBadge
      size="sm"
      variant={statusMessage.type === "error" ? "error" : "success"}
      icon={
        statusMessage.type === "error" ? (
          <AlertCircle className="size-3" />
        ) : (
          <CheckCircle2 className="size-3" />
        )
      }
      text={statusMessage.text}
    />
  ) : undefined;

  return (
    <WorkspaceShell>
      <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 rounded-sm border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
        {isLoading ? (
          <GlobalLoader variant="section" rows={3} />
        ) : (
          <>
            <SectionHeader title={SETTINGS_COPY.DIALER_SECTION} badge={statusBadge} />

            <SwitchRow
              icon={<PhoneCall className="size-4" />}
              title={SETTINGS_COPY.AUTO_ACCEPT_TITLE}
              checked={autoAcceptCall}
              disabled={isSavingUserSettings}
              onToggle={(nextVal) => void toggleAutoAccept(nextVal)}
            />

            {canManageOrgSettings && hasActiveOrg && (
              <>
                <SectionHeader title={SETTINGS_COPY.PAYMENTS_SECTION} bordered />
                <SwitchRow
                  icon={<Zap className="size-4" />}
                  title={SETTINGS_COPY.AUTO_PAYMENT_LINK_TITLE}
                  checked={autoTriggerPaymentLink}
                  disabled={isSavingOrgSetting}
                  onToggle={(nextVal) => toggleAutoPaymentLink(nextVal)}
                />
              </>
            )}

            {isNativeApp && (
              <>
                <SimSelector
                  options={simOptions}
                  preferredSimSlot={preferredSimSlot}
                  disabled={isSavingUserSettings}
                  onSelect={(slot) => void selectSim(slot)}
                />

                <PermissionsSection
                  permStatus={permStatus}
                  rows={permissionRows}
                  missingCount={missingCount}
                  onRequestAll={() => void requestAllPermissions()}
                  onOpenAppInfo={openAppInfo}
                />
              </>
            )}

            <ActiveSessionsSection />
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
