"use client";

import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { AlertCircle, CheckCircle2, Plus, Save, Trash2 } from "lucide-react";
import { GlobalBadge, GlobalButton, GlobalLoader, GlobalTabs } from "@/components/global";
import { CreateRoleDialog, ROLES_COPY, RolePermissionsCard, useRolesPage } from "@/components/pages/roles";

export default function RolesPage() {
  const {
    isLoading,
    canManageRoles,
    roleTabs,
    selectedRole,
    draftPermissions,
    isDirty,
    permissionGroups,
    isCreateOpen,
    setIsCreateOpen,
    setSelectedRoleId,
    statusMessage,
    isCreating,
    isSaving,
    isDeleting,
    togglePermission,
    createRole,
    saveSelectedPermissions,
    deleteSelectedRole,
  } = useRolesPage();

  const showDelete = Boolean(selectedRole && !selectedRole.isSystem);

  return (
    <WorkspaceShell>
      <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 overflow-hidden">
        {!canManageRoles ? (
          <div className="p-6 text-center text-sm text-slate-500 dark:text-zinc-400">
            {ROLES_COPY.NO_PERMISSION_NOTICE}
          </div>
        ) : isLoading ? (
          <GlobalLoader variant="section" label={ROLES_COPY.LOADING_ROLES} />
        ) : !selectedRole ? (
          <div className="p-6 text-center text-sm text-slate-500 dark:text-zinc-400">
            {ROLES_COPY.EMPTY_ROLES}
          </div>
        ) : (
          <>
            <div className="flex flex-col md:flex-row-reverse md:items-center md:justify-between bg-white dark:bg-zinc-950 border-b border-slate-100 dark:border-zinc-800 md:px-3.5 md:py-2.5 md:gap-3">
              <div className="p-2 md:p-0 bg-white dark:bg-zinc-950 space-y-2 md:space-y-0 md:flex md:items-center md:gap-2 md:shrink-0">
                {statusMessage && (
                  <div className="flex justify-end">
                    <GlobalBadge
                      size="xs"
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
                  </div>
                )}

                <div
                  className={`grid gap-2 md:flex md:items-center ${
                    showDelete ? "grid-cols-3" : "grid-cols-2"
                  }`}
                >
                  {showDelete && (
                    <GlobalButton
                      fullWidth
                      variant="destructive"
                      size="lg"
                      className="rounded-sm text-sm md:w-auto md:h-9 md:px-3 md:text-xs"
                      leftIcon={<Trash2 className="size-4 md:size-3.5" />}
                      text={ROLES_COPY.DELETE_ROLE}
                      loading={isDeleting}
                      action={deleteSelectedRole}
                    />
                  )}
                  <GlobalButton
                    fullWidth
                    variant="outline"
                    size="lg"
                    className="rounded-sm text-sm md:w-auto md:h-9 md:px-3 md:text-xs"
                    leftIcon={<Save className="size-4 md:size-3.5" />}
                    text={ROLES_COPY.SAVE_PERMISSIONS}
                    loading={isSaving}
                    loadingText={ROLES_COPY.SAVING}
                    disabled={!isDirty}
                    action={saveSelectedPermissions}
                  />
                  <GlobalButton
                    fullWidth
                    variant="default"
                    size="lg"
                    className="rounded-sm text-sm md:w-auto md:h-9 md:px-3 md:text-xs"
                    leftIcon={<Plus className="size-4 md:size-3.5" />}
                    text={ROLES_COPY.NEW_ROLE_BUTTON}
                    action={() => setIsCreateOpen(true)}
                  />
                </div>
              </div>

              <GlobalTabs
                items={roleTabs}
                activeId={selectedRole.id}
                onChange={setSelectedRoleId}
                className="rounded-none border-0 shadow-none bg-slate-50/70 dark:bg-zinc-900/40 px-2 py-2.5 md:bg-transparent md:dark:bg-transparent md:p-0 md:flex-1 md:min-w-0"
              />
            </div>

            <RolePermissionsCard
              isAdminBaseRole={selectedRole.baseAccess === "Admin"}
              draftPermissions={draftPermissions}
              permissionGroups={permissionGroups}
              isSaving={isSaving}
              onTogglePermission={togglePermission}
            />
          </>
        )}

        <CreateRoleDialog
          open={isCreateOpen}
          isCreating={isCreating}
          permissionGroups={permissionGroups}
          onClose={() => setIsCreateOpen(false)}
          onCreate={createRole}
        />
      </div>
    </WorkspaceShell>
  );
}
