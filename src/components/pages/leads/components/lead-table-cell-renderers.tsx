"use client";

import { useEffect, useState } from "react";
import { Lead, LeadSource, LeadStatus, ServiceType } from "@/components/pages/leads/leads.types";
import { getWhatsAppUrl } from "@/helpers/lead.helper";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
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
  Copy,
  ExternalLink,
  HelpCircle,
  Mail,
  MapPin,
  Megaphone,
  MessageSquare,
  MessageSquarePlus,
  MessagesSquare,
  MoreHorizontal,
  Pencil,
  Phone,
  PhoneCall,
  PhoneOff,
  Plus,
  PlusCircle,
  RotateCcw,
  Search,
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

export function LeadContactCell({
  lead,
  onDial,
}: {
  lead: Lead;
  onDial?: (lead: Lead) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyPhone = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = (lead.phone || "").trim();
    if (!text) return;

    let ok = false;
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch {
        ok = false;
      }
    }

    if (!ok && typeof document !== "undefined") {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.top = "-9999px";
        textarea.style.left = "-9999px";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        textarea.setSelectionRange(0, text.length);
        ok = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        ok = false;
      }
    }

    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  const title = (lead.restaurantName || lead.company || lead.name || lead.phone || "").trim();
  const ownerName = (lead.name || "").trim();
  const phone = (lead.phone || "").trim();
  const rawCity = (lead.city || "").trim();
  const validCity =
    rawCity && !["unspecified", "unknown", "n/a", "na", "-"].includes(rawCity.toLowerCase())
      ? rawCity
      : "";
  const showOwner =
    Boolean(ownerName) &&
    ownerName.toLowerCase() !== title.toLowerCase() &&
    ownerName.toLowerCase() !== phone.toLowerCase();
  const showPhoneText = Boolean(phone) && phone.toLowerCase() !== title.toLowerCase();

  return (
    <div className="flex flex-col gap-0.5 min-w-[180px]">
      <div className="flex items-center gap-1.5">
        <span className="font-bold text-slate-900 dark:text-zinc-100 text-sm hover:text-primary transition-colors cursor-pointer">
          {title || "—"}
        </span>
        {phone && !showPhoneText && (
          <HoverTooltip label={copied ? "Copied!" : "Copy number"}>
            <button
              type="button"
              onClick={handleCopyPhone}
              aria-label="Copy phone number"
              className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
            >
              {copied ? (
                <Check className="h-3 w-3 text-emerald-600 stroke-[2.5]" />
              ) : (
                <Copy className="h-3 w-3" />
              )}
            </button>
          </HoverTooltip>
        )}
        {(lead.duplicateCount || 0) > 1 && (
          <HoverTooltip
            label={`Duplicate phone number — ${lead.duplicateCount} leads in CRM`}
          >
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-rose-50 text-rose-700 border border-rose-200/90 text-[10px] font-bold leading-none shrink-0">
              Duplicate · {lead.duplicateCount}×
            </span>
          </HoverTooltip>
        )}
      </div>

      {(showOwner || validCity) && (
        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
          {showOwner && <span>{ownerName}</span>}
          {showOwner && validCity && <span>•</span>}
          {validCity && (
            <span className="flex items-center gap-0.5 text-[11px]">
              <MapPin className="h-3 w-3 text-slate-400" />
              {validCity}
            </span>
          )}
        </div>
      )}

      {(showPhoneText || lead.email || lead.zomatoUrl) && (
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          {showPhoneText && (
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-zinc-300">
                <Phone className="h-3 w-3 text-slate-400" />
                <span>{phone}</span>
              </span>
              <HoverTooltip label={copied ? "Copied!" : "Copy number"}>
                <button
                  type="button"
                  onClick={handleCopyPhone}
                  aria-label="Copy phone number"
                  className="inline-flex h-5 w-5 items-center justify-center rounded text-slate-400 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="h-3 w-3 text-emerald-600 stroke-[2.5]" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </HoverTooltip>
            </div>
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
        {lead.zomatoUrl && (
          <a
            href={
              lead.zomatoUrl.startsWith("http")
                ? lead.zomatoUrl
                : `https://${lead.zomatoUrl}`
            }
            target="_blank"
            rel="noopener noreferrer"
            title="Open Zomato page"
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200/80 hover:bg-rose-100 text-[10px] font-semibold transition-colors dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
            onClick={(e) => e.stopPropagation()}
          >
            <span>Zomato</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
        )}
        </div>
      )}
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
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-zinc-800">
                <span className="text-xs font-bold text-slate-900 dark:text-zinc-100">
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
                      className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-md bg-slate-50 border border-slate-100 dark:bg-zinc-800/50 dark:border-zinc-700"
                    >
                      <div className="flex items-center gap-2 truncate mr-2">
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded border ${config.color}`}
                        >
                          <ServiceSolidIcon service={serviceKey} className="h-3 w-3 shrink-0" />
                        </span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200 truncate">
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
    case "call_again":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-amber-500 text-white shadow-xs">
          <Clock className="h-2.5 w-2.5 stroke-[2.5]" />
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
    case "not_interested":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-rose-500 text-white shadow-xs">
          <X className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      );
    case "invalid_number":
      return (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-xs bg-slate-600 text-white shadow-xs">
          <PhoneOff className="h-2.5 w-2.5 stroke-[2.5]" />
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
  const [nextStepStatus, setNextStepStatus] = useState<LeadStatus>(lead.status);
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedStatusConfig =
    STATUS_CONFIG[nextStepStatus] || STATUS_CONFIG.new;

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
      setNextStepStatus(lead.status);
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
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
        if (open) {
          setNextStepStatus(lead.status);
        }
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="inline-flex h-9 w-9 md:h-6 md:w-6 shrink-0 items-center justify-center rounded-md border border-slate-200/90 bg-white hover:bg-primary/10 hover:border-primary/40 text-slate-500 hover:text-primary transition-colors shadow-2xs cursor-pointer dark:bg-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-primary"
          title="Log client talk / remark"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        onOpenAutoFocus={(e) => e.preventDefault()}
        className="w-[330px] sm:w-[360px] p-4 shadow-xl rounded-md border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900"
        onClick={(e) => e.stopPropagation()}
      >
        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100 min-w-0">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
                <MessageSquarePlus className="h-3.5 w-3.5" />
              </span>
              <span className="truncate">
                {lead.restaurantName || lead.name}
              </span>
            </div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 shrink-0">
              Log Talk
            </span>
          </div>

          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Remark / Discussion</span>
              <span className="font-medium normal-case text-slate-400">Optional</span>
            </label>
            <textarea
              rows={3}
              placeholder="e.g. Shared menu pricing on WhatsApp..."
              value={talkNotes}
              onChange={(e) => setTalkNotes(e.target.value)}
              className="w-full rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-2.5 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
            />
          </div>

          {/* Disposition */}
          <div className="space-y-1.5">
            <label className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
              Disposition
            </label>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 h-9 rounded-sm text-xs font-semibold border shadow-2xs transition-all cursor-pointer ${selectedStatusConfig.buttonClass}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <StatusSolidIcon status={nextStepStatus} />
                    <span className="truncate">{selectedStatusConfig.label}</span>
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-[300px] sm:w-[328px] p-1 rounded-sm shadow-lg border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950"
              >
                <DropdownMenuLabel className="text-[10px] uppercase tracking-wider text-slate-400 font-bold px-2 py-1">
                  Select Disposition
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {(Object.keys(STATUS_CONFIG) as LeadStatus[]).map((statusKey) => {
                  const config = STATUS_CONFIG[statusKey];
                  const isSelected = nextStepStatus === statusKey;
                  return (
                    <DropdownMenuItem
                      key={statusKey}
                      onClick={() => setNextStepStatus(statusKey)}
                      className={`flex items-center justify-between text-xs py-2 px-2 rounded-sm cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 text-primary font-bold"
                          : "hover:bg-slate-50 dark:hover:bg-zinc-900"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <StatusSolidIcon status={statusKey} />
                        <span>{config.label}</span>
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />
                      )}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Next Follow-up / Callback — only when In Discussion or Call Again */}
          {((nextStepStatus || lead.status) === "in_discussion" ||
            (nextStepStatus || lead.status) === "call_again") && (
            <div className="space-y-2 rounded-md border border-slate-200/70 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 p-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-primary" />
                  <span>Next Callback</span>
                </span>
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
                    className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 hover:border-primary/40 hover:text-primary border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold cursor-pointer transition-colors"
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
                    className="text-[10px] px-2 py-0.5 rounded-md bg-white dark:bg-zinc-900 hover:border-primary/40 hover:text-primary border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 font-semibold cursor-pointer transition-colors"
                  >
                    Tom 11 AM
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <DatePicker
                  value={followUpDate}
                  onChange={setFollowUpDate}
                  placeholder="Next date"
                />
                <TimePicker value={followUpTime} onChange={setFollowUpTime} />
              </div>
            </div>
          )}

          {/* Submit footer */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsOpen(false)}
              className="h-8 text-xs font-semibold rounded-md cursor-pointer"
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
              className="h-8 text-xs bg-primary hover:bg-primary/90 text-primary-foreground font-semibold rounded-md cursor-pointer gap-1.5 shadow-2xs"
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


