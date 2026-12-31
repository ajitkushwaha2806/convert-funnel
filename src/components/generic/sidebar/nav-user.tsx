"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RolesService } from "@/services/roles.service";
import { ROLES_QUERY_KEYS } from "@/components/pages/roles";
import { getRoleDisplayMeta } from "@/helpers/role-badge.helper";
import { useOrganisation } from "@/contexts/organisation-context";
import { Building2, ChevronRightIcon, LogOutIcon } from "lucide-react";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface AuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
}

export function NavUser() {
  const router = useRouter();
  const { isMobile } = useSidebar();
  const { activeOrg, isLoading: orgLoading } = useOrganisation();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [userLoading, setUserLoading] = useState(true);
  const role = activeOrg?.role;
  const { data: rolesData } = useQuery({
    queryKey: ROLES_QUERY_KEYS.byOrg(activeOrg?.id),
    enabled: Boolean(activeOrg?.id),
    queryFn: () => RolesService.listRoles(activeOrg!.id),
  });
  const roleMeta = getRoleDisplayMeta(
    rolesData?.roles ?? [],
    activeOrg?.roleKey || role
  );
  const roleLabel = activeOrg?.roleName || (role ? roleMeta.name : "");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {})
      .finally(() => setUserLoading(false));
  }, []);

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/sign-in");
    router.refresh();
  };

  if (userLoading || orgLoading || !user) {
    return (
      <SidebarMenu className="group-data-[collapsible=icon]:items-center">
        <SidebarMenuItem>
          <div className="flex h-[50px] w-full items-center gap-3 rounded-md border border-slate-200/70 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/50 p-2 animate-pulse group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:mx-auto">
            <div className="size-8 shrink-0 rounded-md bg-slate-200/80 dark:bg-zinc-800" />
            <div className="flex-1 min-w-0 space-y-1.5 group-data-[collapsible=icon]:hidden">
              <div className="flex items-center gap-1.5">
                <div className="h-3 w-20 rounded bg-slate-200/80 dark:bg-zinc-800" />
                <div className="h-3.5 w-11 rounded bg-slate-200/70 dark:bg-zinc-800" />
              </div>
              <div className="h-2.5 w-28 rounded bg-slate-200/60 dark:bg-zinc-800/80" />
            </div>
          </div>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  }

  const name = user.name;
  const email = user.email;
  const initials = user.name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <SidebarMenu className="group-data-[collapsible=icon]:items-center">
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <SidebarMenuButton
              tooltip={name}
              className="group h-auto w-full items-center gap-3 overflow-hidden rounded-md border border-slate-200/70 dark:border-zinc-800 hover:border-slate-300 bg-slate-50/70 hover:bg-slate-100/80 dark:bg-zinc-900/50 dark:hover:bg-zinc-800/70 p-2 shadow-2xs transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 group-data-[collapsible=icon]:p-0 group-data-[collapsible=icon]:size-9 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:border-transparent group-data-[collapsible=icon]:bg-transparent"
            >
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md overflow-hidden bg-primary text-primary-foreground text-xs font-bold shadow-2xs ring-1 ring-primary/20 transition-transform duration-200 group-hover:scale-105">
                {user.avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.avatar}
                    alt={name}
                    className="size-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>

              <div className="grid flex-1 min-w-0 text-left leading-tight group-data-[collapsible=icon]:hidden">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate text-xs font-semibold tracking-tight text-slate-900 dark:text-zinc-100 group-hover:text-primary transition-colors">
                    {name}
                  </span>
                  {roleLabel && (
                    <span
                      className={`shrink-0 px-1.5 py-0.5 rounded-sm text-[9.5px] font-bold tracking-tight border ${roleMeta.badgeClass}`}
                    >
                      {roleLabel}
                    </span>
                  )}
                </div>
                {email && (
                  <span className="truncate text-[11px] font-medium text-slate-500 dark:text-zinc-400 mt-0.5">
                    {email}
                  </span>
                )}
              </div>

              <ChevronRightIcon className="size-4 shrink-0 text-slate-400 transition-transform duration-200 group-hover:text-slate-700 group-data-[collapsible=icon]:hidden" />
            </SidebarMenuButton>
          </DropdownMenuTrigger>

          <DropdownMenuContent
            className="w-[260px] rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl p-1.5 shadow-2xl"
            side={isMobile ? "bottom" : "right"}
            align="end"
            sideOffset={10}
          >
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-3 p-2.5 text-left">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md overflow-hidden bg-primary text-primary-foreground text-sm font-bold shadow-xs">
                    {user.avatar ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.avatar}
                        alt={name}
                        className="size-full object-cover"
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="grid flex-1 min-w-0 text-left leading-tight">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="truncate text-xs font-semibold text-slate-900 dark:text-zinc-100">
                        {name}
                      </span>
                      {roleLabel && (
                        <span
                          className={`shrink-0 px-1.5 py-0.5 rounded-sm text-[10px] font-bold border ${roleMeta.badgeClass}`}
                        >
                          {roleLabel}
                        </span>
                      )}
                    </div>
                    {email && (
                      <span className="truncate text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                        {email}
                      </span>
                    )}
                  </div>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator className="my-1" />

            <DropdownMenuItem
              onClick={() => router.push("/build-organization")}
              className="flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-medium cursor-pointer"
            >
              <Building2 className="size-3.5 text-slate-500" />
              <span>Add New Organization</span>
            </DropdownMenuItem>

            <DropdownMenuSeparator className="my-1" />

            <DropdownMenuItem
              onClick={handleSignOut}
              className="flex items-center gap-2 px-2.5 py-2 rounded-md text-xs font-semibold text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-950/40 cursor-pointer"
            >
              <LogOutIcon className="size-3.5" />
              <span>Sign Out</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
