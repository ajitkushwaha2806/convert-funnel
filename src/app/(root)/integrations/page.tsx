"use client";

import { KeyRound, Plus } from "lucide-react";
import { GlobalButton, GlobalLoader } from "@/components/global";
import { WorkspaceShell } from "@/components/generic/sidebar/workspace-shell";
import { AssignMembersSheet, INTEGRATIONS_COPY, IntegrationCard, IntegrationFormDialog, IntegrationsHeader, getAssignedMembersForAccount, useIntegrationsPage } from "@/components/pages/integrations";

export default function AdminIntegrationsPage() {
  const {
    canManageIntegrations,
    accounts,
    membersById,
    filteredMembers,
    memberToAccountMap,
    isLoading,
    isRefreshing,
    errorMsg,
    isFormOpen,
    setIsFormOpen,
    editingAccount,
    formState,
    showSecret,
    setShowSecret,
    formError,
    isSavingForm,
    togglingId,
    deletingId,
    assigningAccount,
    selectedMemberIds,
    memberSearch,
    setMemberSearch,
    isSavingAssign,
    openCreateModal,
    openEditModal,
    updateFormField,
    handleSaveAccount,
    handleToggleActive,
    handleDeleteAccount,
    openAssignSheet,
    closeAssignSheet,
    toggleMemberSelection,
    handleSaveAssign,
    handleRefresh,
  } = useIntegrationsPage();

  return (
    <WorkspaceShell>
      <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 overflow-hidden">
        {!canManageIntegrations ? (
          <div className="p-8 text-center text-xs text-slate-400">
            {INTEGRATIONS_COPY.NO_ACCESS}
          </div>
        ) : (
          <>
            <IntegrationsHeader
              accountCount={accounts.length}
              isRefreshing={isRefreshing}
              onRefresh={handleRefresh}
              onConnect={openCreateModal}
            />

            {errorMsg && (
              <div className="mx-3 mt-3 rounded-sm border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            {isLoading ? (
              <GlobalLoader variant="section" hideLogo layout="grid" rows={2} className="p-3" />
            ) : accounts.length === 0 ? (
              <div className="px-4 py-10 text-center space-y-3">
                <div className="mx-auto flex size-10 items-center justify-center rounded-sm bg-primary/10 text-primary">
                  <KeyRound className="size-5" />
                </div>
                <p className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  {INTEGRATIONS_COPY.EMPTY_TITLE}
                </p>
                <GlobalButton
                  variant="default"
                  size="sm"
                  className="rounded-sm"
                  leftIcon={<Plus className="size-3.5" />}
                  text={INTEGRATIONS_COPY.BTN_CONNECT_EMPTY}
                  action={openCreateModal}
                />
              </div>
            ) : (
              <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-3 bg-white dark:bg-zinc-950">
                {accounts.map((account) => (
                  <IntegrationCard
                    key={account.id}
                    account={account}
                    assignedMembers={getAssignedMembersForAccount(
                      account,
                      membersById
                    )}
                    isToggling={togglingId === account.id}
                    isDeleting={deletingId === account.id}
                    onAssign={openAssignSheet}
                    onEdit={openEditModal}
                    onToggleActive={handleToggleActive}
                    onDelete={handleDeleteAccount}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <IntegrationFormDialog
        open={isFormOpen}
        editingAccount={editingAccount}
        formState={formState}
        showSecret={showSecret}
        isSaving={isSavingForm}
        error={formError}
        onOpenChange={setIsFormOpen}
        onFieldChange={updateFormField}
        onToggleShowSecret={() => setShowSecret((prev) => !prev)}
        onSubmit={handleSaveAccount}
      />

      <AssignMembersSheet
        account={assigningAccount}
        members={filteredMembers}
        selectedMemberIds={selectedMemberIds}
        memberToAccountMap={memberToAccountMap}
        search={memberSearch}
        isSaving={isSavingAssign}
        onSearchChange={setMemberSearch}
        onToggleMember={toggleMemberSelection}
        onClose={closeAssignSheet}
        onSave={handleSaveAssign}
      />
    </WorkspaceShell>
  );
}