function isNonRemarkSystemText(text: string): boolean {
  const t = text.trim();
  if (!t) return true;
  return (
    /^Imported via /i.test(t) ||
    /^Captured via /i.test(t) ||
    /^Lead created in system$/i.test(t) ||
    /^Status changed from .+ to .+$/i.test(t) ||
    /^Lead (assigned to|unassigned)/i.test(t) ||
    /^Lead (reset to blank|marked as New)$/i.test(t) ||
    /\|\s*Ad:/i.test(t) ||
    /^Hello!\s*Can I get more info/i.test(t)
  );
}

export function getLatestRemark(lead: Lead): string {
  if (lead.notInterestedNotes && !isNonRemarkSystemText(lead.notInterestedNotes)) {
    return lead.notInterestedNotes.trim();
  }
  if (lead.notes && !isNonRemarkSystemText(lead.notes)) {
    return lead.notes.trim();
  }
  if (Array.isArray(lead.history)) {
    for (let i = lead.history.length - 1; i >= 0; i--) {
      const h = lead.history[i];
      if (!h || h.action === "created" || h.action === "assigned") continue;
      const n = h.notes;
      if (n && /^Lead (reset to blank|marked as New)$/i.test(n.trim())) {
        break;
      }
      if (h.action === "status_change" && h.toStatus === "new" && (!n || isNonRemarkSystemText(n))) {
        break;
      }
      if (n && !isNonRemarkSystemText(n)) {
        return n.trim();
      }
    }
  }
  if (lead.notInterestedReason && lead.notInterestedReason.trim()) {
    return lead.notInterestedReason.trim();
  }
  return "";
}

