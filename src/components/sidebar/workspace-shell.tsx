"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useOrganisation } from "@/contexts/organisation-context";
import { AddLeadModal } from "@/components/lead-table/components/add-lead-modal";
import { OrgSwitcher } from "@/components/organisation/org-switcher";
import { ThemeToggle } from "@/components/theme/theme-provider";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { MobileNav } from "@/components/sidebar/mobile-nav";
import { RemoteDialListener } from "@/components/dialer/remote-dial-listener";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Lead } from "@/types/lead";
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
  const { organisations, activeOrg, isLoading: orgLoading } = useOrganisation();
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);

  const isAdmin = activeOrg?.role !== "Member";
  const isAdminRoute = pathname.startsWith("/admin");
  const isAnalytics = pathname.startsWith("/admin/analytics");
  const isReporting = pathname.startsWith("/admin/reporting");
  const isMembers = pathname.startsWith("/admin/members");
  const isDistribution = pathname.startsWith("/admin/lead-distribution");
  const isPayments = pathname.startsWith("/admin/payments");
  const isIntegrations = pathname.startsWith("/admin/integrations");
  const isDownloads = pathname.startsWith("/downloads");
  const isMyLeads = pathname === "/" || pathname.startsWith("/my-leads");
  const isMySales = pathname.startsWith("/my-sales");
  const isSettings = pathname.startsWith("/settings");
  const isLeads = !isAdminRoute && !isDownloads && !isMySales && !isSettings;

  useEffect(() => {
    if (!orgLoading && organisations.length === 0) {
      router.replace("/build-organization");
    }
  }, [orgLoading, organisations.length, router]);

  useEffect(() => {
    if (!orgLoading && !isAdmin && isAdminRoute) {
      router.replace("/");
    }
  }, [orgLoading, isAdmin, isAdminRoute, router]);

  const pageTitle = isAnalytics
    ? "Sales Analytics"
    : isReporting
    ? "Reporting"
    : isMembers
    ? "Members"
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
    : isMySales
    ? "My Sales"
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
            <div className="min-w-0 flex flex-col">
              <h1 className="text-xl font-bold text-slate-900 dark:text-zinc-100 leading-tight truncate">
                {isLeads ? "Leads" : pageTitle}
              </h1>
              <OrgSwitcher variant="subtitle" />
            </div>

            <div className="flex items-center gap-2 shrink-0">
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
              <ThemeToggle />
              <OrgSwitcher />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1 min-w-0 p-2 sm:p-2.5 pb-20 md:pb-2.5 flex flex-col gap-2">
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

          {isAdminRoute && (orgLoading || !isAdmin) ? (
            <div className="bg-white dark:bg-zinc-900 rounded-md border border-slate-200/70 dark:border-zinc-800 p-4 space-y-4 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-5 w-44 rounded bg-slate-200/80 dark:bg-zinc-800" />
                  <div className="h-3 w-64 rounded bg-slate-200/60 dark:bg-zinc-800/80" />
                </div>
                <div className="h-8 w-28 rounded-md bg-slate-200/80 dark:bg-zinc-800" />
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-20 rounded-md border border-slate-200/60 bg-slate-50/70 dark:bg-zinc-800/50" />
                ))}
              </div>
              <div className="h-64 rounded-md border border-slate-200/60 bg-slate-50/50 dark:bg-zinc-800/30" />
            </div>
          ) : (
            <div className="bg-white dark:bg-zinc-900 rounded-sm border border-slate-200/80 dark:border-zinc-800 shadow-xs p-2.5 sm:p-3">
              {children}
            </div>
          )}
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
