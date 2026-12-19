"use client";

import { useState } from "react";
import { Lead, LeadSource, LeadStatus, ServiceType } from "@/types/lead";
import { getWhatsAppUrl } from "@/helpers/lead.helper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  PAYMENT_STATUS_CONFIG,
  SERVICES_CONFIG,
  SOURCE_LABELS,
  STATUS_CONFIG,
  formatDate,
  formatDateTime,
  formatINR,
  getDueDateStatus,
} from "../constants/lead-table.constants";
import {
  Bell,
  BookOpen,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Clock,
  HelpCircle,
  Mail,
  MapPin,
  Megaphone,
  MessageSquarePlus,
  MessagesSquare,
  MoreHorizontal,
  Pencil,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  PlusCircle,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  TrendingUp,
  UserPlus,
  Utensils,
  Wallet,
  X,
} from "lucide-react";

export function ServiceSolidIcon({
  service,
  className = "h-3.5 w-3.5",
}: {
  service: ServiceType;
  className?: string;
}) {
  switch (service) {
    case "fssai_license":
      return <ShieldCheck className={className} />;
    case "swiggy_onboarding":
      return <ShoppingBag className={className} />;
    case "zomato_onboarding":
      return <Utensils className={className} />;
    case "swiggy_menu_setup":
      return <BookOpen className={className} />;
    case "zomato_menu_setup":
      return <ChefHat className={className} />;
    case "account_handling_growth":
      return <TrendingUp className={className} />;
  }
}

export function LeadContactCell({ lead }: { lead: Lead }) {
  return (
    <div className="flex flex-col min-w-[200px]">
      <span className="font-bold text-slate-900 dark:text-slate-100 text-sm hover:text-indigo-600 transition-colors cursor-pointer">
        {lead.restaurantName || lead.company}
      </span>
      <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
        <span>{lead.name}</span>
        {lead.city && (
          <>
            <span>•</span>
            <span className="flex items-center gap-0.5 text-[11px]">
              <MapPin className="h-3 w-3 text-slate-400" />
              {lead.city}
            </span>
          </>
        )}
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-slate-500">
        {lead.phone && (
          <a
            href={getWhatsAppUrl(lead.phone)}
            target="_blank"
            rel="noopener noreferrer"
            title={`Open WhatsApp chat with ${lead.phone}`}
            className="flex items-center gap-1 hover:text-emerald-600 font-semibold text-indigo-600 transition-colors"
            onClick={(e) => e.stopPropagation()}
          >
            <Phone className="h-3 w-3" />
            <span>{lead.phone}</span>
          </a>
        )}
        {lead.email && (
          <a
            href={`mailto:${lead.email}`}
            className="flex items-center gap-1 hover:text-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <Mail className="h-3 w-3" />
            <span className="truncate max-w-[120px]">{lead.email}</span>
          </a>
        )}
        {lead.status === "trust_issue" && (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800">
            <ShieldAlert className="h-3 w-3 text-rose-600 shrink-0" />
            <span>Trust Issues • Refused Advance</span>
          </span>
        )}
      </div>
    </div>
  );
}