function CooldownTimerBadge({ cooldownUntil }: { cooldownUntil?: string }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!cooldownUntil) return;
    const target = new Date(cooldownUntil).getTime();
    if (isNaN(target) || target <= Date.now()) return;
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [cooldownUntil]);

  if (!cooldownUntil) return null;
  const targetMs = new Date(cooldownUntil).getTime();
  if (isNaN(targetMs) || targetMs <= nowMs) return null;

  const diffMin = Math.max(1, Math.ceil((targetMs - nowMs) / 60000));
  const hrs = Math.floor(diffMin / 60);
  const mins = diffMin % 60;
  const label = hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  const exactTime = new Date(targetMs).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });

  return (
    <span
      title={`Re-eligible for distribution at ${exactTime}`}
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200/90 text-[10px] font-semibold tabular-nums whitespace-nowrap"
    >
      <Clock className="h-2.5 w-2.5 shrink-0 text-amber-600" />
      <span>Cooldown: {label}</span>
    </span>
  );
}

export function LeadStatusCell({
  lead,
  isAdmin = false,
  canEdit = true,
  onChangeStatus,
}: {
  lead: Lead;
  isAdmin?: boolean;
  canEdit?: boolean;
  onChangeStatus: (status: LeadStatus, lead: Lead) => void;
  onLogTalk?: (id: string, updates: Partial<Lead>) => Promise<void> | void;
}) {
  const currentConfig = STATUS_CONFIG[lead.status] || STATUS_CONFIG.new;

  const conversionCount = (lead.history || []).filter(
    (h) => h.action === "converted" || h.action === "re_converted"
  ).length;

  const badgeLabel =
    lead.status === "converted" && conversionCount > 1
      ? `Converted (${conversionCount}x)`
      : currentConfig.label;

  return (
    <div className="flex flex-col items-start gap-1" onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center gap-1.5">
        {!canEdit ? (
          <span
            className={`inline-flex items-center gap-1.5 px-3 md:px-2 py-1 md:py-0.5 h-9 md:h-6 rounded-md text-xs md:text-[11px] font-semibold border shadow-2xs whitespace-nowrap shrink-0 min-w-max ${currentConfig.buttonClass}`}
          >
            <StatusSolidIcon status={lead.status} />
            <span className="whitespace-nowrap">{badgeLabel}</span>
          </span>
        ) : (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={`inline-flex items-center gap-1.5 px-3 md:px-2 py-1 md:py-0.5 h-9 md:h-6 rounded-md text-xs md:text-[11px] font-semibold border shadow-2xs transition-all cursor-pointer whitespace-nowrap shrink-0 min-w-max ${currentConfig.buttonClass}`}
            >
              <StatusSolidIcon status={lead.status} />
              <span className="whitespace-nowrap">{badgeLabel}</span>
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
                    isSelected ? "bg-primary/10 text-primary font-bold" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <StatusSolidIcon status={statusKey} />
                    <span>{config.label}</span>
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />}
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
        )}
      </div>
      {((isAdmin && (lead.returnedCount || 0) > 0) || lead.cooldownUntil) && (
        <div className="flex flex-wrap items-center gap-1">
          {isAdmin && (lead.returnedCount || 0) > 0 && (
            <span
              title={`${lead.returnedCount} call ${lead.returnedCount === 1 ? "attempt" : "attempts"}`}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200/80 text-[10px] font-semibold tabular-nums whitespace-nowrap"
            >
              <PhoneCall className="h-2.5 w-2.5 shrink-0" />
              <span>
                {lead.returnedCount} {lead.returnedCount === 1 ? "Attempt" : "Attempts"}
              </span>
            </span>
          )}
          <CooldownTimerBadge cooldownUntil={lead.cooldownUntil} />
        </div>
      )}
    </div>
  );
}

