"use client";

import { getPermissionRowIcon } from "./roles.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import type { RolePermissionsCardProps } from "./roles.types";
import { GlobalBadge, SectionHeader, SwitchRow } from "@/components/global";

export function RolePermissionsCard({
  isAdminBaseRole,
  draftPermissions,
  permissionGroups,
  isSaving,
  onTogglePermission,
}: RolePermissionsCardProps) {
  return (
    <div className="bg-white dark:bg-zinc-950 overflow-hidden">
      {permissionGroups.map((group, idx) => {
        const enabledInGroup = group.permissions.filter((perm) =>
          draftPermissions.includes(perm.key)
        ).length;

        return (
          <div key={group.id}>
            <SectionHeader
              title={group.title}
              bordered={idx > 0}
              badge={
                <GlobalBadge
                  size="xs"
                  variant={enabledInGroup > 0 ? "success" : "neutral"}
                  text={`${enabledInGroup}/${group.permissions.length}`}
                />
              }
              className="bg-slate-50/80 dark:bg-zinc-900/50 border-b border-slate-100 dark:border-zinc-800 px-3.5 py-2"
            />
            {group.permissions.map((perm) => {
              const enabled = draftPermissions.includes(perm.key);
              const isLockedAdminPerm =
                isAdminBaseRole && perm.key === PERMISSIONS.ROLES_MANAGE;
              return (
                <SwitchRow
                  key={perm.key}
                  icon={getPermissionRowIcon(perm.key)}
                  title={perm.label}
                  checked={enabled}
                  disabled={isLockedAdminPerm || isSaving}
                  onToggle={(checked) => onTogglePermission(perm.key, checked)}
                  className={`px-3.5 py-2.5 border-b border-slate-100 dark:border-zinc-800/70 last:border-b-0 ${
                    enabled
                      ? "bg-emerald-50/40 dark:bg-emerald-950/20"
                      : "bg-white dark:bg-zinc-950"
                  }`}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