export function LeadServicesCell({ services }: { services: ServiceType[] }) {
  if (!services || services.length === 0) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  // Show up to 2 badges; if more, show an interactive "view more..." popover
  const visible = services.slice(0, 2);
  const remaining = services.length - 2;

  return (
    <div className="flex flex-col gap-1 items-start min-w-[120px] max-w-[170px]">
      <div className="flex flex-wrap gap-1 items-center">
        {visible.map((serviceKey) => {
          const config = SERVICES_CONFIG[serviceKey];
          if (!config) return null;
          return (
            <span
              key={serviceKey}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border truncate max-w-[105px] whitespace-nowrap shadow-2xs ${config.color}`}
            >
              <ServiceSolidIcon service={serviceKey} className="h-3 w-3 shrink-0" />
              <span className="truncate">{config.short}</span>
            </span>
          );
        })}
        {remaining > 0 && (
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold border border-indigo-200/90 bg-indigo-50/80 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-900 transition-colors cursor-pointer shadow-2xs dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-300"
              >
                <span>+{remaining}</span>
                <span className="text-[9px]">more...</span>
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-3 shadow-xl">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Enrolled Services ({services.length})
                </span>
                <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded dark:bg-indigo-950/50 border border-indigo-200/60 dark:border-indigo-800">
                  Active
                </span>
              </div>
              <div className="flex flex-col gap-1.5">
                {services.map((serviceKey) => {
                  const config = SERVICES_CONFIG[serviceKey];
                  if (!config) return null;
                  return (
                    <div
                      key={serviceKey}
                      className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-md bg-slate-50 border border-slate-100 dark:bg-slate-800/50 dark:border-slate-700"
                    >
                      <div className="flex items-center gap-2 truncate mr-2">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${config.color}`}
                        >
                          <ServiceSolidIcon service={serviceKey} className="h-3 w-3 shrink-0" />
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">
                          {config.label}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold border shrink-0 ${config.color}`}
                      >
                        {config.short}
                      </span>
                    </div>
                  );
                })}
              </div>
            </PopoverContent>
          </Popover>
        )}
      </div>
    </div>
  );
}

export function StatusSolidIcon({ status }: { status: LeadStatus }) {
  switch (status) {
    case "new":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-sky-500 text-white shadow-xs">
          <Sparkles className="h-2.5 w-2.5 fill-white stroke-[2.5]" />
        </span>
      );
    case "not_connected":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-purple-500 text-white shadow-xs">
          <PhoneOff className="h-2.5 w-2.5 stroke-[2.5]" />
        </span>
      );
    case "in_discussion":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-indigo-600 text-white shadow-xs">
          <MessagesSquare className="h-2.5 w-2.5 fill-white stroke-[2.5]" />
        </span>
      );
    case "converted":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-emerald-600 text-white shadow-xs">
          <Check className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      );
    case "low_budget":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-amber-500 text-white shadow-xs">
          <Wallet className="h-2.5 w-2.5 stroke-[2.5]" />
        </span>
      );
    case "trust_issue":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-rose-600 text-white shadow-xs">
          <ShieldAlert className="h-2.5 w-2.5 stroke-[2.5]" />
        </span>
      );
    case "not_interested":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-rose-500 text-white shadow-xs">
          <X className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      );
    default:
      return null;
  }
}

export function QuickLogTalkPopover({
  lead,
  onLogTalk,
}: {
  lead: Lead;
  onLogTalk: (id: string, updates: Partial<Lead>) => Promise<void> | void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [talkNotes, setTalkNotes] = useState("");
  const [nextStepStatus, setNextStepStatus] = useState<LeadStatus | "">("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedNotes = talkNotes.trim();
    const hasStatusChange = Boolean(nextStepStatus && nextStepStatus !== lead.status);
    const hasDateChange = Boolean(followUpDate);

    // Allow submission if notes, callback date, or status change is provided
    if (!trimmedNotes && !hasDateChange && !hasStatusChange) {
      return;
    }

    setIsSubmitting(true);
    try {
      const updates: Partial<Lead> = {};

      if (trimmedNotes) {
        updates.notes = trimmedNotes;
      } else if (hasDateChange) {
        updates.notes = "Next follow-up callback scheduled";
      } else if (hasStatusChange) {
        updates.notes = `Status updated to ${nextStepStatus}`;
      }

      if (hasStatusChange) {
        updates.status = nextStepStatus as LeadStatus;
      }

      if (followUpDate) {
        const [year, month, day] = followUpDate.split("-").map(Number);
        const [hours, minutes] = (followUpTime || "17:00").split(":").map(Number);
        updates.paymentDueDate = new Date(year, month - 1, day, hours || 17, minutes || 0, 0, 0).toISOString();
      }

      await onLogTalk(lead.id, updates);
      setTalkNotes("");
      setNextStepStatus("");
      setFollowUpDate("");
      setFollowUpTime("");
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to log talk:", err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-white hover:bg-indigo-50 hover:border-indigo-300 text-slate-500 hover:text-indigo-600 transition-colors shadow-2xs cursor-pointer dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400 dark:hover:text-indigo-400"
          title="Log client talk / add step update"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[330px] sm:w-[360px] p-3.5 shadow-xl border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center justify-between pb-1.5 border-b border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <MessageSquarePlus className="h-4 w-4 text-indigo-600" />
              <span className="truncate max-w-[240px]">
                Log Talk • {lead.restaurantName || lead.name}
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-medium">Quick Step</span>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span>What was discussed today?</span>
              <span className="text-[10px] text-slate-400 font-normal">Optional</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Talked with owner on WhatsApp, explained Swiggy menu setup... (optional)"
              value={talkNotes}
              onChange={(e) => setTalkNotes(e.target.value)}
              className="w-full rounded-md border border-slate-200 p-2 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none dark:bg-slate-900 dark:border-slate-700 dark:text-slate-100"
            />
          </div>

          {/* Next Follow-up / Callback */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-between">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3 text-amber-600" />
                What to talk next / Next callback
              </span>
              <span className="text-[10px] text-slate-400 font-normal">Optional</span>
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <DatePicker
                value={followUpDate}
                onChange={setFollowUpDate}
                placeholder="Next date"
              />
              <TimePicker value={followUpTime} onChange={setFollowUpTime} />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const dStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(
                    now.getDate()
                  ).padStart(2, "0")}`;
                  setFollowUpDate(dStr);
                  setFollowUpTime("17:00");
                }}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
              >
                Today 5 PM
              </button>
              <button
                type="button"
                onClick={() => {
                  const tom = new Date();
                  tom.setDate(tom.getDate() + 1);
                  const dStr = `${tom.getFullYear()}-${String(tom.getMonth() + 1).padStart(2, "0")}-${String(
                    tom.getDate()
                  ).padStart(2, "0")}`;
                  setFollowUpDate(dStr);
                  setFollowUpTime("11:00");
                }}
                className="text-[10px] px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-medium cursor-pointer"
              >
                Tom 11 AM
              </button>
            </div>
          </div>

          {/* Move status */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
              Advance Status (Optional)
            </label>
            <Select
              value={nextStepStatus}
              onValueChange={(val) => setNextStepStatus(val as LeadStatus)}
            >
              <SelectTrigger className="h-8 text-xs bg-white dark:bg-slate-900">
                <SelectValue placeholder="Keep current status" />
              </SelectTrigger>
              <SelectContent className="w-48 p-1">
                {Object.values(STATUS_CONFIG).map((s) => (
                  <SelectItem key={s.value} value={s.value} className="py-1.5 px-2 text-xs">
                    <div className="flex items-center gap-2">
                      <StatusSolidIcon status={s.value} />
                      <span>{s.label}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Submit footer */}
          <div className="flex items-center justify-end gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-7 text-xs px-2.5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={
                isSubmitting ||
                (!talkNotes.trim() &&
                  !followUpDate &&
                  (!nextStepStatus || nextStepStatus === lead.status))
              }
              className="h-7 text-xs px-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer gap-1 shadow-2xs"
            >
              <Send className="h-3 w-3" />
              <span>{isSubmitting ? "Saving..." : "Save"}</span>
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
}

export function LeadStatusCell({
  lead,
  onChangeStatus,
  onLogTalk,
}: {
  lead: Lead;
  onChangeStatus: (status: LeadStatus, lead: Lead) => void;
  onLogTalk?: (id: string, updates: Partial<Lead>) => Promise<void> | void;
}) {
  const currentConfig = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;

  const conversionCount = (lead.history || []).filter(
    (h) => h.action === "converted" || h.action === "re_converted"
  ).length;

  return (
    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0 min-w-max ${currentConfig.buttonClass}`}
          >
            <StatusSolidIcon status={lead.status} />
            <span className="whitespace-nowrap">
              {lead.status === "converted" && conversionCount > 1
                ? `Converted (${conversionCount}x)`
                : currentConfig.label}
            </span>
            <ChevronDown className="h-3 w-3 opacity-60 ml-0.5 shrink-0" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56 shadow-lg border-slate-200">
          <DropdownMenuLabel className="text-[11px] uppercase tracking-wider text-slate-500 font-bold">
            Update Pipeline Status
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {(Object.keys(STATUS_CONFIG) as LeadStatus[]).map((statusKey) => {
            const config = STATUS_CONFIG[statusKey];
            const isSelected = lead.status === statusKey;
            return (
              <DropdownMenuItem
                key={statusKey}
                onClick={() => onChangeStatus(statusKey, lead)}
                className={`flex items-center justify-between text-xs py-2 cursor-pointer ${
                  isSelected ? "bg-indigo-50 text-indigo-900 font-bold" : "hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2">
                  <StatusSolidIcon status={statusKey} />
                  <span>{config.label}</span>
                </div>
                {isSelected && <Check className="h-3.5 w-3.5 text-indigo-600 stroke-[2.5]" />}
              </DropdownMenuItem>
            );
          })}

          {lead.status === "converted" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => onChangeStatus("converted", lead)}
                className="flex items-center gap-2 text-xs py-2 text-emerald-700 font-bold bg-emerald-50/70 hover:bg-emerald-100 cursor-pointer"
              >
                <PlusCircle className="h-3.5 w-3.5 text-emerald-600" />
                <span>+ Add Repeat Deal / Upsell</span>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Quick Plus button to log talks */}
      {onLogTalk && <QuickLogTalkPopover lead={lead} onLogTalk={onLogTalk} />}
    </div>
  );
}

