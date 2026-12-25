"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { useOrganisation } from "@/contexts/organisation-context";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MemberAvatar } from "@/components/lead-table/components/lead-table-cell-renderers";
import {
  Blocks,
  Check,
  CreditCard,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";

interface RazorpayAccount {
  id: string;
  organisationId: string;
  label: string;
  keyIdMasked: string;
  keySecretMasked: string;
  keySecretHashPrefix: string;
  hasWebhookSecret: boolean;
  assignedMemberIds: string[];
  isActive: boolean;
  createdAt?: string;
}

interface OrgMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  status: string;
}

export default function AdminIntegrationsPage() {
  const { activeOrgId, activeOrg } = useOrganisation();
  const isAdmin = activeOrg?.role !== "Member";

  const [accounts, setAccounts] = useState<RazorpayAccount[]>([]);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  // Connect / Edit Razorpay modal
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<RazorpayAccount | null>(null);
  const [label, setLabel] = useState("");
  const [keyId, setKeyId] = useState("");
  const [keySecret, setKeySecret] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [formError, setFormError] = useState("");

  // Assign Users modal (1 user -> 1 Razorpay account)
  const [assigningAccount, setAssigningAccount] = useState<RazorpayAccount | null>(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [isSavingAssign, setIsSavingAssign] = useState(false);

  const loadData = useCallback(async () => {
    if (!activeOrgId || !isAdmin) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      const [accRes, memRes] = await Promise.all([
        fetch(`/api/integrations/razorpay?organisationId=${encodeURIComponent(activeOrgId)}`, {
          cache: "no-store",
        }),
        fetch(`/api/organisations/members?organisationId=${encodeURIComponent(activeOrgId)}`, {
          cache: "no-store",
        }),
      ]);
      const accData = await accRes.json();
      const memData = await memRes.json();
      if (!accRes.ok) {
        throw new Error(accData?.error || "Failed to load integrations");
      }
      setAccounts(Array.isArray(accData?.accounts) ? accData.accounts : []);
      const rawMembers = Array.isArray(memData?.members) ? memData.members : [];
      setMembers(
        rawMembers
          .filter((m: OrgMember) => m.status === "Active")
          .map((m: OrgMember) => ({
            ...m,
            id: String(m.id),
          }))
      );
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load integrations");
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId, isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Map memberId -> currently assigned Razorpay account (for 1-to-1 conflict hint)
  const memberToAccountMap = useMemo(() => {
    const map = new Map<string, RazorpayAccount>();
    for (const acc of accounts) {
      for (const mId of acc.assignedMemberIds) {
        map.set(mId, acc);
      }
    }
    return map;
  }, [accounts]);

  const openCreateModal = () => {
    setEditingAccount(null);
    setLabel("");
    setKeyId("");
    setKeySecret("");
    setWebhookSecret("");
    setShowSecret(false);
    setFormError("");
    setIsFormOpen(true);
  };

  const openEditModal = (acc: RazorpayAccount) => {
    setEditingAccount(acc);
    setLabel(acc.label);
    setKeyId("");
    setKeySecret("");
    setWebhookSecret("");
    setShowSecret(false);
    setFormError("");
    setIsFormOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrgId) return;
    setFormError("");

    if (!label.trim()) {
      setFormError("Account label is required.");
      return;
    }
    if (!editingAccount && (!keyId.trim() || !keySecret.trim())) {
      setFormError("Razorpay Key ID and Key Secret are required.");
      return;
    }

    setIsSavingForm(true);
    try {
      const res = await fetch("/api/integrations/razorpay", {
        method: editingAccount ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(editingAccount ? { id: editingAccount.id } : {}),
          organisationId: activeOrgId,
          label: label.trim(),
          ...(keyId.trim() ? { keyId: keyId.trim() } : {}),
          ...(keySecret.trim() ? { keySecret: keySecret.trim() } : {}),
          ...(webhookSecret.trim() ? { webhookSecret: webhookSecret.trim() } : {}),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to save Razorpay credentials");
      }
      setIsFormOpen(false);
      await loadData();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : "Failed to save account");
    } finally {
      setIsSavingForm(false);
    }
  };

  const handleToggleActive = async (acc: RazorpayAccount) => {
    if (!activeOrgId) return;
    await fetch("/api/integrations/razorpay", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: acc.id,
        organisationId: activeOrgId,
        isActive: !acc.isActive,
      }),
    });
    await loadData();
  };

  const handleDeleteAccount = async (acc: RazorpayAccount) => {
    if (!activeOrgId) return;
    if (!window.confirm(`Remove Razorpay account "${acc.label}"?`)) return;
    await fetch(
      `/api/integrations/razorpay?id=${encodeURIComponent(acc.id)}&organisationId=${encodeURIComponent(activeOrgId)}`,
      { method: "DELETE" }
    );
    await loadData();
  };

  const openAssignModal = (acc: RazorpayAccount) => {
    setAssigningAccount(acc);
    setSelectedMemberIds(acc.assignedMemberIds || []);
    setMemberSearch("");
  };

  const handleSaveAssign = async () => {
    if (!assigningAccount || !activeOrgId) return;
    setIsSavingAssign(true);
    try {
      const res = await fetch("/api/integrations/razorpay", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: assigningAccount.id,
          organisationId: activeOrgId,
          assignedMemberIds: selectedMemberIds,
        }),
      });
      if (res.ok) {
        setAssigningAccount(null);
        await loadData();
      }
    } finally {
      setIsSavingAssign(false);
    }
  };

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const getInitials = (name: string) =>
    name
      .split(" ")
      .filter(Boolean)
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) || "U";

  return (
    <WorkspaceShell>
      <div className="w-full space-y-3.5 sm:space-y-4">
        {/* Compact Mobile-App Header */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
              <Blocks className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-100 truncate">
                Integrations
              </h1>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                {accounts.length} {accounts.length === 1 ? "account" : "accounts"} connected
              </p>
            </div>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={openCreateModal}
            className="h-9 px-3 sm:px-4 gap-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="sm:hidden">Connect</span>
            <span className="hidden sm:inline">Connect Razorpay</span>
          </Button>
        </div>

        {errorMsg && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        {/* Razorpay Gateways */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200/80 dark:border-sky-800">
                <CreditCard className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                  Razorpay
                </h2>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate">
                  1 user · 1 account
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 text-[10px] font-semibold whitespace-nowrap shrink-0">
              <Lock className="h-3 w-3" />
              <span>Encrypted</span>
            </span>
          </div>

          {isLoading ? (
            <div className="p-8 flex items-center justify-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading...</span>
            </div>
          ) : accounts.length === 0 ? (
            <div className="px-4 py-8 text-center space-y-3">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-primary/10 text-primary">
                <KeyRound className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                No Razorpay accounts yet
              </p>
              <Button
                type="button"
                size="sm"
                onClick={openCreateModal}
                className="h-9 px-4 gap-1.5 rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Connect Razorpay</span>
              </Button>
            </div>
          ) : (
            <div className="p-3 sm:p-4 space-y-3 bg-slate-50/60 dark:bg-zinc-950/40">
              {accounts.map((acc) => {
                const assignedList = members.filter((m) =>
                  acc.assignedMemberIds.includes(m.id)
                );
                return (
                  <div
                    key={acc.id}
                    className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 space-y-3"
                  >
                    {/* Top row: Label + Status */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {acc.label}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10.5px] bg-slate-50 dark:bg-zinc-950 px-2 py-0.5 rounded-sm border border-slate-200/80 dark:border-zinc-800 text-slate-600 dark:text-zinc-300">
                            {acc.keyIdMasked}
                          </span>
                          <span className="font-mono text-[10.5px] bg-slate-50 dark:bg-zinc-950 px-2 py-0.5 rounded-sm border border-slate-200/80 dark:border-zinc-800 text-slate-500 dark:text-zinc-400">
                            {acc.keySecretMasked}
                          </span>
                          {acc.hasWebhookSecret && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-sky-50 text-sky-700 border border-sky-200/80 text-[10px] font-semibold">
                              <ShieldCheck className="h-3 w-3" />
                              Webhook
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        className={`px-2 py-0.5 rounded-sm text-[10px] font-semibold border whitespace-nowrap shrink-0 ${
                          acc.isActive
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                            : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700"
                        }`}
                      >
                        {acc.isActive ? "Active" : "Paused"}
                      </span>
                    </div>

                    {/* Assigned Members */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {assignedList.length === 0 ? (
                        <span className="text-[11px] text-slate-400">
                          No users assigned
                        </span>
                      ) : (
                        assignedList.map((m) => (
                          <span
                            key={m.id}
                            className="inline-flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-sm bg-slate-50 dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-[11px] font-medium text-slate-700 dark:text-zinc-200"
                          >
                            <MemberAvatar
                              name={m.name}
                              initials={getInitials(m.name)}
                              avatar={m.avatar}
                              size="xs"
                            />
                            <span className="max-w-[120px] truncate">{m.name}</span>
                          </span>
                        ))
                      )}
                    </div>

                    {/* Mobile-friendly Action Bar */}
                    <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openAssignModal(acc)}
                        className="flex-1 sm:flex-none h-9 sm:h-8 px-3 gap-1.5 text-xs font-semibold rounded-md cursor-pointer"
                      >
                        <UserPlus className="h-3.5 w-3.5 text-primary" />
                        <span>Assign ({assignedList.length})</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => openEditModal(acc)}
                        className="h-9 sm:h-8 px-3 gap-1 text-xs font-semibold rounded-md cursor-pointer"
                        title="Edit keys"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span className="hidden sm:inline">Edit</span>
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleToggleActive(acc)}
                        className="h-9 sm:h-8 px-3 text-xs font-semibold rounded-md cursor-pointer"
                      >
                        {acc.isActive ? "Pause" : "Enable"}
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteAccount(acc)}
                        className="h-9 w-9 sm:h-8 sm:w-8 rounded-md text-rose-600 hover:text-rose-700 hover:bg-rose-50 shrink-0 cursor-pointer"
                        title="Remove"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Upcoming Integrations */}
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 space-y-2.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Upcoming
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {["Cashfree", "Meta Lead Ads", "Google Sheets"].map((name) => (
              <div
                key={name}
                className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <span className="text-xs font-semibold text-slate-800 dark:text-zinc-200 truncate">
                  {name}
                </span>
                <span className="px-2 py-0.5 rounded-sm bg-white dark:bg-zinc-800 border border-slate-200/80 dark:border-zinc-700 text-slate-400 text-[10px] font-semibold shrink-0">
                  Soon
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Connect / Edit Razorpay Credentials Modal */}
      <Dialog open={isFormOpen} onOpenChange={(next) => !isSavingForm && setIsFormOpen(next)}>
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[420px] rounded-md bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
          <DialogHeader className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 text-left">
            <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
              {editingAccount ? `Edit ${editingAccount.label}` : "Connect Razorpay"}
            </DialogTitle>
            <DialogDescription className="text-[11px] text-slate-400">
              AES-256 encrypted &amp; SHA-256 hashed
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAccount} className="p-4 sm:p-5 space-y-3">
            {formError && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 font-medium">
                {formError}
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Label *
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. Primary Razorpay"
                className="w-full h-10 sm:h-9 px-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs focus:outline-none focus:bg-white focus:border-primary"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Key ID {editingAccount ? "(optional)" : "*"}
              </label>
              <input
                type="text"
                value={keyId}
                onChange={(e) => setKeyId(e.target.value)}
                placeholder={editingAccount ? editingAccount.keyIdMasked : "rzp_live_..."}
                className="w-full h-10 sm:h-9 px-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
                required={!editingAccount}
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Key Secret {editingAccount ? "(optional)" : "*"}
              </label>
              <div className="relative">
                <input
                  type={showSecret ? "text" : "password"}
                  value={keySecret}
                  onChange={(e) => setKeySecret(e.target.value)}
                  placeholder={editingAccount ? editingAccount.keySecretMasked : "Enter secret"}
                  className="w-full h-10 sm:h-9 pl-3 pr-9 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
                  required={!editingAccount}
                />
                <button
                  type="button"
                  onClick={() => setShowSecret((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showSecret ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Webhook Secret (Optional)
              </label>
              <input
                type="password"
                value={webhookSecret}
                onChange={(e) => setWebhookSecret(e.target.value)}
                placeholder="Optional"
                className="w-full h-10 sm:h-9 px-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs font-mono focus:outline-none focus:bg-white focus:border-primary"
              />
            </div>

            <div className="pt-2 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSavingForm}
                onClick={() => setIsFormOpen(false)}
                className="h-10 sm:h-9 px-4 text-xs font-semibold rounded-md cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSavingForm}
                className="h-10 sm:h-9 px-4 gap-1.5 text-xs font-bold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
              >
                {isSavingForm && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{editingAccount ? "Save" : "Connect"}</span>
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Users Modal (1 User -> 1 Razorpay Account) */}
      <Dialog
        open={Boolean(assigningAccount)}
        onOpenChange={(next) => !next && !isSavingAssign && setAssigningAccount(null)}
      >
        <DialogContent className="p-0 gap-0 w-[calc(100%-1.5rem)] max-w-[440px] rounded-md bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
          <DialogHeader className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 text-left">
            <div className="flex items-center gap-2.5 pr-6">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
                <Users className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">
                  {assigningAccount?.label}
                </DialogTitle>
                <DialogDescription className="text-[11px] text-slate-400">
                  1 user maps to 1 account
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-3.5 sm:p-4 space-y-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                placeholder="Search member..."
                className="w-full h-10 sm:h-9 pl-8 pr-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs focus:outline-none focus:bg-white focus:border-primary"
              />
            </div>

            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800 border border-slate-200/80 dark:border-zinc-800 rounded-md">
              {filteredMembers.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-400">
                  No active members
                </div>
              ) : (
                filteredMembers.map((m) => {
                  const isSelected = selectedMemberIds.includes(m.id);
                  const currentMappedAcc = memberToAccountMap.get(m.id);
                  const mappedElsewhere =
                    currentMappedAcc &&
                    assigningAccount &&
                    currentMappedAcc.id !== assigningAccount.id;

                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setSelectedMemberIds((prev) =>
                          prev.includes(m.id)
                            ? prev.filter((x) => x !== m.id)
                            : [...prev, m.id]
                        );
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? "bg-primary/[0.06]"
                          : "hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <MemberAvatar
                          name={m.name}
                          initials={getInitials(m.name)}
                          avatar={m.avatar}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                            {m.name}
                          </div>
                          <div className="text-[10.5px] text-slate-400 truncate">
                            {mappedElsewhere
                              ? `Moves from ${currentMappedAcc.label}`
                              : m.email}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                          isSelected
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-zinc-800 grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2 bg-slate-50/50 dark:bg-zinc-950/30">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isSavingAssign}
              onClick={() => setAssigningAccount(null)}
              className="h-10 sm:h-9 px-4 text-xs font-semibold rounded-md cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isSavingAssign}
              onClick={handleSaveAssign}
              className="h-10 sm:h-9 px-4 gap-1.5 text-xs font-bold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
            >
              {isSavingAssign && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Save ({selectedMemberIds.length})</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </WorkspaceShell>
  );
}
