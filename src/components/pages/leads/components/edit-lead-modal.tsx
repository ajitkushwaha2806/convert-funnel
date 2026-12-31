"use client";

import { useEffect, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import { hasPermission } from "@/helpers/rbac.helper";
import { PERMISSIONS } from "@/constants/rbac.constants";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Lead,
  LeadSource,
  LeadStatus,
  ServiceType,
} from "@/components/pages/leads/leads.types";
import {
  SERVICES_CONFIG,
  SOURCE_LABELS,
  STATUS_CONFIG,
} from "@/constants/lead.constants";
import { formatINR } from "@/helpers/currency.helper";
import { formatDateTime } from "@/helpers/date.helper";
import { ServiceSolidIcon, StatusSolidIcon } from "./lead-table-cell-renderers";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  History,
  IndianRupee,
  Layers,
  Link2,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldAlert,
  Sparkles,
  Tag,
  User,
  Wallet,
} from "lucide-react";

interface EditLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onSave: (updates: Partial<Lead>) => Promise<void>;
}

export function EditLeadModal({ isOpen, onClose, lead, onSave }: EditLeadModalProps) {
  const { activeOrg, activeOrgId } = useOrganisation();
  const isAdmin = hasPermission(activeOrg, PERMISSIONS.LEADS_ASSIGN);
  const [restaurantName, setRestaurantName] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [zomatoUrl, setZomatoUrl] = useState("");
  const [city, setCity] = useState("");
  const [source, setSource] = useState<string>("whatsapp");
  const [orgSources, setOrgSources] = useState<
    Array<{ id: string; name: string; code: string; isActive: boolean }>
  >([]);
  const [status, setStatus] = useState<LeadStatus>("new");
  const [services, setServices] = useState<ServiceType[]>([]);
  const [dealAmount, setDealAmount] = useState<number>(0);
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [workDone, setWorkDone] = useState<boolean>(false);
  const [customerBudget, setCustomerBudget] = useState<number>(0);
  const [serviceCharge, setServiceCharge] = useState<number>(0);
  const [trustIssueReason, setTrustIssueReason] = useState("");
  const [trustIssueNotes, setTrustIssueNotes] = useState("");
  const [paymentDueDate, setPaymentDueDate] = useState<string>("");
  const [paymentDueTime, setPaymentDueTime] = useState<string>("17:00");
  const [notes, setNotes] = useState("");
  const [notInterestedReason, setNotInterestedReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !activeOrgId) return;
    fetch(`/api/lead-distribution/sources?organisationId=${encodeURIComponent(activeOrgId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const active = Array.isArray(data?.sources)
          ? data.sources.filter((s: { isActive?: boolean }) => s.isActive !== false)
          : [];
        setOrgSources(active);
      })
      .catch(() => {});
  }, [isOpen, activeOrgId]);

  // Sync form state when lead opens
  useEffect(() => {
    if (lead) {
      setRestaurantName(lead.restaurantName || "");
      setName(lead.name || "");
      setPhone(lead.phone || "");
      setEmail(lead.email || "");
      setZomatoUrl(lead.zomatoUrl || "");
      setCity(lead.city || "");
      setSource(lead.sourceCode || lead.source || "whatsapp");
      setStatus(lead.status || "new");
      setServices(lead.services || []);
      setDealAmount(lead.dealAmount || 0);
      setReceivedAmount(lead.receivedAmount || 0);
      setWorkDone(!!lead.workDone);
      setCustomerBudget(lead.customerBudget || 0);
      setServiceCharge(lead.serviceCharge || 0);
      setTrustIssueReason(lead.trustIssueReason || "");
      setTrustIssueNotes(lead.trustIssueNotes || "");
      setNotes(lead.notes || "");
      setNotInterestedReason(lead.notInterestedReason || "");

      if (lead.paymentDueDate) {
        const d = new Date(lead.paymentDueDate);
        if (!isNaN(d.getTime())) {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          setPaymentDueDate(`${year}-${month}-${day}`);

          const hours = String(d.getHours()).padStart(2, "0");
          const mins = String(d.getMinutes()).padStart(2, "0");
          setPaymentDueTime(`${hours}:${mins}`);
        } else {
          setPaymentDueDate("");
          setPaymentDueTime("17:00");
        }
      } else {
        setPaymentDueDate("");
        setPaymentDueTime("17:00");
      }
      setError(null);
    }
  }, [lead, isOpen]);

  if (!lead) return null;

  // Toggle service
  const toggleService = (key: ServiceType) => {
    setServices((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  // Calculations
  const calculatedPending = Math.max(0, dealAmount - receivedAmount);
  const paymentStatus =
    dealAmount === 0
      ? "unpaid"
      : receivedAmount >= dealAmount
      ? "paid"
      : receivedAmount > 0
      ? "partial"
      : "unpaid";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!restaurantName.trim()) {
      setError("Restaurant name is required");
      return;
    }
    if (!name.trim()) {
      setError("Contact person name is required");
      return;
    }
    if (!phone.trim()) {
      setError("Phone number is required");
      return;
    }

    setIsSubmitting(true);

    try {
      let combinedDueDate: string | undefined = undefined;
      if (paymentDueDate) {
        const [hours, mins] = (paymentDueTime || "17:00").split(":").map(Number);
        const [year, month, day] = paymentDueDate.split("-").map(Number);
        const dueObj = new Date(year, month - 1, day, hours || 17, mins || 0);
        combinedDueDate = dueObj.toISOString();
      }

      const selectedOrgSource = orgSources.find((s) => s.code === source);
      const resolvedCode = selectedOrgSource?.code || source || "whatsapp";

      await onSave({
        restaurantName: restaurantName.trim(),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        zomatoUrl: zomatoUrl.trim(),
        city: city.trim() || "Delhi NCR",
        source: resolvedCode,
        sourceId: selectedOrgSource?.id || "",
        sourceCode: resolvedCode,
        status,
        services,
        dealAmount,
        receivedAmount,
        workDone,
        customerBudget,
        serviceCharge,
        paymentDueDate: combinedDueDate,
        notes: notes.trim(),
        notInterestedReason: status === "not_interested" ? notInterestedReason.trim() : undefined,
      });

      onClose();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update lead details";
      setError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="p-0 gap-0 flex flex-col justify-between bg-white dark:bg-zinc-900 inset-0 translate-x-0 translate-y-0 h-dvh w-full max-w-none rounded-none border-0 sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2 sm:h-auto sm:max-h-[90vh] sm:w-full sm:max-w-[700px] sm:rounded-md sm:border sm:border-slate-200/80 sm:dark:border-zinc-800 sm:shadow-2xl">
        {/* Sticky Header */}
        <DialogHeader className="px-5 py-4 bg-white dark:bg-zinc-900 border-b border-slate-200/80 dark:border-zinc-800 shrink-0 sm:rounded-t-md">
          <div className="flex items-center justify-between gap-3 pr-6">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 border border-primary/20 text-primary">
                <Pencil className="h-4 w-4" />
              </div>
              <div className="min-w-0 text-left">
                <DialogTitle className="text-sm sm:text-base font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-2 flex-wrap">
                  <span>Edit Lead Details</span>
                  <span className="inline-flex items-center rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-zinc-300">
                    ID: {lead.id.slice(-6)}
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                  Update restaurant profile, services opted, payment breakdowns, and notes.
                </DialogDescription>
              </div>
            </div>

            <span className="inline-flex items-center rounded-md border border-primary/20 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary shrink-0">
              {orgSources.find((s) => s.code === (lead.sourceCode || lead.source))?.name ||
                SOURCE_LABELS[lead.source] ||
                (lead.sourceCode || lead.source || "whatsapp").replace(/_/g, " ")}
            </span>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
          <div className="flex-1 overflow-y-auto px-5 py-4 sm:p-6 space-y-5">
            {error && (
              <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {error}
              </div>
            )}

            {/* Section 1: Basic Restaurant & Contact Information */}
            <div className="space-y-3">
              <h4 className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-primary" />
                <span>Restaurant & Contact Profile</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Restaurant / Brand Name *
                  </label>
                  <Input
                    value={restaurantName}
                    onChange={(e) => setRestaurantName(e.target.value)}
                    placeholder="e.g. Royal Biryani Cafe"
                    className="h-9 text-xs rounded-md"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Owner / Contact Person *
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Rahul Sharma"
                    className="h-9 text-xs rounded-md"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Phone className="h-3 w-3 text-slate-400" />
                    <span>Phone Number *</span>
                  </label>
                  <Input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-9 text-xs rounded-md"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Mail className="h-3 w-3 text-slate-400" />
                    <span>Email Address</span>
                  </label>
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="owner@restaurant.com"
                    className="h-9 text-xs rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Link2 className="h-3 w-3 text-slate-400" />
                    <span>Zomato Restaurant URL</span>
                  </label>
                  <Input
                    type="url"
                    value={zomatoUrl}
                    onChange={(e) => setZomatoUrl(e.target.value)}
                    placeholder="https://www.zomato.com/..."
                    className="h-9 text-xs rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    <span>City / Location</span>
                  </label>
                  <Input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Delhi NCR, Mumbai..."
                    className="h-9 text-xs rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Lead Acquisition Source
                  </label>
                  <Select value={source} onValueChange={setSource}>
                    <SelectTrigger className="h-9 text-xs rounded-md">
                      <SelectValue placeholder="Select source" />
                    </SelectTrigger>
                    <SelectContent>
                      {orgSources.length > 0
                        ? orgSources.map((s) => (
                            <SelectItem key={s.id} value={s.code} className="text-xs">
                              {s.name}
                            </SelectItem>
                          ))
                        : (Object.keys(SOURCE_LABELS) as LeadSource[]).map((src) => (
                            <SelectItem key={src} value={src} className="text-xs">
                              {SOURCE_LABELS[src]}
                            </SelectItem>
                          ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Section 2: Services Opted */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  <span>Services Opted / Required</span>
                </h4>
                <span className="text-[11px] text-slate-500 font-medium">
                  {services.length === 0 ? "No services assigned" : `${services.length} selected`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(Object.keys(SERVICES_CONFIG) as ServiceType[]).map((key) => {
                  const conf = SERVICES_CONFIG[key];
                  const isSelected = services.includes(key);

                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => toggleService(key)}
                      className={`flex items-center justify-between p-2.5 rounded-md border text-left transition-all cursor-pointer ${
                        isSelected
                          ? "bg-primary/10 border-primary/35 text-primary font-semibold shadow-2xs"
                          : "bg-white border-slate-200/90 text-slate-600 hover:bg-slate-50 dark:bg-zinc-900 dark:border-zinc-800 dark:text-zinc-400"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <ServiceSolidIcon service={key} />
                        <span className="text-xs">{conf.label}</span>
                      </div>
                      <div
                        className={`h-4 w-4 rounded flex items-center justify-center border transition-all ${
                          isSelected
                            ? "bg-primary border-primary text-primary-foreground"
                            : "border-slate-300 bg-white dark:border-zinc-700 dark:bg-zinc-800"
                        }`}
                      >
                        {isSelected && <CheckCircle2 className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section 3: Pipeline Status */}
            <div className="space-y-3.5 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <h4 className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                <span>Pipeline Stage & Status</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Current Pipeline Status
                  </label>
                  <Select value={status} onValueChange={(val) => setStatus(val as LeadStatus)}>
                    <SelectTrigger className="h-9 text-xs rounded-md">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(STATUS_CONFIG) as LeadStatus[]).map((st) => (
                        <SelectItem key={st} value={st} className="text-xs">
                          <div className="flex items-center gap-2">
                            <StatusSolidIcon status={st} />
                            <span>{STATUS_CONFIG[st].label}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {status === "not_interested" && (
                  <div className="space-y-1.5 animate-in fade-in">
                    <label className="text-xs font-semibold text-rose-700">
                      Reason Dropped / Not Interested
                    </label>
                    <Input
                      value={notInterestedReason}
                      onChange={(e) => setNotInterestedReason(e.target.value)}
                      placeholder="e.g. Budget too high, Already listed..."
                      className="h-9 text-xs border-rose-300 rounded-md"
                    />
                  </div>
                )}
              </div>

              {/* Low Budget & Promotional Offer Parameters */}
              <div className="p-3.5 rounded-md border border-amber-200 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-amber-600" />
                    <span>Low Budget Campaign Badges</span>
                  </span>
                  <span className="text-[10.5px] text-amber-800/80 font-medium">
                    Displayed on lead table row
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1">
                      <Wallet className="h-3 w-3 text-amber-600" />
                      <span>Customer Budget (₹)</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="100"
                      value={customerBudget || ""}
                      onChange={(e) => setCustomerBudget(Math.max(0, parseFloat(e.target.value) || 0))}
                      placeholder="e.g. 1500"
                      className="h-9 text-xs bg-white dark:bg-zinc-900 border-amber-200 rounded-md"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700 dark:text-zinc-200 flex items-center gap-1">
                      <Tag className="h-3 w-3 text-primary" />
                      <span>Standard Service Charge (₹)</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="100"
                      value={serviceCharge || ""}
                      onChange={(e) => setServiceCharge(Math.max(0, parseFloat(e.target.value) || 0))}
                      placeholder="e.g. 3000"
                      className="h-9 text-xs bg-white dark:bg-zinc-900 border-slate-200 rounded-md"
                    />
                  </div>
                </div>

                {customerBudget > 0 && serviceCharge > 0 && (
                  <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300 flex items-center justify-between pt-1.5 border-t border-amber-200/70">
                    <span>Discount required: {formatINR(Math.max(0, serviceCharge - customerBudget))}</span>
                    <span className="font-semibold text-amber-700">Ready for offer callback</span>
                  </div>
                )}
              </div>

            </div>

            {/* Section 4: Financial & Payment Details */}
            <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <h4 className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <IndianRupee className="h-3.5 w-3.5 text-primary" />
                <span>Payment Details & Balances</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Total Agreed Deal Amount (₹)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="100"
                    value={dealAmount || ""}
                    onChange={(e) => setDealAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    placeholder="e.g. 5000"
                    className="h-9 text-xs rounded-md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Advance / Received Amount (₹)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    step="100"
                    value={receivedAmount || ""}
                    onChange={(e) => setReceivedAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                    placeholder="e.g. 2000"
                    className="h-9 text-xs rounded-md"
                  />
                </div>
              </div>

              {/* Live Financial Breakdown Card */}
              <div className="p-3.5 rounded-md bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/80 dark:border-zinc-800 grid grid-cols-3 gap-2 text-center">
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">Total Agreed</span>
                  <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                    {formatINR(dealAmount)}
                  </p>
                </div>
                <div className="border-x border-slate-200 dark:border-zinc-700 px-2">
                  <span className="text-[10px] uppercase font-bold text-primary">Received</span>
                  <p className="text-sm font-bold text-primary mt-0.5 tabular-nums">
                    {formatINR(receivedAmount)}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-amber-600">Pending Balance</span>
                  <p className="text-sm font-bold text-amber-600 mt-0.5 tabular-nums">
                    {formatINR(calculatedPending)}
                  </p>
                </div>
              </div>

              {/* Work Done Toggle */}
              <label className="flex items-center justify-between p-3 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 cursor-pointer hover:bg-slate-50/70 transition-colors">
                <div className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={workDone}
                    onChange={(e) => setWorkDone(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-primary cursor-pointer"
                  />
                  <div>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 block">
                      Mark Work Done
                    </span>
                    <span className="text-[11px] text-slate-500">
                      Check this once the promised service work is completed for the client
                    </span>
                  </div>
                </div>
                {workDone && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 shrink-0">
                    ✓ Work Done
                  </span>
                )}
              </label>

              {/* Follow-up / Payment Due Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    <span>Next Follow-up / Payment Reminder Date</span>
                  </label>
                  <DatePicker
                    value={paymentDueDate}
                    onChange={setPaymentDueDate}
                    placeholder="Select reminder date"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-slate-400" />
                    <span>Reminder Time</span>
                  </label>
                  <TimePicker value={paymentDueTime} onChange={setPaymentDueTime} />
                </div>
              </div>
            </div>

            {/* Section 5: Notes & Discussion History */}
            <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-zinc-800">
              <label className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <span>Discussion Notes & Instructions</span>
              </label>
              <textarea
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Important notes, client terms, WhatsApp discussion summary..."
                className="w-full text-xs p-3 rounded-md border border-slate-200 dark:border-zinc-800 dark:bg-zinc-900 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
              />
            </div>

            {/* Past Transactions Log Preview (Admin only) */}
            {isAdmin && lead.history && lead.history.length > 0 && (
              <div className="pt-4 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <History className="h-3 w-3 text-primary" />
                  <span>Past Activity & Transactions ({lead.history.length})</span>
                </span>
                <div className="max-h-32 overflow-y-auto space-y-1.5 pr-1">
                  {lead.history.slice(-4).reverse().map((h, idx) => {
                    const rawAction =
                      (h as { action?: string; actionType?: string } | undefined)?.action ||
                      (h as { actionType?: string } | undefined)?.actionType ||
                      "activity";
                    const actionLabel = String(rawAction).replace(/_/g, " ");
                    return (
                      <div
                        key={idx}
                        className="flex items-center justify-between text-[11px] p-2 rounded-md bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800"
                      >
                        <div className="min-w-0">
                          <span className="font-semibold text-slate-800 dark:text-zinc-200 capitalize">
                            {actionLabel}
                          </span>
                          {h?.notes && (
                            <p className="text-slate-500 truncate max-w-sm mt-0.5">{h.notes}</p>
                          )}
                        </div>
                        <span className="text-slate-400 shrink-0 ml-2">
                          {formatDateTime(h?.timestamp)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Sticky Footer */}
          <div className="px-5 py-3.5 border-t border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between gap-3 shrink-0 sm:rounded-b-md">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="h-9 px-4 text-xs font-semibold rounded-md cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="h-9 px-4 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-md cursor-pointer shadow-2xs"
            >
              {isSubmitting ? "Saving Changes..." : "Save All Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