export function LeadDealAmountCell({ lead }: { lead: Lead }) {
  if (lead.status === "low_budget" || (lead.customerBudget && lead.customerBudget > 0)) {
    return (
      <div className="flex flex-col gap-1.5 min-w-[155px]">
        {/* Badge 1: Customer Budget */}
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-700 w-fit shadow-2xs">
          <Wallet className="h-3 w-3 text-amber-600 shrink-0" />
          <span>Cust Budget: {formatINR(lead.customerBudget || 0)}</span>
        </span>
        {/* Badge 2: Service Charge */}
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-900 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-200 dark:border-indigo-800 w-fit shadow-2xs">
          <Tag className="h-3 w-3 text-indigo-600 shrink-0" />
          <span>Service Charge: {formatINR(lead.serviceCharge || 0)}</span>
        </span>
      </div>
    );
  }

  if (lead.status === "trust_issue") {
    return (
      <div className="flex flex-col gap-1">
        <span className="font-bold text-sm text-foreground tabular-nums flex items-center">
          {lead.dealAmount ? formatINR(lead.dealAmount) : "Quotation Sent"}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 w-fit dark:bg-rose-950/40 dark:text-rose-300">
          <ShieldAlert className="h-3 w-3 text-rose-600 shrink-0" />
          <span>Trust Issues: Advance Refused</span>
        </span>
      </div>
    );
  }

  if (!lead.dealAmount && lead.status !== "converted") {
    return <span className="text-xs text-muted-foreground font-medium">—</span>;
  }

  const conversionCount = (lead.history || []).filter(
    (h) => h.action === "converted" || h.action === "re_converted"
  ).length;

  return (
    <div className="flex flex-col">
      <span className="font-bold text-sm text-foreground tabular-nums flex items-center">
        {formatINR(lead.dealAmount || 0)}
      </span>
      <span className="text-[11px] text-muted-foreground">
        {conversionCount > 1 ? `Total (${conversionCount} Deals)` : "Total Agreed"}
      </span>
    </div>
  );
}

