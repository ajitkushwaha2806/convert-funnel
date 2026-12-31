export interface RazorpayAccount {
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

export interface OrgMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  status: string;
}

export interface RazorpayFormState {
  label: string;
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

export interface SaveRazorpayAccountInput {
  id?: string;
  organisationId: string;
  label: string;
  keyId?: string;
  keySecret?: string;
  webhookSecret?: string;
}

export interface ToggleRazorpayActiveInput {
  id: string;
  organisationId: string;
  isActive: boolean;
}

export interface AssignRazorpayMembersInput {
  id: string;
  organisationId: string;
  assignedMemberIds: string[];
}

export interface DeleteRazorpayAccountInput {
  id: string;
  organisationId: string;
}

export interface IntegrationsHeaderProps {
  accountCount: number;
  isRefreshing: boolean;
  onRefresh: () => void;
  onConnect: () => void;
}

export interface IntegrationCardProps {
  account: RazorpayAccount;
  assignedMembers: OrgMember[];
  isToggling: boolean;
  isDeleting: boolean;
  onAssign: (account: RazorpayAccount) => void;
  onEdit: (account: RazorpayAccount) => void;
  onToggleActive: (account: RazorpayAccount) => void;
  onDelete: (account: RazorpayAccount) => void;
}

export interface IntegrationFormDialogProps {
  open: boolean;
  editingAccount: RazorpayAccount | null;
  formState: RazorpayFormState;
  showSecret: boolean;
  isSaving: boolean;
  error: string;
  onOpenChange: (open: boolean) => void;
  onFieldChange: <K extends keyof RazorpayFormState>(
    field: K,
    value: RazorpayFormState[K]
  ) => void;
  onToggleShowSecret: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

export interface AssignMembersSheetProps {
  account: RazorpayAccount | null;
  members: OrgMember[];
  selectedMemberIds: string[];
  memberToAccountMap: Map<string, RazorpayAccount>;
  search: string;
  isSaving: boolean;
  onSearchChange: (value: string) => void;
  onToggleMember: (memberId: string) => void;
  onClose: () => void;
  onSave: () => void;
}
