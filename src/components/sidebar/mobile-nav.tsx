"use client";

import { usePathname, useRouter } from "next/navigation";
import { BarChart3, Menu, PlusCircle, Table2, TrendingUp, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "@/components/ui/sidebar";
import { useOrganisation } from "@/contexts/organisation-context";

interface MobileNavProps {
  onAddLead: () => void;
}

export function MobileNav({ onAddLead }: MobileNavProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { toggleSidebar } = useSidebar();
  const { activeOrg, isLoading: orgLoading } = useOrganisation();
  const isAdmin = !orgLoading && activeOrg?.role !== "Member";

  const items = [
    {
      label: "Leads",
      icon: Table2,
      isActive: pathname.startsWith("/leads"),
      onClick: () => router.push("/leads"),
    },
    {
      label: "My Sales",
      icon: TrendingUp,
      isActive: pathname.startsWith("/my-sales"),
      onClick: () => router.push("/my-sales"),
    },
    ...(isAdmin
      ? [
          {
            label: "Analytics",
            icon: BarChart3,
            isActive: pathname.startsWith("/admin/analytics"),
            onClick: () => router.push("/admin/analytics"),
          },
          {
            label: "Members",
            icon: Users,
            isActive: pathname.startsWith("/admin/members"),
            onClick: () => router.push("/admin/members"),
          },
        ]
      : []),
    {
      label: "Add Lead",
      icon: PlusCircle,
      isActive: false,
      onClick: onAddLead,
    },
    {
      label: "More",
      icon: Menu,
      isActive: false,
      onClick: toggleSidebar,
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 left-0 right-0 h-16 bg-white/95 dark:bg-zinc-950/95 backdrop-blur-xl border-t border-slate-200/70 dark:border-zinc-800 flex items-center justify-around px-2 md:hidden z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.04)]"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            className={cn(
              "flex flex-col items-center justify-center flex-1 min-w-0 h-full py-1 text-slate-500 transition-all duration-200 select-none active:scale-95 group cursor-pointer",
              item.isActive ? "text-primary font-semibold" : "hover:text-slate-900"
            )}
          >
            <Icon
              className={cn(
                "size-[20px] shrink-0 transition-transform duration-200",
                item.isActive
                  ? "text-primary stroke-[2.2]"
                  : "text-slate-500 stroke-[1.8] group-hover:text-slate-900"
              )}
            />
            <span
              className={cn(
                "text-[11px] leading-tight mt-1 tracking-tight truncate max-w-full px-0.5 text-center",
                item.isActive ? "text-primary font-semibold" : "text-slate-500 font-medium"
              )}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
