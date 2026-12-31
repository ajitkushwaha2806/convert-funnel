import type { RoleDTO } from "@/services/rbac.service";

export type MemberStatus = "Active" | "Inactive";
export type MembersSubTab = "members" | "invitations";
export type MemberStatusFilter = "all" | MemberStatus;

export interface MemberItem {
  id: string;
  userId?: string;
  organisationId?: string;
  name: string;
  email: string;
  role: string;
  status: MemberStatus;
  avatar?: string;
  joinedAt: string;
}

export interface InviteItem {
  id: string;
  organisationId?: string;
  email: string;
  role: string;
  token: string;
  status: "Pending" | "Accepted" | "Revoked";
  invitedByName: string;
  expiresAt?: string;
  createdAt: string;
}

export interface MembersStats {
  totalMembers: number;
  adminsCount: number;
  pendingInvitesCount: number;
  totalInvitesCount: number;
}

export interface MembersListResponse {
  members: MemberItem[];
  invites: InviteItem[];
  stats: MembersStats;
}

export interface UpdateMemberRoleInput {
  id: string;
  role: string;
  roleLabel?: string;
}

export interface UpdateMemberStatusInput {
  id: string;
  status: MemberStatus;
  memberName?: string;
}

export interface SendInviteInput {
  organisationId: string;
  email: string;
  role: string;
}

export interface SendInviteResponse {
  inviteLink?: string;
}

export interface MembersToastMessage {
  type: "success" | "error";
  text: string;
}

export interface MembersKpiCardsProps {
  totalMembers: number;
  activeCount: number;
  blockedCount: number;
  pendingInvitesCount: number;
}

export interface MemberRoleCellProps {
  member: MemberItem;
  roles: RoleDTO[];
  canAssignRoles: boolean;
  isSelf: boolean;
  isUpdating: boolean;
  onChangeRole: (memberId: string, roleKey: string, roleName: string) => void;
}

export interface MemberStatusCellProps {
  member: MemberItem;
  canToggleStatus: boolean;
  isSelf: boolean;
  isUpdating: boolean;
  onToggleStatus: (member: MemberItem) => void;
}

export interface InviteMemberSheetProps {
  open: boolean;
  organisationId?: string;
  organizationName?: string;
  onClose: () => void;
  onInvited: (inviteLink?: string) => void;
}
