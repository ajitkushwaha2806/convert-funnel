"use client";

import { useCallback, useEffect, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import { InviteMemberSheet } from "./invite-member-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  Clock,
  Copy,
  Mail,
  MoreHorizontal,
  RefreshCw,
  Search,
  Shield,
  Trash2,
  User,
  UserPlus,
  Users,
} from "lucide-react";

interface MemberItem {
  id: string;
  name: string;
  email: string;
  role: "Admin" | "Member";
  status: "Active" | "Inactive";
  avatar?: string;
  joinedAt: string;
}

interface InviteItem {
  id: string;
  email: string;
  role: "Admin" | "Member";
  token: string;
  status: "Pending" | "Accepted" | "Revoked";
  invitedByName: string;
  createdAt: string;
}

interface MembersStats {
  totalMembers: number;
  adminsCount: number;
  pendingInvitesCount: number;
  totalInvitesCount: number;
}

export function MembersView() {
  const { activeOrg, activeOrgId } = useOrganisation();
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [invites, setInvites] = useState<InviteItem[]>([]);
  const [stats, setStats] = useState<MembersStats>({
    totalMembers: 0,
    adminsCount: 0,
    pendingInvitesCount: 0,
    totalInvitesCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [subTab, setSubTab] = useState<"members" | "invitations">("members");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sortBy, setSortBy] = useState<"member" | "role" | "status" | "joined">("joined");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [currentUserEmail, setCurrentUserEmail] = useState<string>("");
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const isAdmin =
    activeOrg?.role === "Admin" ||
    members.some(
      (m) =>
        Boolean(currentUserEmail) &&
        m.email.toLowerCase() === currentUserEmail &&
        m.role === "Admin"
    );

  const renderRoleControl = (member: MemberItem, isSelf: boolean) => {
    const badgeClass =
      member.role === "Admin"
        ? "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800"
        : "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800";

    if (!isAdmin || isSelf) {
      return (
        <span
          className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold border ${badgeClass}`}
        >
          {member.role === "Admin" ? <Shield className="size-3" /> : <User className="size-3" />}
          <span>{member.role}</span>
        </span>
      );
    }

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${badgeClass} ${
              member.role === "Admin"
                ? "hover:bg-purple-100/80 dark:hover:bg-purple-900/50"
                : "hover:bg-sky-100/80 dark:hover:bg-sky-900/50"
            }`}
          >
            {member.role === "Admin" ? <Shield className="size-3" /> : <User className="size-3" />}
            <span>{member.role}</span>
            <ChevronDown className="size-3 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-32 p-1 rounded-md shadow-lg border-slate-200/80">
          <DropdownMenuItem
            onClick={() => handleRoleChange(member.id, "Admin")}
            className="flex items-center justify-between text-xs font-medium text-purple-700 focus:text-purple-700 focus:bg-purple-50 rounded-md px-2.5 py-1.5 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Shield className="size-3.5" />
              <span>Admin</span>
            </span>
            {member.role === "Admin" && <Check className="size-3.5 text-purple-700" />}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleRoleChange(member.id, "Member")}
            className="flex items-center justify-between text-xs font-medium text-sky-700 focus:text-sky-700 focus:bg-sky-50 rounded-md px-2.5 py-1.5 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <User className="size-3.5" />
              <span>Member</span>
            </span>
            {member.role === "Member" && <Check className="size-3.5 text-sky-700" />}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const renderStatusControl = (member: MemberItem, isSelf: boolean) => {
    const isActive = member.status === "Active";
    const badgeClass = isActive
      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
      : "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800";

    if (!isAdmin || isSelf) {
      return (
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold border shrink-0 ${badgeClass}`}
        >
          {isActive ? <CheckCircle2 className="size-3" /> : <Ban className="size-3" />}
          <span>{member.status}</span>
        </span>
      );
    }

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold border transition-colors cursor-pointer shrink-0 ${badgeClass} ${
              isActive
                ? "hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50"
                : "hover:bg-rose-100/80 dark:hover:bg-rose-900/50"
            }`}
          >
            {isActive ? <CheckCircle2 className="size-3" /> : <Ban className="size-3" />}
            <span>{member.status}</span>
            <ChevronDown className="size-3 opacity-60" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-32 p-1 rounded-md shadow-lg border-slate-200/80">
          <DropdownMenuItem
            onClick={() => handleStatusChange(member.id, "Active")}
            className="flex items-center justify-between text-xs font-medium text-emerald-700 focus:text-emerald-700 focus:bg-emerald-50 rounded-md px-2.5 py-1.5 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <CheckCircle2 className="size-3.5" />
              <span>Active</span>
            </span>
            {isActive && <Check className="size-3.5 text-emerald-700" />}
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleStatusChange(member.id, "Inactive")}
            className="flex items-center justify-between text-xs font-medium text-rose-700 focus:text-rose-700 focus:bg-rose-50 rounded-md px-2.5 py-1.5 cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Ban className="size-3.5" />
              <span>Inactive</span>
            </span>
            {!isActive && <Check className="size-3.5 text-rose-700" />}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user?.email) {
          setCurrentUserEmail(String(data.user.email).toLowerCase());
        }
      })
      .catch(() => {});
  }, []);

  const fetchMembers = useCallback(async () => {
    if (!activeOrgId) return;
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/organisations/members?organisationId=${encodeURIComponent(activeOrgId)}`
      );
      if (res.ok) {
        const data = await res.json();
        setMembers(data.members || []);
        setInvites(data.invites || []);
        setStats(
          data.stats || {
            totalMembers: 0,
            adminsCount: 0,
            pendingInvitesCount: 0,
            totalInvitesCount: 0,
          }
        );
      }
    } finally {
      setIsLoading(false);
    }
  }, [activeOrgId]);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  const handleRoleChange = async (memberId: string, nextRole: "Admin" | "Member") => {
    const res = await fetch("/api/organisations/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: memberId, role: nextRole }),
    });
    if (res.ok) {
      showToast(`Role updated to ${nextRole}`);
      fetchMembers();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Could not update role");
    }
  };

  const handleStatusChange = async (memberId: string, nextStatus: "Active" | "Inactive") => {
    const res = await fetch("/api/organisations/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: memberId, status: nextStatus }),
    });
    if (res.ok) {
      showToast(`Member marked ${nextStatus}`);
      fetchMembers();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Could not update member status");
    }
  };

  const handleRemoveMember = async (memberId: string, memberName?: string) => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(`Remove ${memberName || "this member"} from the organisation?`)
    ) {
      return;
    }
    const res = await fetch(`/api/organisations/members?id=${encodeURIComponent(memberId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Member removed");
      fetchMembers();
    } else {
      const err = await res.json().catch(() => ({}));
      showToast(err.error || "Could not remove member");
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    const res = await fetch(`/api/organisations/invite?id=${encodeURIComponent(inviteId)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      showToast("Invitation revoked");
      fetchMembers();
    }
  };

  const handleCopyInviteLink = (inv: InviteItem) => {
    const link = `${window.location.origin}/sign-up?invite=${inv.token}&email=${encodeURIComponent(
      inv.email
    )}`;
    navigator.clipboard?.writeText(link);
    showToast(`Invite link copied for ${inv.email}`);
  };

  const handleSort = (col: "member" | "role" | "status" | "joined") => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("asc");
    }
    setPage(1);
  };

  const q = search.trim().toLowerCase();
  const filteredMembers = members
    .filter(
      (m) =>
        !q || m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    )
    .sort((a, b) => {
      const mul = sortDir === "asc" ? 1 : -1;
      if (sortBy === "member") return a.name.localeCompare(b.name) * mul;
      if (sortBy === "role") return a.role.localeCompare(b.role) * mul;
      if (sortBy === "status") return a.status.localeCompare(b.status) * mul;
      return (new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime()) * mul;
    });

  const filteredInvites = invites.filter(
    (i) => !q || i.email.toLowerCase().includes(q)
  );

  const activeListLength =
    subTab === "members" ? filteredMembers.length : filteredInvites.length;
  const totalPages = Math.max(1, Math.ceil(activeListLength / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = activeListLength === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(safePage * pageSize, activeListLength);

  const paginatedMembers = filteredMembers.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );
  const paginatedInvites = filteredInvites.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-10 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/15 shrink-0">
            <Users className="size-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-zinc-100 leading-tight truncate">
              Members
            </h2>
            <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
              Manage organization members and invitations
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={fetchMembers}
            disabled={isLoading}
            className="size-9 cursor-pointer"
            title="Refresh members"
          >
            <RefreshCw className={`size-4 ${isLoading ? "animate-spin text-primary" : "text-slate-600"}`} />
          </Button>
          <Button
            type="button"
            onClick={() => setIsInviteOpen(true)}
            className="h-9 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold px-3 sm:px-4 cursor-pointer shadow-xs"
          >
            <UserPlus className="size-3.5" />
            <span className="sm:hidden">Invite</span>
            <span className="hidden sm:inline">Send Invite</span>
          </Button>
        </div>
      </div>

      {toastMsg && (
        <div className="rounded-md border border-primary/25 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary">
          {toastMsg}
        </div>
      )}

      {/* 4 KPI Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
              Total Members
            </span>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {isLoading && members.length === 0 ? (
                <div className="h-7 w-10 rounded bg-slate-200/80 dark:bg-zinc-800 animate-pulse" />
              ) : (
                stats.totalMembers
              )}
            </div>
          </div>
          <div className="flex size-8 items-center justify-center rounded-md border border-slate-200/80 bg-slate-50 text-slate-500">
            <Users className="size-4" />
          </div>
        </div>

        <div className="rounded-md border border-purple-200/70 dark:border-purple-900/50 bg-purple-50/40 dark:bg-purple-950/20 p-4 flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              Admins
            </span>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {isLoading && members.length === 0 ? (
                <div className="h-7 w-10 rounded bg-purple-200/60 dark:bg-purple-900/40 animate-pulse" />
              ) : (
                stats.adminsCount
              )}
            </div>
          </div>
          <div className="flex size-8 items-center justify-center rounded-md border border-purple-200/70 bg-white/80 text-purple-600">
            <Shield className="size-4" />
          </div>
        </div>

        <div className="rounded-md border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 p-4 flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              Pending Invites
            </span>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {isLoading && invites.length === 0 ? (
                <div className="h-7 w-10 rounded bg-amber-200/60 dark:bg-amber-900/40 animate-pulse" />
              ) : (
                stats.pendingInvitesCount
              )}
            </div>
          </div>
          <div className="flex size-8 items-center justify-center rounded-md border border-amber-200/80 bg-white/80 text-amber-600">
            <Clock className="size-4" />
          </div>
        </div>

        <div className="rounded-md border border-sky-200/80 dark:border-sky-900/50 bg-sky-50/40 dark:bg-sky-950/20 p-4 flex items-start justify-between">
          <div>
            <span className="text-xs font-medium text-slate-600 dark:text-zinc-300">
              Total Invites
            </span>
            <div className="mt-1.5 text-2xl font-bold text-slate-900 dark:text-zinc-100 tabular-nums">
              {isLoading && invites.length === 0 ? (
                <div className="h-7 w-10 rounded bg-sky-200/60 dark:bg-sky-900/40 animate-pulse" />
              ) : (
                stats.totalInvitesCount
              )}
            </div>
          </div>
          <div className="flex size-8 items-center justify-center rounded-md border border-sky-200/80 bg-white/80 text-sky-600">
            <Mail className="size-4" />
          </div>
        </div>
      </div>

      {/* Tabs Bar & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60 p-1 flex items-center gap-1.5 w-full sm:w-fit">
          <button
            type="button"
            onClick={() => {
              setSubTab("members");
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              subTab === "members"
                ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200/80 dark:border-zinc-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>Members</span>
            <span className="inline-flex items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground leading-none">
              {stats.totalMembers}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSubTab("invitations");
              setPage(1);
            }}
            className={`inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              subTab === "invitations"
                ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 border border-slate-200/80 dark:border-zinc-700 shadow-2xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>Invitations</span>
            {stats.pendingInvitesCount > 0 && (
              <span className="inline-flex items-center justify-center rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                {stats.pendingInvitesCount}
              </span>
            )}
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <Input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={subTab === "members" ? "Search members..." : "Search invitations..."}
            className="h-9.5 pl-9.5 text-xs bg-white dark:bg-zinc-900"
          />
        </div>
      </div>

      {/* Mobile Member Cards (shown on < sm) */}
      {subTab === "members" && (
        <div className="space-y-3 sm:hidden">
          {paginatedMembers.length === 0 ? (
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-10 text-center text-xs text-slate-400">
              No members found.
            </div>
          ) : (
            paginatedMembers.map((member) => {
              const isSelf =
                Boolean(currentUserEmail) &&
                member.email.toLowerCase() === currentUserEmail;
              const isActive = member.status === "Active";
              const initials = member.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2);

              return (
                <div
                  key={`mobile-${member.id}`}
                  className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-md overflow-hidden bg-primary/10 text-primary font-bold text-xs border border-primary/15">
                        {member.avatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.avatar}
                            alt={member.name}
                            className="size-full object-cover"
                          />
                        ) : (
                          initials
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {member.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {member.email}
                        </div>
                      </div>
                    </div>
                    {renderStatusControl(member, isSelf)}
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {renderRoleControl(member, isSelf)}

                    {isAdmin && !isSelf && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveMember(member.id, member.name)}
                        className="h-7 gap-1 px-2.5 text-[11px] font-semibold rounded-md border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="size-3" />
                        <span>Delete</span>
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Mobile Cards: Invitations */}
      {subTab === "invitations" && (
        <div className="space-y-2.5 sm:hidden">
          {paginatedInvites.length === 0 ? (
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 py-10 px-4 text-center space-y-2">
              <div className="mx-auto flex size-11 items-center justify-center rounded-md bg-primary/10 border border-primary/15 text-primary">
                <Mail className="size-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                No Invitations Found
              </h3>
              <p className="text-xs text-slate-500">
                Send an invite to add team members or administrators.
              </p>
            </div>
          ) : (
            paginatedInvites.map((inv) => (
              <div
                key={inv.id}
                className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2.5 shadow-2xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                      {inv.email}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Invited{" "}
                      {new Date(inv.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                    <Clock className="size-2.5" />
                    <span>{inv.status}</span>
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                  <span className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                    {inv.role}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleCopyInviteLink(inv)}
                      className="h-7 gap-1 text-[11px] px-2.5 cursor-pointer rounded-md"
                    >
                      <Copy className="size-3" />
                      <span>Copy</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => handleRevokeInvite(inv.id)}
                      className="h-7 gap-1 text-[11px] px-2.5 text-rose-600 hover:bg-rose-50 cursor-pointer rounded-md"
                    >
                      <Trash2 className="size-3" />
                      <span>Revoke</span>
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Mobile Single-Row Pagination */}
      {activeListLength > 0 && (
        <div className="flex sm:hidden items-center justify-between gap-2 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3 py-2 text-xs text-slate-500 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-2 shrink-0">
            <span className="whitespace-nowrap">
              <strong className="text-slate-900 dark:text-zinc-100">{startIdx}</strong>–
              <strong className="text-slate-900 dark:text-zinc-100">{endIdx}</strong> of{" "}
              <strong className="text-slate-900 dark:text-zinc-100">{activeListLength}</strong>
            </span>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Rows per page"
              className="h-7 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 text-xs font-semibold text-slate-800 dark:text-zinc-100 outline-none cursor-pointer"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
            </select>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex size-7 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-500 disabled:opacity-40 cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`flex size-7 items-center justify-center rounded-md text-xs font-semibold cursor-pointer ${
                  pNum === safePage
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300"
                }`}
              >
                {pNum}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex size-7 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-500 disabled:opacity-40 cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden sm:block rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
        <div className="overflow-x-auto">
          {subTab === "members" ? (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/70 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort("member")}
                      className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer uppercase"
                    >
                      Member <ChevronsUpDown className="size-3 opacity-50" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort("role")}
                      className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer uppercase"
                    >
                      Role <ChevronsUpDown className="size-3 opacity-50" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort("status")}
                      className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer uppercase"
                    >
                      Status <ChevronsUpDown className="size-3 opacity-50" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort("joined")}
                      className="inline-flex items-center gap-1 hover:text-slate-700 cursor-pointer uppercase"
                    >
                      Joined <ChevronsUpDown className="size-3 opacity-50" />
                    </button>
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center justify-end gap-1">Actions <ChevronsUpDown className="size-3 opacity-50" /></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {paginatedMembers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center">
                      <div className="mx-auto max-w-sm space-y-2.5 px-4">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-primary/10 border border-primary/15 text-primary">
                          <Users className="size-5" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                          No Members Found
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                          Send an invite to add team members or administrators to your organization.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedMembers.map((member) => {
                    const isSelf =
                      Boolean(currentUserEmail) &&
                      member.email.toLowerCase() === currentUserEmail;
                    const initials = member.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase()
                      .slice(0, 2);
                    const joinedLabel = new Date(member.joinedAt).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    });

                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-md overflow-hidden bg-primary/10 text-primary font-bold text-xs border border-primary/15">
                              {member.avatar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={member.avatar}
                                  alt={member.name}
                                  className="size-full object-cover"
                                />
                              ) : (
                                initials
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-slate-900 dark:text-zinc-100 truncate">
                                  {member.name}
                                </span>
                                {isSelf && (
                                  <span className="inline-flex items-center rounded-md bg-slate-100 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                                    You
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {member.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {renderRoleControl(member, isSelf)}
                        </td>
                        <td className="py-3 px-4">
                          {renderStatusControl(member, isSelf)}
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                          {joinedLabel}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {!isAdmin || isSelf ? (
                            <span className="text-slate-400 font-medium px-2">—</span>
                          ) : (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoveMember(member.id, member.name)}
                              className="h-7 gap-1.5 px-2.5 text-[11px] font-semibold rounded-md border-rose-200 bg-rose-50/70 text-rose-600 hover:bg-rose-100 hover:text-rose-700 dark:border-rose-800 dark:bg-rose-950/30 dark:text-rose-400 dark:hover:bg-rose-950/60 cursor-pointer"
                            >
                              <Trash2 className="size-3" />
                              <span>Delete</span>
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200/70 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1">Invitee <ChevronsUpDown className="size-3 opacity-50" /></span>
                  </th>
                  <th className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1">Role <ChevronsUpDown className="size-3 opacity-50" /></span>
                  </th>
                  <th className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1">Status <ChevronsUpDown className="size-3 opacity-50" /></span>
                  </th>
                  <th className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1">Invited On <ChevronsUpDown className="size-3 opacity-50" /></span>
                  </th>
                  <th className="py-3.5 px-4 text-right">
                    <span className="inline-flex items-center justify-end gap-1">Actions <ChevronsUpDown className="size-3 opacity-50" /></span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                {paginatedInvites.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-16 text-center">
                      <div className="mx-auto max-w-sm space-y-2.5 px-4">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-primary/10 border border-primary/15 text-primary">
                          <Mail className="size-5" />
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                          No Invitations Found
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-zinc-400 leading-relaxed">
                          Send an invite to add team members or administrators to your organization.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedInvites.map((inv) => (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-semibold text-slate-900 dark:text-zinc-100">
                        {inv.email}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                          {inv.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          <Clock className="size-3" />
                          <span>{inv.status}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-500">
                        {new Date(inv.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleCopyInviteLink(inv)}
                          className="h-7 gap-1 text-[11px] cursor-pointer"
                        >
                          <Copy className="size-3" />
                          <span>Copy Link</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleRevokeInvite(inv.id)}
                          className="h-7 gap-1 text-[11px] text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="size-3" />
                          <span>Revoke</span>
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer matching HR Table */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200/70 dark:border-zinc-800 px-4 py-3 text-xs text-slate-500 bg-white dark:bg-zinc-900 overflow-x-auto scrollbar-none">
          <div className="flex items-center gap-3 shrink-0">
            <span className="whitespace-nowrap">
              Showing <strong className="text-slate-900 dark:text-zinc-100">{startIdx}</strong> to{" "}
              <strong className="text-slate-900 dark:text-zinc-100">{endIdx}</strong> of{" "}
              <strong className="text-slate-900 dark:text-zinc-100">{activeListLength}</strong>{" "}
              entries
            </span>
            <span className="h-4 w-px bg-slate-200 dark:bg-zinc-700" />
            <div className="flex items-center gap-2">
              <span className="whitespace-nowrap">Per page:</span>
              <Select
                value={String(pageSize)}
                onValueChange={(val) => {
                  setPageSize(Number(val));
                  setPage(1);
                }}
              >
                <SelectTrigger
                  aria-label="Rows per page"
                  className="h-8 w-auto min-w-[68px] gap-1.5 rounded-md border-slate-200 dark:border-zinc-700 bg-slate-50/80 dark:bg-zinc-800/70 px-2.5 text-xs font-semibold text-slate-800 dark:text-zinc-100 shadow-none"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start" side="top" className="min-w-[88px]">
                  {[10, 25, 50].map((size) => (
                    <SelectItem key={size} value={String(size)} className="text-xs">
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="flex size-8 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" />
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
              <button
                key={pNum}
                type="button"
                onClick={() => setPage(pNum)}
                className={`flex size-8 items-center justify-center rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                  pNum === safePage
                    ? "bg-primary text-primary-foreground shadow-2xs"
                    : "border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-50"
                }`}
              >
                {pNum}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="flex size-8 items-center justify-center rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 text-slate-500 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              aria-label="Next page"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      <InviteMemberSheet
        isOpen={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        organisationId={activeOrgId}
        organizationName={activeOrg?.name}
        onInvited={(inviteLink) => {
          fetchMembers();
          setSubTab("invitations");
          showToast(
            inviteLink
              ? "Invitation sent! You can also copy the invite link below."
              : "Invitation sent!"
          );
        }}
      />
    </div>
  );
}
