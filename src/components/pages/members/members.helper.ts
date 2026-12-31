import type { PaginationMeta } from "@/components/pages/leads/leads.types";
import type { InviteItem, MemberItem, MemberStatusFilter } from "./members.types";

export function filterMembersList(
  members: MemberItem[],
  search: string,
  statusFilter: MemberStatusFilter
): MemberItem[] {
  const q = search.trim().toLowerCase();
  return members.filter((member) => {
    if (statusFilter !== "all" && member.status !== statusFilter) {
      return false;
    }
    if (!q) return true;
    return (
      member.name.toLowerCase().includes(q) ||
      member.email.toLowerCase().includes(q) ||
      member.role.toLowerCase().includes(q)
    );
  });
}

export function filterInvitesList(
  invites: InviteItem[],
  search: string
): InviteItem[] {
  const q = search.trim().toLowerCase();
  if (!q) return invites;
  return invites.filter(
    (inv) =>
      inv.email.toLowerCase().includes(q) ||
      inv.role.toLowerCase().includes(q) ||
      inv.invitedByName.toLowerCase().includes(q)
  );
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): { pagedItems: T[]; pagination: PaginationMeta } {
  const totalCount = items.length;
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    pagedItems: items.slice(start, start + pageSize),
    pagination: {
      page: safePage,
      pageSize,
      totalCount,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
    },
  };
}

export function formatMemberDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
