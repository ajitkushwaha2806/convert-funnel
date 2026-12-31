import { INTEGRATIONS_COPY } from "./integrations.constants";
import type { OrgMember, RazorpayAccount, RazorpayFormState } from "./integrations.types";

export function buildMemberToAccountMap(
  accounts: RazorpayAccount[]
): Map<string, RazorpayAccount> {
  const map = new Map<string, RazorpayAccount>();
  for (const acc of accounts) {
    for (const memberId of acc.assignedMemberIds) {
      map.set(memberId, acc);
    }
  }
  return map;
}

export function buildMembersByIdMap(
  members: OrgMember[]
): Map<string, OrgMember> {
  const map = new Map<string, OrgMember>();
  for (const member of members) {
    map.set(member.id, member);
  }
  return map;
}

export function getAssignedMembersForAccount(
  account: RazorpayAccount,
  membersById: Map<string, OrgMember>
): OrgMember[] {
  const result: OrgMember[] = [];
  for (const memberId of account.assignedMemberIds) {
    const member = membersById.get(memberId);
    if (member) {
      result.push(member);
    }
  }
  return result;
}

export function filterMembersByQuery(
  members: OrgMember[],
  search: string
): OrgMember[] {
  const q = search.trim().toLowerCase();
  if (!q) return members;
  return members.filter(
    (member) =>
      member.name.toLowerCase().includes(q) ||
      member.email.toLowerCase().includes(q)
  );
}

export function getIntegrationValidationError(
  formState: RazorpayFormState,
  isEditing: boolean
): string | null {
  if (!formState.label.trim()) {
    return INTEGRATIONS_COPY.REQUIRED_LABEL_ERROR;
  }
  if (!isEditing && (!formState.keyId.trim() || !formState.keySecret.trim())) {
    return INTEGRATIONS_COPY.REQUIRED_CREDENTIALS_ERROR;
  }
  return null;
}