function formatCallDurationShort(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return m > 0 ? `${m}m ${rem}s` : `${rem}s`;
}

function getLatestCallMeta(lead: Lead): {
  notConnectedReason?: string;
  callDurationSec?: number;
  ringingDurationSec?: number;
} {
  if (!Array.isArray(lead.history) || lead.history.length === 0) return {};
  let notConnectedReason: string | undefined;
  let callDurationSec: number | undefined;
  let ringingDurationSec: number | undefined;

  for (let i = lead.history.length - 1; i >= 0; i--) {
    const h = lead.history[i];
    if (!h) continue;
    if (callDurationSec === undefined && typeof h.callDurationSec === "number" && h.callDurationSec > 0) {
      callDurationSec = h.callDurationSec;
    }
    if (ringingDurationSec === undefined && typeof h.ringingDurationSec === "number" && h.ringingDurationSec > 0) {
      ringingDurationSec = h.ringingDurationSec;
    }
    if (
      !notConnectedReason &&
      lead.status === "not_connected" &&
      (h.action === "not_connected" || h.toStatus === "not_connected" || (h.callOutcome && h.callOutcome !== "picked_up" && h.callOutcome !== "answered"))
    ) {
      const candidate = (h.reason || h.notes || h.callOutcome || "").trim();
      if (candidate && !isNonRemarkSystemText(candidate)) {
        notConnectedReason = candidate.replace(/_/g, " ");
      }
    }
    if (callDurationSec !== undefined && (lead.status !== "not_connected" || notConnectedReason)) {
      break;
    }
  }
  return { notConnectedReason, callDurationSec, ringingDurationSec };
}

