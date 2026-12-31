import { createElement } from "react";
import type { RoleDTO } from "@/services/rbac.service";
import type { GlobalTabItem } from "@/components/global";
import { ROLE_TAB_COLORS, ROLES_FORMATTERS } from "./roles.constants";
import type { PermissionGroupDefinition } from "@/constants/rbac.constants";
import { BadgeCheck, Blocks, CreditCard, Eye, FileAudio, GitBranch, Headphones, IndianRupee, KeyRound, Laptop, LogOut, Pencil, PhoneCall, PieChart, PlusCircle, Power, Settings, ShieldCheck, Sparkles, Trash2, UserCheck, UserCog, Users, type LucideIcon } from "lucide-react";

const ROLE_TAB_ICONS = [
  ShieldCheck,
  Users,
  Headphones,
  Sparkles,
  KeyRound,
  BadgeCheck,
] as const;

const PERMISSION_ICON_BY_KEY: Record<string, LucideIcon> = {
  "leads.view_own": Eye,
  "leads.view_all": Users,
  "leads.create": PlusCircle,
  "leads.edit": Pencil,
  "leads.assign": UserCheck,
  "leads.delete": Trash2,
  "dialer.use": PhoneCall,
  "recordings.view": FileAudio,
  "distribution.manage": GitBranch,
  "reporting.view": PieChart,
  "payments.view": IndianRupee,
  "payments.manage": CreditCard,
  "integrations.manage": Blocks,
  "members.view": Users,
  "members.manage": UserCheck,
  "members.assign_role": UserCog,
  "members.toggle_status": Power,
  "members.sessions_view": Laptop,
  "members.sessions_revoke": LogOut,
  "roles.manage": ShieldCheck,
  "org.settings": Settings,
};

export function getPermissionRowIcon(permissionKey: string) {
  const Icon = PERMISSION_ICON_BY_KEY[permissionKey] ?? ShieldCheck;
  return createElement(Icon, { className: "size-4" });
}

export function getTotalPermissionsCount(
  permissionGroups: PermissionGroupDefinition[]
): number {
  let count = 0;
  for (const group of permissionGroups) {
    count += group.permissions.length;
  }
  return count;
}

export function buildRoleTabs(
  roles: RoleDTO[],
  totalPermissionsCount: number
): GlobalTabItem[] {
  return roles.map((role, index) => {
    const Icon = ROLE_TAB_ICONS[index % ROLE_TAB_ICONS.length];
    const colorClass = ROLE_TAB_COLORS[index % ROLE_TAB_COLORS.length];

    return {
      id: role.id,
      label: role.name,
      icon: createElement(Icon, { className: "size-3.5" }),
      iconBoxClassName: colorClass,
      badge: ROLES_FORMATTERS.permissionRatio(
        role.permissions.length,
        totalPermissionsCount
      ),
    };
  });
}

export function getSelectedRole(
  roles: RoleDTO[],
  selectedRoleId: string
): RoleDTO | null {
  if (roles.length === 0) return null;
  return roles.find((r) => r.id === selectedRoleId) ?? roles[0];
}