export function LeadPaymentCell({
  lead,
  onToggleWorkDone,
}: {
  lead: Lead;
  onToggleWorkDone?: (lead: Lead) => void;
}) {
  if (lead.status === "low_budget") {
    const gap = Math.max(0, (lead.serviceCharge || 0) - (lead.customerBudget || 0));
    return (
      <div className="flex flex-col gap-1 min-w-[130px]">
        <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded font-bold bg-amber-100 text-amber-900 border border-amber-300 w-fit dark:bg-amber-950/60 dark:text-amber-300">
          Discount Gap: {formatINR(gap)}
        </span>
        <span className="text-[10px] text-amber-700 font-semibold dark:text-amber-400">
          Eligible for offer campaign
        </span>
      </div>
    );
  }

  if (lead.status === "trust_issue") {
    return (
      <div className="flex flex-col gap-1 min-w-[150px]">
        <span className="inline-flex items-center gap-1.5 text-[10px] px-2 py-0.5 rounded-md font-bold bg-rose-50 text-rose-900 border border-rose-300 w-fit shadow-2xs dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800">
          <ShieldAlert className="h-3 w-3 text-rose-600 shrink-0" />
          <span>Trust Issues • Refused Advance</span>
        </span>
        <span
          className="text-[10px] text-rose-700/90 font-medium truncate max-w-[160px] dark:text-rose-300/90"
          title={lead.trustIssueReason || "Customer refused advance payment"}
        >
          {lead.trustIssueReason || "Demands work done first"}
        </span>
      </div>
    );
  }

  if (lead.status === "not_interested") {
    return (
      <div className="flex flex-col text-xs text-muted-foreground">
        <span className="text-rose-600 dark:text-rose-400 font-medium truncate max-w-[140px]" title={lead.notInterestedReason}>
          {lead.notInterestedReason || "Dropped"}
        </span>
      </div>
    );
  }

  // Hide 0 payment status for non-converted leads
  if (lead.status !== "converted" && (!lead.dealAmount || lead.dealAmount === 0)) {
    return <span className="text-xs text-muted-foreground font-medium">—</span>;
  }

  const isZeroAdvance = (lead.receivedAmount || 0) === 0 && (lead.dealAmount || 0) > 0;
  const paymentStatus = lead.paymentStatus || "unpaid";
  const statusMeta = PAYMENT_STATUS_CONFIG[paymentStatus];

  return (
    <div className="flex flex-col gap-1 min-w-[130px]">
      <div className="flex items-center justify-between text-xs">
        <span className={`font-semibold tabular-nums ${isZeroAdvance ? "text-slate-500" : "text-emerald-600"}`}>
          Rec: {formatINR(lead.receivedAmount || 0)}
        </span>
      </div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
          Pend: {formatINR(lead.pendingAmount || 0)}
        </span>
      </div>
      {isZeroAdvance ? (
        <span className="inline-flex items-center text-[10px] px-1.5 py-0.5 rounded font-bold bg-amber-50 text-amber-800 border border-amber-200/90 w-fit dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800">
          0 Advance (Work Started)
        </span>
      ) : (
        <Badge variant={statusMeta.variant} className="text-[10px] px-1.5 py-0 w-fit">
          {statusMeta.label}
        </Badge>
      )}
      {onToggleWorkDone && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleWorkDone(lead);
          }}
          title={lead.workDone ? "Click to mark work in progress" : "Click to mark work done"}
          className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-bold border w-fit transition-colors cursor-pointer ${
            lead.workDone
              ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:bg-slate-800/60 dark:text-slate-400 dark:border-slate-700"
          }`}
        >
          {lead.workDone ? (
            <>
              <CheckCircle2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
              <span>Work Done</span>
            </>
          ) : (
            <>
              <Clock className="h-3 w-3 text-slate-400" />
              <span>Mark Work Done</span>
            </>
          )}
        </button>
      )}
    </div>
  );
}

export function LeadDueDateCell({ lead }: { lead: Lead }) {
  if (lead.status === "not_interested") {
    return (
      <div className="flex flex-col text-xs">
        <span className="text-muted-foreground text-[11px]">Reason:</span>
        <span className="text-rose-600 dark:text-rose-400 text-xs font-medium max-w-[150px] truncate" title={lead.notInterestedReason}>
          {lead.notInterestedReason || "Not Interested"}
        </span>
      </div>
    );
  }

  if (!lead.paymentDueDate) {
    return (
      <span className="text-xs text-muted-foreground italic flex items-center gap-1">
        <Clock className="h-3 w-3 text-muted-foreground/60" />
        Not scheduled
      </span>
    );
  }

  const dueInfo = getDueDateStatus(lead.paymentDueDate);

  return (
    <div className="flex flex-col gap-0.5 min-w-[140px]">
      <div
        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
          dueInfo.isPast
            ? "text-rose-600 dark:text-rose-400"
            : dueInfo.isToday
            ? "text-amber-600 dark:text-amber-400"
            : "text-foreground"
        }`}
      >
        <Bell
          className={`h-3 w-3 ${
            dueInfo.isUrgent ? "text-rose-500 animate-pulse" : "text-muted-foreground"
          }`}
        />
        <span>{dueInfo.text}</span>
      </div>
      <span className="text-[11px] text-muted-foreground">
        {lead.status === "converted" ? "Payment Reminder" : "Follow-up Callback"}: {formatDateTime(lead.paymentDueDate)}
      </span>
    </div>
  );
}

