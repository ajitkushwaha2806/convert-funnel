"use client";

import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { ROLES_COPY } from "./roles.constants";
import { getPermissionRowIcon } from "./roles.helper";
import type { CreateRoleDialogProps } from "./roles.types";
import { GlobalButton, GlobalSheet, SectionHeader, SwitchRow } from "@/components/global";

const CREATE_ROLE_FORM_ID = "create-role-form";

export function CreateRoleDialog({
  open,
  isCreating,
  permissionGroups,
  onClose,
  onCreate,
}: CreateRoleDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);

  useEffect(() => {
    if (!open) {
      setName("");
      setDescription("");
      setSelectedPermissions([]);
    }
  }, [open]);

  const togglePermission = (key: string, enabled: boolean) => {
    setSelectedPermissions((prev) =>
      enabled
        ? Array.from(new Set([...prev, key]))
        : prev.filter((p) => p !== key)
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onCreate({
      name: name.trim(),
      description: description.trim(),
      permissions: selectedPermissions,
    });
  };

  const footer = (
    <div className="grid grid-cols-2 gap-3">
      <GlobalButton
        fullWidth
        variant="outline"
        size="lg"
        className="rounded-sm text-sm"
        leftIcon={<X className="size-4" />}
        text={ROLES_COPY.CANCEL}
        disabled={isCreating}
        action={onClose}
      />
      <GlobalButton
        fullWidth
        form={CREATE_ROLE_FORM_ID}
        type="submit"
        variant="default"
        size="lg"
        className="rounded-sm text-sm"
        leftIcon={<Plus className="size-4" />}
        loading={isCreating}
        loadingText={ROLES_COPY.CREATING}
        text={ROLES_COPY.CREATE_SUBMIT}
        disabled={!name.trim() || isCreating}
      />
    </div>
  );

  return (
    <GlobalSheet
      open={open}
      onOpenChange={(next) => !next && onClose()}
      side="right"
      hideCloseButton
      footer={footer}
    >
      <form
        id={CREATE_ROLE_FORM_ID}
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-3"
      >
        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            {ROLES_COPY.ROLE_NAME_LABEL}
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={ROLES_COPY.ROLE_NAME_PLACEHOLDER}
            className="w-full rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            {ROLES_COPY.ROLE_DESC_LABEL}
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={ROLES_COPY.ROLE_DESC_PLACEHOLDER}
            className="w-full rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-slate-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>

        <div className="border border-slate-200 dark:border-zinc-800 rounded-sm overflow-hidden">
          {permissionGroups.map((group, idx) => (
            <div key={group.id}>
              <SectionHeader
                title={group.title}
                bordered={idx > 0}
                className="px-3 py-2"
              />
              {group.permissions.map((perm) => {
                const enabled = selectedPermissions.includes(perm.key);
                return (
                  <SwitchRow
                    key={perm.key}
                    icon={getPermissionRowIcon(perm.key)}
                    title={perm.label}
                    checked={enabled}
                    onToggle={(checked) => togglePermission(perm.key, checked)}
                    className={
                      enabled
                        ? "px-3 py-2.5 bg-emerald-50/70 dark:bg-emerald-950/30"
                        : "px-3 py-2.5 bg-slate-50/70 dark:bg-zinc-900/40"
                    }
                  />
                );
              })}
            </div>
          ))}
        </div>
      </form>
    </GlobalSheet>
  );
}
