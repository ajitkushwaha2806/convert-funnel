"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Blocks,
  Briefcase,
  Download,
  GitBranch,
  Headphones,
  IndianRupee,
  PieChart,
  PlusCircle,
  Settings,
  ShieldCheck,
  Table2,
  TrendingUp,
  Users,
} from "lucide-react";
import { NavUser } from "./nav-user";
import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar,
} from "@/components/ui/sidebar";

interface AppSidebarProps {
  onAddLead: () => void;
}

export function AppSidebar({ onAddLead }: AppSidebarProps) {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();
  const { activeOrg, isLoading: orgLoading } = useOrganisation();
  const canViewMySales = !orgLoading && hasPermission(activeOrg, PERMISSIONS.MY_SALES_VIEW);
  const canViewServices = !orgLoading && hasPermission(activeOrg, PERMISSIONS.SERVICES_VIEW);
  const canViewReporting = !orgLoading && hasPermission(activeOrg, PERMISSIONS.REPORTING_VIEW);
  const canViewMembers = !orgLoading && hasPermission(activeOrg, PERMISSIONS.MEMBERS_VIEW);
  const canManageRoles = !orgLoading && hasPermission(activeOrg, PERMISSIONS.ROLES_MANAGE);
  const canManageDistribution = !orgLoading && hasPermission(activeOrg, PERMISSIONS.DISTRIBUTION_MANAGE);
  const canViewPayments = !orgLoading && hasPermission(activeOrg, PERMISSIONS.PAYMENTS_VIEW);
  const canManageIntegrations = !orgLoading && hasPermission(activeOrg, PERMISSIONS.INTEGRATIONS_MANAGE);

  const closeMobileIfNeeded = () => {
    if (isMobile) setOpenMobile(false);
  };

  const mainItems = [
    {
      id: "my-leads",
      href: "/",
      title: "My Lead Desk",
      icon: Headphones,
      isActive: pathname === "/" || pathname.startsWith("/my-leads"),
    },
    ...(canViewMySales
      ? [
          {
            id: "my-sales",
            href: "/my-sales",
            title: "My Sales",
            icon: TrendingUp,
            isActive: pathname.startsWith("/my-sales"),
          },
        ]
      : []),
    ...(canViewServices
      ? [
          {
            id: "services",
            href: "/services",
            title: "Services",
            icon: Briefcase,
            isActive: pathname.startsWith("/services"),
          },
        ]
      : []),
    {
      id: "leads",
      href: "/leads",
      title: "Leads & Pipeline",
      icon: Table2,
      isActive: pathname.startsWith("/leads"),
    },
    ...(canViewReporting
      ? [
          {
            id: "reporting",
            href: "/reporting",
            title: "Reporting",
            icon: PieChart,
            isActive: pathname.startsWith("/reporting"),
          },
        ]
      : []),
    ...(canViewMembers
      ? [
          {
            id: "members",
            href: "/members",
            title: "Members",
            icon: Users,
            isActive: pathname.startsWith("/members"),
          },
        ]
      : []),
    ...(canManageRoles
      ? [
          {
            id: "roles",
            href: "/roles",
            title: "Roles & Permissions",
            icon: ShieldCheck,
            isActive: pathname.startsWith("/roles"),
          },
        ]
      : []),
    ...(canManageDistribution
      ? [
          {
            id: "lead-distribution",
            href: "/lead-distribution",
            title: "Lead Distribution",
            icon: GitBranch,
            isActive: pathname.startsWith("/lead-distribution"),
          },
        ]
      : []),
    ...(canViewPayments
      ? [
          {
            id: "payments",
            href: "/payments",
            title: "Payment Links",
            icon: IndianRupee,
            isActive: pathname.startsWith("/payments"),
          },
        ]
      : []),
    ...(canManageIntegrations
      ? [
          {
            id: "integrations",
            href: "/integrations",
            title: "Integrations",
            icon: Blocks,
            isActive: pathname.startsWith("/integrations"),
          },
        ]
      : []),
    {
      id: "downloads",
      href: "/downloads",
      title: "Downloads",
      icon: Download,
      isActive: pathname.startsWith("/downloads"),
    },
    {
      id: "settings",
      href: "/settings",
      title: "Settings",
      icon: Settings,
      isActive: pathname.startsWith("/settings"),
    },
  ];

  const actionItems = [
    {
      id: "add-lead",
      title: "Add Restaurant Lead",
      icon: PlusCircle,
      onClick: () => {
        onAddLead();
        closeMobileIfNeeded();
      },
    },
  ];

  return (
    <Sidebar collapsible="icon" className="bg-sidebar border-r border-sidebar-border">
      {/* Brand Banner Header matching HRBook Sidebar */}
      <SidebarHeader className="p-0 group-data-[collapsible=icon]:p-2 group-data-[collapsible=icon]:items-center">
        <Link
          href="/"
          onClick={closeMobileIfNeeded}
          className="block w-full rounded-none overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-primary group/logo cursor-pointer"
        >
          {/* Wide Brand Banner (Expanded Sidebar) */}
          <div className="w-full h-[78px] overflow-hidden bg-[#cb604e] flex items-center justify-center group-data-[collapsible=icon]:hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/leadio-sidebar-banner.jpg"
              alt="Leadio - WhatsApp Leads, Straight to Sheets."
              className="w-[168px] h-[168px] shrink-0 object-contain object-center group-hover/logo:scale-[1.03] transition-transform"
            />
          </div>

          {/* Square Icon (Collapsed Sidebar) */}
          <div className="hidden group-data-[collapsible=icon]:flex size-9 p-1 rounded-md overflow-hidden bg-primary items-center justify-center mx-auto">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo.png"
              alt="Leadio"
              className="size-full object-contain"
            />
          </div>
        </Link>
      </SidebarHeader>

      <SidebarSeparator className="mx-0 my-0 bg-sidebar-border group-data-[collapsible=icon]:mx-1" />

      <SidebarContent className="px-1.5 py-1 group-data-[collapsible=icon]:px-0">
        {/* Main Navigation */}
        <SidebarGroup className="px-3 py-2 group-data-[collapsible=icon]:px-0">
          <SidebarGroupLabel className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase select-none group-data-[collapsible=icon]:hidden">
            Workspace
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
            {orgLoading ? (
              [1, 2].map((idx) => (
                <SidebarMenuItem key={`nav-skel-${idx}`}>
                  <div className="flex items-center gap-3.5 rounded-md px-3.5 py-2.5 animate-pulse group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:mx-auto">
                    <div className="size-[18px] rounded bg-slate-200/80 dark:bg-zinc-800 shrink-0" />
                    <div className="h-3.5 w-28 rounded bg-slate-200/80 dark:bg-zinc-800 group-data-[collapsible=icon]:hidden" />
                  </div>
                </SidebarMenuItem>
              ))
            ) : (
              mainItems.map((item) => {
                const Icon = item.icon;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      href={item.href}
                      isActive={item.isActive}
                      tooltip={item.title}
                      onClick={closeMobileIfNeeded}
                      className={`group/btn relative flex flex-row items-center gap-3.5 rounded-md px-3.5 py-2.5 text-[13.5px] font-medium transition-all duration-150 ease-out hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:mx-auto ${item.isActive
                          ? "bg-primary/10 text-primary font-semibold shadow-xs before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:rounded-r-md before:bg-primary group-data-[collapsible=icon]:before:hidden group-data-[collapsible=icon]:ring-1 group-data-[collapsible=icon]:ring-primary/30"
                          : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:text-slate-900 dark:hover:text-zinc-100"
                        }`}
                    >
                      <div
                        className={`flex size-5 items-center justify-center shrink-0 transition-colors ${item.isActive
                            ? "text-primary"
                            : "text-slate-400 group-hover/btn:text-slate-800 dark:group-hover/btn:text-zinc-200"
                          }`}
                      >
                        <Icon className={`size-[18px] ${item.isActive ? "stroke-[2.2]" : "stroke-[1.8]"}`} />
                      </div>
                      <span className="flex-1 text-left truncate group-data-[collapsible=icon]:hidden">
                        {item.title}
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })
            )}
          </SidebarMenu>
        </SidebarGroup>

        <SidebarSeparator className="mx-3 my-1 bg-sidebar-border group-data-[collapsible=icon]:mx-1" />

        {/* Quick Actions */}
        <SidebarGroup className="px-3 py-2 group-data-[collapsible=icon]:px-0">
          <SidebarGroupLabel className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-slate-400 uppercase select-none group-data-[collapsible=icon]:hidden">
            Quick Actions
          </SidebarGroupLabel>
          <SidebarMenu className="gap-1.5 group-data-[collapsible=icon]:items-center">
            {actionItems.map((item) => {
              const Icon = item.icon;
              return (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    onClick={item.onClick}
                    className="group/btn relative flex items-center gap-3.5 rounded-md px-3.5 py-2.5 text-[13.5px] font-medium text-slate-600 dark:text-zinc-400 hover:bg-slate-100/80 dark:hover:bg-zinc-800/70 hover:text-slate-900 dark:hover:text-zinc-100 transition-all duration-150 ease-out hover:translate-x-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:mx-auto"
                  >
                    <div className="flex size-5 items-center justify-center shrink-0 text-slate-400 group-hover/btn:text-primary transition-colors">
                      <Icon className="size-[18px] stroke-[1.8]" />
                    </div>
                    <span className="flex-1 text-left truncate group-data-[collapsible=icon]:hidden">
                      {item.title}
                    </span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              );
            })}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarSeparator className="mx-3 my-1.5 bg-sidebar-border group-data-[collapsible=icon]:mx-1" />

      <SidebarFooter className="p-3 pt-1.5 group-data-[collapsible=icon]:p-1.5 group-data-[collapsible=icon]:items-center flex flex-col gap-2">
        <NavUser />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