export function LeadAssignedCell({ lead }: { lead: Lead }) {
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-secondary border border-border text-[10px] font-bold text-secondary-foreground">
        {lead.assignedTo.initials}
      </div>
      <span className="text-xs font-medium text-foreground truncate max-w-[100px]">
        {lead.assignedTo.name}
      </span>
    </div>
  );
}

export function LeadDateCell({ date }: { date: string }) {
  return (
    <span className="text-xs text-muted-foreground whitespace-nowrap">
      {formatDate(date)}
    </span>
  );
}

export function LeadActionsCell({
  lead,
  onAction,
}: {
  lead: Lead;
  onAction?: (action: string, lead: Lead) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground cursor-pointer"
          aria-label="Lead actions"
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 p-1">
        {(lead.status === "converted" || (lead.dealAmount || 0) > 0) && (
          <DropdownMenuItem
            onClick={() => onAction?.("toggle_work_done", lead)}
            className="cursor-pointer py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 focus:text-emerald-700 focus:bg-emerald-50 dark:focus:bg-emerald-950/40"
          >
            <CheckCircle2 className="mr-2 h-3.5 w-3.5 text-emerald-600" />
            {lead.workDone ? "Unmark Work Done" : "Mark Work Done"}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onClick={() => onAction?.("edit", lead)}
          className="cursor-pointer py-1.5 text-xs font-semibold"
        >
          <Pencil className="mr-2 h-3.5 w-3.5 text-slate-600" />
          Edit Lead
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-rose-600 focus:text-rose-600 focus:bg-rose-50 dark:focus:bg-rose-950/40 cursor-pointer py-1.5 text-xs font-semibold"
          onClick={() => onAction?.("delete", lead)}
        >
          <Trash2 className="mr-2 h-3.5 w-3.5 text-rose-600" />
          Delete Lead
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export interface AssignableMember {
  id: string;
  name: string;
  email: string;
  initials: string;
}

export function LeadSourceCell({
  source,
  adSource,
}: {
  source: LeadSource;
  adSource?: string;
}) {
  const label = SOURCE_LABELS[source] || source || "WhatsApp";
  const badgeStyle =
    source === "whatsapp"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
      : source === "instagram"
      ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
      : source === "website"
      ? "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800"
      : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700";

  return (
    <div className="flex flex-col items-start gap-1 max-w-[180px]">
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border whitespace-nowrap ${badgeStyle}`}
      >
        {label}
      </span>
      {adSource && (
        <span
          title={adSource}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 text-[10.5px] font-semibold max-w-full truncate"
        >
          <Megaphone className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{adSource}</span>
        </span>
      )}
    </div>
  );
}

export function LeadAssignCell({
  lead,
  members,
  onAssign,
}: {
  lead: Lead;
  members: AssignableMember[];
  onAssign: (lead: Lead, member: AssignableMember) => void;
}) {
  const currentId = lead.assignedTo?.id || "";
  const isUnassigned = !currentId || lead.assignedTo?.name === "Unassigned";

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Select
        value={isUnassigned ? "unassigned" : currentId}
        onValueChange={(val) => {
          if (val === "unassigned") {
            onAssign(lead, {
              id: "",
              name: "Unassigned",
              email: "",
              initials: "--",
            });
            return;
          }
          const picked = members.find((m) => m.id === val);
          if (picked) onAssign(lead, picked);
        }}
      >
        <SelectTrigger className="h-7 min-w-[138px] max-w-[165px] px-2 text-xs rounded-md border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900">
          <div className="flex items-center gap-1.5 truncate">
            {isUnassigned ? (
              <>
                <UserPlus className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="text-slate-400 font-medium truncate">Unassigned</span>
              </>
            ) : (
              <>
                <span className="flex size-4 shrink-0 items-center justify-center rounded bg-primary/10 text-[9px] font-bold text-primary">
                  {lead.assignedTo?.initials || lead.assignedTo?.name?.slice(0, 2).toUpperCase()}
                </span>
                <span className="text-slate-800 dark:text-zinc-200 font-medium truncate">
                  {lead.assignedTo?.name}
                </span>
              </>
            )}
          </div>
        </SelectTrigger>
        <SelectContent className="w-52 p-1">
          <SelectItem value="unassigned" className="text-xs py-1.5 px-2 text-slate-500">
            Unassigned
          </SelectItem>
          {members.map((m) => (
            <SelectItem key={m.id} value={m.id} className="text-xs py-1.5 px-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="flex size-5 shrink-0 items-center justify-center rounded bg-primary/10 text-[10px] font-bold text-primary">
                  {m.initials}
                </span>
                <div className="min-w-0">
                  <div className="font-medium text-slate-800 dark:text-zinc-200 truncate">
                    {m.name}
                  </div>
                </div>
              </div>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
