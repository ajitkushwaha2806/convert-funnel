import { createElement } from "react";
import type { RoleDTO } from "@/services/rbac.service";
import { normalizeRoleKey } from "@/constants/rbac.constants";
import { BadgeCheck, Headphones, KeyRound, Shield, Sparkles, Users, type LucideIcon } from "lucide-react";

const ROLE_BADGE_STYLES = [
  "bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800 dark:hover:bg-purple-900/50",
  "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800 dark:hover:bg-amber-900/50",
  "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800 dark:hover:bg-sky-900/50",
  "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 dark:hover:bg-emerald-900/50",
  "bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/80 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800 dark:hover:bg-rose-900/50",
  "bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100/80 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800 dark:hover:bg-indigo-900/50",
] as const;

const ROLE_TEXT_COLORS = [
  "text-purple-700 dark:text-purple-300",
  "text-amber-700 dark:text-amber-300",
  "text-sky-700 dark:text-sky-300",
  "text-emerald-700 dark:text-emerald-300",
  "text-rose-700 dark:text-rose-300",
  "text-indigo-700 dark:text-indigo-300",
] as const;

const ROLE_ICONS: LucideIcon[] = [
  Shield,
  Users,
  Headphones,
  Sparkles,
  KeyRound,
  BadgeCheck,
];

function formatFallbackRoleName(roleKey: string): string {
  return roleKey
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

export function getRoleDisplayMeta(roles: RoleDTO[], rawRole?: string | null) {
  const key = normalizeRoleKey(rawRole);
  const idx = roles.findIndex((r) => r.key === key);
  const paletteIdx = idx >= 0 ? idx % ROLE_BADGE_STYLES.length : 2;
  const matched = idx >= 0 ? roles[idx] : null;
  const Icon = ROLE_ICONS[paletteIdx];

  return {
    key,
    name: matched?.name || formatFallbackRoleName(key),
    badgeClass: ROLE_BADGE_STYLES[paletteIdx],
    textClass: ROLE_TEXT_COLORS[paletteIdx],
    icon: createElement(Icon, { className: "size-3 shrink-0" }),
    menuIcon: createElement(Icon, { className: "size-3.5 shrink-0" }),
  };
}
