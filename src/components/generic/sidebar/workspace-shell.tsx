"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOrganisation } from "@/contexts/organisation-context";
import { AddLeadModal } from "@/components/pages/leads/components/add-lead-modal";
import { OrgSwitcher } from "@/components/generic/organisation/org-switcher";
import { ThemeToggle } from "@/components/generic/theme/theme-provider";
import { FlagIssueButton } from "@/components/global/flag-issue-button";
import { AppSidebar } from "@/components/generic/sidebar/app-sidebar";
import { MobileNav } from "@/components/generic/sidebar/mobile-nav";
import { RemoteDialListener } from "@/components/generic/dialer/remote-dial-listener";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Lead } from "@/components/pages/leads/leads.types";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  Plus,
  Sparkles,
  X,
} from "lucide-react";

interface WorkspaceShellProps {
  children: ReactNode;
  notification?: {
    message: string;
    type: "info" | "success" | "destructive";
  } | null;
  onDismissNotification?: () => void;
  onLeadCreated?: (newLead: Lead) => void;
}

export function WorkspaceShell({
  children,
  notification,
  onDismissNotification,
  onLeadCreated,
}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { organisations, isLoading: orgLoading } = useOrganisation();
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);

  const isReporting = pathname.startsWith("/reporting");
  const isMembers = pathname.startsWith("/members");
  const isRoles = pathname.startsWith("/roles");
  const isDistribution = pathname.startsWith("/lead-distribution");
  const isPayments = pathname.startsWith("/payments");
  const isIntegrations = pathname.startsWith("/integrations");
  const isDownloads = pathname.startsWith("/downloads");
  const isMyLeads = pathname === "/" || pathname.startsWith("/my-leads");
  const isSettings = pathname.startsWith("/settings");
  const isLeads =
    !isReporting &&
    !isMembers &&
    !isRoles &&
    !isDistribution &&
    !isPayments &&
    !isIntegrations &&
    !isDownloads &&
    !isSettings;

  useEffect(() => {
    if (!orgLoading && organisations.length === 0) {
      router.replace("/build-organization");
    }
  }, [orgLoading, organisations.length, router]);

  const pageTitle = isReporting
    ? "Reporting"
    : isMembers
    ? "Members"
    : isRoles
    ? "Roles & Permissions"
    : isDistribution
    ? "Lead Distribution"
    : isPayments
    ? "Payment Links"
    : isIntegrations
    ? "Integrations"
    : isDownloads
    ? "Downloads"
    : isMyLeads
    ? "My Lead Desk"
    : isSettings
    ? "Settings"
    : "Leads & Pipeline";

  const handleCreated = (newLead: Lead) => {
    if (onLeadCreated) {
      onLeadCreated(newLead);
    } else {
      router.push("/leads");
    }
  };

  return (
    <SidebarProvider>
      <AppSidebar onAddLead={() => setIsAddLeadOpen(true)} />

      <SidebarInset className="flex-1 flex flex-col min-w-0 overflow-x-clip bg-[#F4F5F7] dark:bg-zinc-950 relative">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200/60 dark:border-zinc-800 px-3.5 sm:px-5 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm">
          {/* Mobile App Header (< md) */}
          <div className="flex md:hidden items-center justify-between gap-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <SidebarTrigger className="size-9 shrink-0 rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900" />
              <div className="h-6 w-px bg-slate-200 dark:bg-zinc-800 shrink-0" />
              <div className="min-w-0 flex flex-col">
                <h1 className="text-lg font-bold text-slate-900 dark:text-zinc-100 leading-tight truncate">
                  {isLeads ? "Leads" : pageTitle}
                </h1>
                <OrgSwitcher variant="subtitle" />
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <FlagIssueButton />
              <ThemeToggle />
              {isLeads && (
                <button
                  type="button"
                  onClick={() => setIsAddLeadOpen(true)}
                  aria-label="Add Lead"
                  className="flex h-9 w-9 items-center justify-center rounded-md bg-primary hover:bg-primary/90 active:scale-95 text-primary-foreground shadow-2xs transition-all cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {/* Desktop Header (>= md) */}
          <div className="hidden md:flex min-h-13 shrink-0 items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0 py-2">
              <SidebarTrigger className="-ml-1 shrink-0" />
              <div className="h-3.5 w-px bg-slate-200 dark:bg-zinc-700 mx-1 shrink-0" />
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0 truncate">
                <Link
                  href="/"
                  className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer hidden sm:inline"
                >
                  Home
                </Link>
                <ChevronRight className="size-3.5 text-slate-300 shrink-0 hidden sm:inline" />
                <span className="text-slate-400 hidden sm:inline">Workspace</span>
                <ChevronRight className="size-3.5 text-slate-300 shrink-0 hidden sm:inline" />
                <span className="font-semibold text-slate-800 dark:text-zinc-100 truncate">
                  {pageTitle}
                </span>
              </nav>
            </div>

            <div className="flex items-center gap-2 shrink-0 py-1.5">
              {isLeads && (
                <Button
                  size="sm"
                  className="inline-flex gap-1.5 shadow-2xs bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer h-8 px-3 rounded-md"
                  onClick={() => setIsAddLeadOpen(true)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Lead</span>
                </Button>
              )}
              <FlagIssueButton />
              <ThemeToggle />
              <OrgSwitcher />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 p-2 pb-16 md:pb-2 flex flex-col gap-1.5">
          {notification && (
            <div
              className={`flex items-center justify-between rounded-md px-4 py-3 text-sm shadow-xs transition-all animate-in fade-in slide-in-from-top-1 ${
                notification.type === "success"
                  ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80"
                  : notification.type === "destructive"
                  ? "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/80"
                  : "bg-primary/10 text-slate-900 dark:text-zinc-100 border border-primary/20"
              }`}
            >
              <div className="flex items-center gap-2.5">
                {notification.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : notification.type === "destructive" ? (
                  <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                ) : (
                  <Sparkles className="h-4 w-4 text-primary shrink-0" />
                )}
                <span className="font-medium text-xs sm:text-sm">{notification.message}</span>
              </div>
              {onDismissNotification && (
                <button
                  type="button"
                  onClick={onDismissNotification}
                  className="p-1 hover:opacity-70 cursor-pointer ml-2 text-slate-500"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          <div
            key={pathname}
            className="bg-white dark:bg-zinc-900 rounded-sm border border-slate-200/70 dark:border-zinc-800 shadow-2xs overflow-hidden animate-in fade-in slide-in-from-bottom-1 duration-150 ease-out"
          >
            {children}
          </div>
        </div>

        <MobileNav onAddLead={() => setIsAddLeadOpen(true)} />
      </SidebarInset>

      {/* Add Restaurant Lead Intake Modal */}
      <AddLeadModal
        isOpen={isAddLeadOpen}
        onClose={() => setIsAddLeadOpen(false)}
        onSuccess={handleCreated}
      />

      {/* Native Android Listener for Laptop-Triggered Calls */}
      <RemoteDialListener />
    </SidebarProvider>
  );
}
