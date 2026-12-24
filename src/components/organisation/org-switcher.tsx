"use client";

import { useRouter } from "next/navigation";
import { Building2, Check, ChevronsUpDown, Plus } from "lucide-react";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function OrgLogo({ logo, name }: { logo?: string; name: string }) {
  return (
    <div className="relative size-5 rounded-md overflow-hidden bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20">
      {logo && logo !== "/logo.png" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={name} className="size-full object-contain p-0.5" />
      ) : (
        <Building2 className="size-3 text-primary" />
      )}
    </div>
  );
}

export function OrgSwitcher({
  variant = "default",
}: {
  variant?: "default" | "subtitle";
}) {
  const router = useRouter();
  const { organisations, activeOrg, isLoading, switchOrganisation } = useOrganisation();

  if (isLoading) {
    if (variant === "subtitle") {
      return <span className="inline-block w-20 h-3 bg-slate-200/70 rounded animate-pulse" />;
    }
    return (
      <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-slate-200/70 bg-slate-100/50 animate-pulse text-xs text-slate-400">
        <Building2 className="size-3.5 opacity-50" />
        <span className="w-24 h-3 bg-slate-300/60 rounded" />
      </div>
    );
  }

  const orgName = activeOrg?.name || "Organization";
  const orgLogo = activeOrg?.logo || "/logo.png";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === "subtitle" ? (
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400 hover:text-primary transition-colors cursor-pointer"
            title="Switch or add organization"
          >
            <span className="truncate max-w-[190px]">{orgName}</span>
            <span className="text-[9px] leading-none">▾</span>
          </button>
        ) : (
          <button
            type="button"
            className="group flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200/80 dark:border-zinc-800 hover:border-primary/40 bg-white dark:bg-zinc-900 hover:bg-primary/5 transition-all shadow-2xs cursor-pointer max-w-[180px] sm:max-w-[240px]"
            title="Switch or add organization"
          >
            <OrgLogo logo={orgLogo} name={orgName} />

            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate group-hover:text-primary transition-colors">
                {orgName}
              </span>
              <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
            </div>

            <ChevronsUpDown className="size-3.5 text-slate-400 group-hover:text-primary shrink-0" />
          </button>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="start"
        sideOffset={8}
        className="w-64 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-xl p-1.5 shadow-xl"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
            Organizations
          </DropdownMenuLabel>

          {organisations.map((org) => {
            const isActive = org.id === activeOrg?.id;
            return (
              <DropdownMenuItem
                key={org.id}
                onClick={() => switchOrganisation(org.id)}
                className="flex items-center justify-between gap-2 px-2 py-2 rounded-md text-xs cursor-pointer"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <OrgLogo logo={org.logo} name={org.name} />
                  <span
                    className={`truncate ${
                      isActive
                        ? "font-bold text-primary"
                        : "font-medium text-slate-800 dark:text-zinc-200"
                    }`}
                  >
                    {org.name}
                  </span>
                </div>
                {isActive && <Check className="size-3.5 text-primary shrink-0" />}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1 bg-slate-200/60 dark:bg-zinc-800" />

        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() => router.push("/build-organization")}
            className="flex items-center gap-2 px-2 py-2 rounded-md text-xs font-semibold text-primary cursor-pointer"
          >
            <div className="size-5 rounded-md bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Plus className="size-3 text-primary" />
            </div>
            <span>Add Organization</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