export function LeadRemarkCell({
  lead,
  onLogTalk,
}: {
  lead: Lead;
  onLogTalk?: (id: string, updates: Partial<Lead>) => Promise<void> | void;
}) {
  const remark = getLatestRemark(lead);
  const reason = lead.notInterestedReason?.trim();
  const showReason = Boolean(
    reason && lead.status === "not_interested" && reason !== remark
  );
  const callMeta = getLatestCallMeta(lead);
  const showNotConnectedReason = Boolean(
    lead.status === "not_connected" && callMeta.notConnectedReason
  );
  const showConnectedDuration = Boolean(
    callMeta.callDurationSec && callMeta.callDurationSec > 0
  );

  const [draft, setDraft] = useState(remark);
  const [isSaving, setIsSaving] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setDraft(remark);
  }, [remark]);

  const isDirty = draft.trim() !== remark.trim();
  const isLong = draft.trim().length > 95 || draft.split("\n").length > 3;

  const handleSave = async () => {
    if (!onLogTalk || isSaving) return;
    const trimmed = draft.trim();
    if (trimmed === remark.trim()) return;
    setIsSaving(true);
    try {
      await onLogTalk(lead.id, { notes: trimmed });
    } catch (err) {
      console.error("Failed to save remark:", err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="flex flex-col gap-1 min-w-[215px] max-w-[285px]"
      onClick={(e) => e.stopPropagation()}
    >
      {(showReason || showNotConnectedReason || showConnectedDuration) && (
        <div className="flex flex-wrap items-center gap-1">
          {showReason && (
            <span className="inline-block w-fit text-[10px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200/70 dark:border-rose-800/60 px-1.5 py-0.5 rounded truncate max-w-full">
              {reason}
            </span>
          )}
          {showNotConnectedReason && (
            <span className="inline-flex items-center gap-1 w-fit text-[10px] font-semibold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/40 border border-purple-200/80 dark:border-purple-800/60 px-1.5 py-0.5 rounded truncate max-w-full">
              <PhoneOff className="h-2.5 w-2.5 shrink-0" />
              <span className="truncate">{callMeta.notConnectedReason}</span>
              {callMeta.ringingDurationSec ? (
                <span className="opacity-75 shrink-0">
                  · Rang {formatCallDurationShort(callMeta.ringingDurationSec)}
                </span>
              ) : null}
            </span>
          )}
          {showConnectedDuration && (
            <span className="inline-flex items-center gap-1 w-fit text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 px-1.5 py-0.5 rounded shrink-0">
              <PhoneCall className="h-2.5 w-2.5 shrink-0" />
              <span>Connected · {formatCallDurationShort(callMeta.callDurationSec!)}</span>
            </span>
          )}
        </div>
      )}
      <div className="relative rounded-md border border-slate-200/90 dark:border-zinc-700/80 bg-slate-50/70 dark:bg-zinc-900/70 hover:border-slate-300 dark:hover:border-zinc-600 focus-within:bg-white dark:focus-within:bg-zinc-900 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15 transition-all shadow-2xs p-2 pr-8">
        <textarea
          rows={isExpanded ? 6 : 3}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSave();
              e.currentTarget.blur();
            } else if (e.key === "Escape") {
              setDraft(remark);
              e.currentTarget.blur();
            }
          }}
          onBlur={() => {
            if (isDirty) handleSave();
          }}
          placeholder="Add remark..."
          readOnly={!onLogTalk}
          disabled={isSaving}
          className="w-full resize-none bg-transparent text-xs leading-snug text-slate-700 dark:text-zinc-200 placeholder:text-slate-400 dark:placeholder:text-zinc-500 focus:outline-none scrollbar-thin"
        />

        {isLong && (
          <div className="flex justify-end -mt-0.5 -mr-6">
            <button
              type="button"
              onClick={() => setIsExpanded((v) => !v)}
              className="text-[10.5px] font-semibold text-primary hover:underline focus:outline-none cursor-pointer"
            >
              {isExpanded ? "Show less" : "...View more"}
            </button>
          </div>
        )}

        {/* Top-right action button (Save when edited, otherwise QuickLogTalkPopover) */}
        <div className="absolute top-1.5 right-1.5">
          {isDirty && onLogTalk ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleSave}
              disabled={isSaving}
              title="Save remark (Enter)"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
            </button>
          ) : (
            onLogTalk && <QuickLogTalkPopover lead={lead} onLogTalk={onLogTalk} />
          )}
        </div>
      </div>
    </div>
  );
}

