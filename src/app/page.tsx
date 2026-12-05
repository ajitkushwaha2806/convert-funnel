"use client";

import { useState } from "react";
import Image from "next/image";
import { UserButton } from "@clerk/nextjs";
import { LeadTable } from "@/components/lead-table";
import { SalesAnalyticsView } from "@/components/analytics/sales-analytics-view";
import { AddLeadModal } from "@/components/lead-table/components/add-lead-modal";
import { Lead } from "@/types/lead";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  formatINR,
} from "@/components/lead-table/constants/lead-table.constants";
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Layers,
  Plus,
  Sparkles,
  Table2,
  UtensilsCrossed,
  X,
} from "lucide-react";

export default function Home() {
  const [activeTab, setActiveTab] = useState<"leads" | "analytics">("leads");
  const [notification, setNotification] = useState<{
    message: string;
    type: "info" | "success" | "destructive";
  } | null>(null);
  const [isAddLeadOpen, setIsAddLeadOpen] = useState(false);
  const [tableRefreshKey, setTableRefreshKey] = useState(0);

  const handleLeadCreated = (lead: Lead) => {
    setTableRefreshKey((k) => k + 1);
    setNotification({
      message: `🎉 Restaurant "${lead.restaurantName}" successfully registered! Lead transaction history created.`,
      type: "success",
    });
  };

  const handleLeadAction = (action: string, lead: Lead) => {
    switch (action) {
      case "converted":
        setNotification({
          message: `Deal closed! ${lead.restaurantName || lead.name} converted with ${formatINR(
            lead.dealAmount
          )} (Received: ${formatINR(lead.receivedAmount)}, Pending: ${formatINR(
            lead.pendingAmount
          )}). Payment reminder scheduled for ${
            lead.paymentDueDate ? new Date(lead.paymentDueDate).toLocaleDateString("en-IN") : "today"
          }.`,
          type: "success",
        });
        break;
      case "not_interested":
        setNotification({
          message: `${lead.restaurantName || lead.name} marked as Not Interested (Reason: ${
            lead.notInterestedReason || "General"
          }).`,
          type: "destructive",
        });
        break;
      case "status_change":
        setNotification({
          message: `Status updated for ${lead.restaurantName || lead.name} to ${lead.status}.`,
          type: "info",
        });
        break;
      case "view":
        setNotification({
          message: `Viewing details for ${lead.restaurantName} (${lead.name})`,
          type: "info",
        });
        break;
      case "edit":
        setNotification({
          message: `✅ Saved updates for ${lead.restaurantName || lead.name}.`,
          type: "success",
        });
        break;
      case "toggle_work_done":
        setNotification({
          message: lead.workDone
            ? `✅ Work marked as Done for ${lead.restaurantName || lead.name}!`
            : `🔄 Work marked as In Progress for ${lead.restaurantName || lead.name}.`,
          type: lead.workDone ? "success" : "info",
        });
        break;
      case "delete":
        setNotification({
          message: `Lead ${lead.restaurantName || lead.name} deleted.`,
          type: "destructive",
        });
        break;
      default:
        break;
    }

    setTimeout(() => {
      setNotification((curr) =>
        curr?.message.includes(lead.restaurantName || lead.name) ? null : curr
      );
    }, 6000);
  };

  return (
    <div className="min-h-screen bg-slate-50/60 dark:bg-slate-950">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200/80 bg-white/90 px-6 backdrop-blur supports-[backdrop-filter]:bg-white/75 dark:bg-slate-900/90 dark:border-slate-800">
        <div className="flex items-center gap-3.5">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl overflow-hidden bg-white shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-800">
            <Image
              src="/logo.png"
              alt="Leadio Logo"
              width={40}
              height={40}
              className="h-full w-full object-contain p-1"
              priority
            />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight">
                Leadio CRM
              </h1>
              <Badge variant="indigo" className="text-[10px] font-bold uppercase tracking-wider py-0 px-2">
                Restaurant Agency
              </Badge>
            </div>
            <p className="text-xs text-slate-500 font-medium">
              FSSAI • Swiggy & Zomato Onboarding • Menu Setup • Growth
            </p>
          </div>
        </div>

        {/* Center Navigation Tabs */}
        <div className="hidden sm:flex items-center bg-slate-100/90 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/90 dark:border-slate-700 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveTab("leads")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "leads"
                ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <Table2 className="h-4 w-4" />
            <span>Leads & Pipeline</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
              activeTab === "analytics"
                ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-400"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
            }`}
          >
            <BarChart3 className="h-4 w-4" />
            <span>Sales Analytics</span>
          </button>
        </div>

        <div className="flex items-center gap-3">
          <Button
            size="sm"
            className="gap-2 shadow-sm shadow-indigo-600/25 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
            onClick={() => setIsAddLeadOpen(true)}
          >
            <Plus className="h-4 w-4" />
            <span>Add Restaurant Lead</span>
          </Button>

          <UserButton />
        </div>
      </header>

      {/* Main Content Area */}
      <main className="bg-white m-3 rounded-md p-4 space-y-6">
        {/* Mobile Navigation Tabs */}
        <div className="flex sm:hidden items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 w-full mb-3">
          <button
            type="button"
            onClick={() => setActiveTab("leads")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === "leads"
                ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-900"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Table2 className="h-3.5 w-3.5" />
            <span>Leads Table</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition-all ${
              activeTab === "analytics"
                ? "bg-white text-indigo-600 shadow-xs dark:bg-slate-900"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            <span>Sales Analytics</span>
          </button>
        </div>

        {/* Notification Banner */}
        {notification && (
          <div
            className={`flex items-center justify-between rounded-xl px-4 py-3 text-sm shadow-xs transition-all animate-in fade-in slide-in-from-top-1 ${
              notification.type === "success"
                ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200/80"
                : notification.type === "destructive"
                ? "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200/80"
                : "bg-indigo-50 text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200 border border-indigo-200/80"
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : notification.type === "destructive" ? (
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
              ) : (
                <Sparkles className="h-4 w-4 text-indigo-600 shrink-0" />
              )}
              <span className="font-medium text-xs sm:text-sm">{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              className="p-1 hover:opacity-70 cursor-pointer ml-2 text-slate-500"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* View 1: Lead Table Component */}
        {activeTab === "leads" && (
          <section aria-label="Restaurant Leads Table">
            <LeadTable
              onLeadAction={handleLeadAction}
              refreshTrigger={tableRefreshKey}
              onAddLead={() => setIsAddLeadOpen(true)}
            />
          </section>
        )}

        {/* View 2: Sales Analytics Intelligence Suite */}
        {activeTab === "analytics" && (
          <section aria-label="Sales Analytics Intelligence">
            <SalesAnalyticsView
              onNavigateToLeads={() => setActiveTab("leads")}
            />
          </section>
        )}
      </main>

      {/* Add Restaurant Lead Intake Modal */}
      <AddLeadModal
        isOpen={isAddLeadOpen}
        onClose={() => setIsAddLeadOpen(false)}
        onSuccess={handleLeadCreated}
      />
    </div>
  );
}
