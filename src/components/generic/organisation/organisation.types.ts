export interface Organisation {
  id: string;
  ownerId?: string;
  name: string;
  slug: string;
  logo: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  isDefault?: boolean;
  autoTriggerPaymentLinkOnDiscussion?: boolean;
  followUpMissedAction?: "wait_for_owner" | "return_to_godown";
  followUpGraceMinutes?: number;
  role?: "Admin" | "Member";
  roleKey?: string;
  roleName?: string;
  permissions?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrganisationInput {
  ownerId?: string;
  name: string;
  logo?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  autoTriggerPaymentLinkOnDiscussion?: boolean;
  followUpMissedAction?: "wait_for_owner" | "return_to_godown";
  followUpGraceMinutes?: number;
}

export interface UpdateOrganisationInput {
  name?: string;
  logo?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  autoTriggerPaymentLinkOnDiscussion?: boolean;
  followUpMissedAction?: "wait_for_owner" | "return_to_godown";
  followUpGraceMinutes?: number;
}