export function LeadDealAmountCell({ lead }: { lead: Lead }) {
  if (lead.customerBudget && lead.customerBudget > 0) {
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
              : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-200 dark:bg-zinc-800/60 dark:text-zinc-400 dark:border-zinc-700"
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

  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!lead.followUpReassignAt) return;
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, [lead.followUpReassignAt]);

  if (!lead.paymentDueDate) {
    return (
      <span className="text-xs text-muted-foreground italic flex items-center gap-1">
        <Clock className="h-3 w-3 text-muted-foreground/60" />
        Not scheduled
      </span>
    );
  }

  const dueInfo = getDueDateStatus(lead.paymentDueDate);
  const dueMs = new Date(lead.paymentDueDate).getTime();
  const reassignMs = lead.followUpReassignAt
    ? new Date(lead.followUpReassignAt).getTime()
    : 0;
  const showReassignWarning =
    lead.status === "in_discussion" && reassignMs > 0;
  const remainingMs = reassignMs - nowMs;
  const formatRemaining = (ms: number) => {
    const totalMin = Math.max(1, Math.floor(ms / 60000));
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins}m`;
  };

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

export function LeadReassignWarningBanner({ lead }: { lead: Lead }) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);

  if (lead.status !== "in_discussion" || !lead.followUpReassignAt || !lead.paymentDueDate) {
    return null;
  }

  const dueMs = new Date(lead.paymentDueDate).getTime();
  const reassignMs = new Date(lead.followUpReassignAt).getTime();
  if (!reassignMs) return null;

  const remainingMs = reassignMs - nowMs;
  const isDueOrOverdue = dueMs <= nowMs;
  const formatRemaining = (ms: number) => {
    const totalMin = Math.max(1, Math.floor(ms / 60000));
    const hrs = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    if (hrs > 0 && mins > 0) return `${hrs}h ${mins}m`;
    if (hrs > 0) return `${hrs}h`;
    return `${mins}m`;
  };

  return (
    <div
      className={`flex w-full items-center justify-between gap-3 px-3.5 py-1.5 text-[11px] font-medium border-l-[3px] ${
        isDueOrOverdue
          ? "bg-rose-50/70 text-rose-700 border-l-rose-500 dark:bg-rose-950/35 dark:text-rose-300"
          : "bg-amber-50/60 text-amber-800 border-l-amber-500 dark:bg-amber-950/30 dark:text-amber-300"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        {isDueOrOverdue ? (
          <ShieldAlert className="size-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
        ) : (
          <Clock className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
        )}
        <span className="truncate">
          {remainingMs <= 0
            ? "Auto-reassigns to another executive if not connected"
            : isDueOrOverdue
            ? `Auto-reassigns in ${formatRemaining(remainingMs)} if not connected`
            : `Auto-reassigns ${formatRemaining(reassignMs - dueMs)} after due time if not connected`}
        </span>
      </div>

      <span
        className={`shrink-0 rounded-sm px-2 py-0.5 text-[10px] font-bold tabular-nums ${
          isDueOrOverdue
            ? "bg-rose-100/90 text-rose-700 dark:bg-rose-900/50 dark:text-rose-200"
            : "bg-amber-100/90 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200"
        }`}
      >
        {remainingMs <= 0
          ? "Reassigning"
          : isDueOrOverdue
          ? formatRemaining(remainingMs)
          : `${formatRemaining(reassignMs - dueMs)} buffer`}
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
  const parsed = date ? new Date(date) : null;
  const timeStr =
    parsed && !isNaN(parsed.getTime())
      ? parsed.toLocaleTimeString("en-IN", {
          hour: "numeric",
          minute: "2-digit",
          hour12: true,
        })
      : "";

  return (
    <div className="flex flex-col whitespace-nowrap leading-tight">
      <span className="text-xs font-medium text-slate-700 dark:text-zinc-300">
        {formatDate(date)}
      </span>
      {timeStr && (
        <span className="text-[11px] text-muted-foreground mt-0.5 tabular-nums">
          {timeStr}
        </span>
      )}
    </div>
  );
}

export function LeadActionsCell({
  lead,
  isAdmin = true,
  onAction,
  onDial,
}: {
  lead: Lead;
  isAdmin?: boolean;
  onAction?: (action: string, lead: Lead) => void;
  onDial?: (lead: Lead) => void;
}) {
  return (
    <div className="inline-flex items-center justify-end gap-1">
      {lead.phone && (
        <>
          <HoverTooltip label={`WhatsApp ${lead.phone}`}>
            <a
              href={getWhatsAppUrl(lead.phone)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`WhatsApp ${lead.phone}`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-emerald-600 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40 transition-colors"
            >
              <MessageSquare className="h-4 w-4" />
            </a>
          </HoverTooltip>

          {onDial && (
            <HoverTooltip label={`Call ${lead.phone}`}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDial(lead);
                }}
                aria-label={`Call ${lead.phone}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-primary hover:bg-primary/10 transition-colors cursor-pointer"
              >
                <PhoneCall className="h-4 w-4" />
              </button>
            </HoverTooltip>
          )}
        </>
      )}

      {isAdmin && (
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
            <DropdownMenuItem
              onClick={() => onAction?.("blank", lead)}
              className="cursor-pointer py-1.5 text-xs font-semibold"
            >
              <RotateCcw className="mr-2 h-3.5 w-3.5 text-slate-600" />
              Blank Lead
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
      )}
    </div>
  );
}

export interface AssignableMember {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  initials: string;
}

export function MemberAvatar({
  name,
  initials,
  avatar,
  size = "sm",
}: {
  name?: string;
  initials?: string;
  avatar?: string;
  size?: "xs" | "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "xs"
      ? "size-4 text-[9px] rounded"
      : size === "sm"
      ? "size-5 text-[10px] rounded"
      : size === "md"
      ? "size-7 text-[11px] rounded-md"
      : "size-8 text-xs rounded-md";
  const fallback =
    initials ||
    name
      ?.split(" ")
      .map((p) => p[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ||
    "M";

  return (
    <span
      className={`flex ${sizeClass} shrink-0 items-center justify-center overflow-hidden bg-primary/10 font-bold text-primary border border-primary/15`}
    >
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatar} alt={name || "Member"} className="size-full object-cover" />
      ) : (
        fallback
      )}
    </span>
  );
}

export function LeadSourceCell({
  source,
  adSource,
  sourceAccount,
  godownName,
}: {
  source: LeadSource;
  adSource?: string;
  sourceAccount?: string;
  godownName?: string;
}) {
  const normalized = String(source || "whatsapp").toLowerCase();
  const label =
    SOURCE_LABELS[normalized] ||
    String(source || "WhatsApp").replace(/_/g, " ").toUpperCase();
  const badgeStyle =
    normalized === "whatsapp"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
      : normalized === "instagram"
      ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
      : normalized === "website"
      ? "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800"
      : normalized === "other"
      ? "bg-slate-100 text-slate-700 border-slate-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
      : "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800";

  return (
    <div className="flex flex-col items-start gap-1 max-w-[190px]">
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border whitespace-nowrap ${badgeStyle}`}
      >
        {label}
      </span>
      {godownName && (
        <span
          title={`Godown: ${godownName}`}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200/80 dark:border-indigo-800 text-[10px] font-semibold max-w-full truncate"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0" />
          <span className="truncate">{godownName}</span>
        </span>
      )}
      {adSource && (
        <span
          title={adSource}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 text-[10.5px] font-semibold max-w-full truncate"
        >
          <Megaphone className="h-2.5 w-2.5 shrink-0" />
          <span className="truncate">{adSource}</span>
        </span>
      )}
      {sourceAccount && (
        <span
          title={`Account: ${sourceAccount}`}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700 text-[10px] font-medium max-w-full truncate"
        >
          <span className="truncate">{sourceAccount}</span>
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
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const currentId = lead.assignedTo?.id || "";
  const isUnassigned = !currentId || lead.assignedTo?.name === "Unassigned";

  const matchedMember = !isUnassigned
    ? members.find(
        (m) =>
          m.id === currentId ||
          (lead.assignedTo?.email &&
            m.email.toLowerCase() === lead.assignedTo.email.toLowerCase())
      )
    : undefined;

  const q = query.trim().toLowerCase();
  const filteredMembers = q
    ? members.filter(
        (m) =>
          m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
      )
    : members;

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setQuery("");
        }}
      >
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex items-center justify-between gap-1.5 h-9 md:h-7 min-w-[138px] max-w-[175px] w-full px-2.5 md:px-2 text-xs rounded-md border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {isUnassigned ? (
                <>
                  <UserPlus className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span className="text-slate-400 font-medium truncate">Unassigned</span>
                </>
              ) : (
                <>
                  <MemberAvatar
                    name={matchedMember?.name || lead.assignedTo?.name}
                    initials={matchedMember?.initials || lead.assignedTo?.initials}
                    avatar={matchedMember?.avatar}
                    size="xs"
                  />
                  <span className="text-slate-800 dark:text-zinc-200 font-medium truncate">
                    {lead.assignedTo?.name}
                  </span>
                </>
              )}
            </div>
            <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-60 p-0 rounded-md shadow-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900"
        >
          <div className="p-2 border-b border-slate-100 dark:border-zinc-800">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search member..."
                autoFocus
                className="w-full h-7 pl-8 pr-2 text-xs rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800/60 text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary/50 focus:bg-white dark:focus:bg-zinc-900"
              />
            </div>
          </div>

          <div className="max-h-60 overflow-y-auto p-1 space-y-0.5">
            {!q && (
              <button
                type="button"
                onClick={() => {
                  onAssign(lead, {
                    id: "",
                    name: "Unassigned",
                    email: "",
                    avatar: "",
                    initials: "--",
                  });
                  setOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors cursor-pointer ${
                  isUnassigned
                    ? "bg-slate-100 dark:bg-zinc-800 font-semibold text-slate-700 dark:text-zinc-200"
                    : "text-slate-500 hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                }`}
              >
                <span className="flex items-center gap-2">
                  <UserPlus className="h-3.5 w-3.5 text-slate-400" />
                  <span>Unassigned</span>
                </span>
                {isUnassigned && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
              </button>
            )}

            {filteredMembers.length === 0 ? (
              <div className="py-4 text-center text-[11px] text-slate-400">
                No members found
              </div>
            ) : (
              filteredMembers.map((m) => {
                const isSelected = !isUnassigned && m.id === currentId;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      onAssign(lead, m);
                      setOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-xs transition-colors cursor-pointer text-left ${
                      isSelected
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MemberAvatar
                        name={m.name}
                        initials={m.initials}
                        avatar={m.avatar}
                        size="sm"
                      />
                      <span className="truncate font-medium">{m.name}</span>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 text-primary shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
