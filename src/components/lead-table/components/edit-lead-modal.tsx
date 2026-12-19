"use client";

import { useEffect, useState } from "react";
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
} from "@/types/lead";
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
  const [restaurantName, setRestaurantName] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [source, setSource] = useState<LeadSource>("whatsapp");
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

  // Sync form state when lead opens
  useEffect(() => {
    if (lead) {
      setRestaurantName(lead.restaurantName || "");
      setName(lead.name || "");
      setPhone(lead.phone || "");
      setEmail(lead.email || "");
      setCity(lead.city || "");
      setSource(lead.source || "whatsapp");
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

      await onSave({
        restaurantName: restaurantName.trim(),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        city: city.trim() || "Delhi NCR",
        source,
        status,
        services,
        dealAmount,
        receivedAmount,
        workDone,
        customerBudget,
        serviceCharge,
        trustIssueReason: status === "trust_issue" ? trustIssueReason.trim() : (trustIssueReason || undefined),
        trustIssueNotes: status === "trust_issue" ? trustIssueNotes.trim() : (trustIssueNotes || undefined),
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
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 gap-0 border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl">
        {/* Header */}
        <DialogHeader className="p-6 pb-4 bg-slate-50/80 dark:bg-slate-900/60 border-b border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/20">
                <Pencil className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <span>Edit Lead Details</span>
                  <Badge variant="outline" className="text-[10px] font-semibold py-0">
                    ID: {lead.id.slice(-6)}
                  </Badge>
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 mt-0.5">
                  Update restaurant profile, services opted, payment breakdowns, and notes.
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="indigo" className="text-xs font-semibold capitalize">
                {lead.source || "whatsapp"}
              </Badge>
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Section 1: Basic Restaurant & Contact Information */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5 text-indigo-600" />
              <span>Restaurant & Contact Profile</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Restaurant / Brand Name *
                </label>
                <Input
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  placeholder="e.g. Royal Biryani Cafe"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Owner / Contact Person *
                </label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Rahul Sharma"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Phone className="h-3 w-3 text-slate-400" />
                  <span>Phone Number *</span>
                </label>
                <Input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="h-9 text-xs"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Mail className="h-3 w-3 text-slate-400" />
                  <span>Email Address</span>
                </label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@restaurant.com"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-slate-400" />
                  <span>City / Location</span>
                </label>
                <Input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Delhi NCR, Mumbai..."
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Lead Acquisition Source
                </label>
                <Select value={source} onValueChange={(val) => setSource(val as LeadSource)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(SOURCE_LABELS) as LeadSource[]).map((src) => (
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
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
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
                    className={`flex items-center justify-between p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      isSelected
                        ? "bg-indigo-50/80 border-indigo-200 text-indigo-950 font-semibold dark:bg-indigo-950/40 dark:border-indigo-800 dark:text-indigo-200 shadow-2xs"
                        : "bg-white border-slate-200/90 text-slate-600 hover:bg-slate-50 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <ServiceSolidIcon service={key} />
                      <span className="text-xs">{conf.label}</span>
                    </div>
                    <div
                      className={`h-4 w-4 rounded flex items-center justify-center border transition-all ${
                        isSelected
                          ? "bg-indigo-600 border-indigo-600 text-white"
                          : "border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-800"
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
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              <span>Pipeline Stage & Status</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Current Pipeline Status
                </label>
                <Select value={status} onValueChange={(val) => setStatus(val as LeadStatus)}>
                  <SelectTrigger className="h-9 text-xs">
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
                    className="h-9 text-xs border-rose-300"
                  />
                </div>
              )}

              {/* Section: Low Budget & Promotional Offer Parameters */}
              <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50/50 dark:bg-amber-950/20 dark:border-amber-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-950 dark:text-amber-200 flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5 text-amber-600" />
                    <span>Low Budget Campaign Badges</span>
                  </span>
                  <span className="text-[10px] text-amber-800/80 font-medium">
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
                      className="h-9 text-xs bg-white dark:bg-slate-900 border-amber-300"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-indigo-900 dark:text-indigo-200 flex items-center gap-1">
                      <Tag className="h-3 w-3 text-indigo-600" />
                      <span>Standard Service Charge (₹)</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      step="100"
                      value={serviceCharge || ""}
                      onChange={(e) => setServiceCharge(Math.max(0, parseFloat(e.target.value) || 0))}
                      placeholder="e.g. 3000"
                      className="h-9 text-xs bg-white dark:bg-slate-900 border-indigo-300"
                    />
                  </div>
                </div>

                {customerBudget > 0 && serviceCharge > 0 && (
                  <div className="text-[11px] font-medium text-amber-800 dark:text-amber-300 flex items-center justify-between pt-1 border-t border-amber-200/70">
                    <span>Discount required: {formatINR(Math.max(0, serviceCharge - customerBudget))}</span>
                    <span className="font-semibold text-amber-700">Ready for offer callback</span>
                  </div>
                )}
              </div>

              {/* Section: Trust Issue & Advance Payment Refusal */}
              <div className="p-3.5 rounded-xl border border-rose-300 bg-rose-50/50 dark:bg-rose-950/20 dark:border-rose-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-950 dark:text-rose-200 flex items-center gap-1.5">
                    <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                    <span>Trust Issue & Refused Advance</span>
                  </span>
                  <span className="text-[10px] text-rose-800/80 font-medium">
                    Badge displayed on lead row
                  </span>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                    Trust Hesitation Reason
                  </label>
                  <Input
                    value={trustIssueReason}
                    onChange={(e) => setTrustIssueReason(e.target.value)}
                    placeholder="e.g. Refused advance payment, fears fake agency scam..."
                    className="h-9 text-xs bg-white dark:bg-slate-900 border-rose-300"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-rose-900 dark:text-rose-200">
                    Trust Objections & Verification Notes
                  </label>
                  <Input
                    value={trustIssueNotes}
                    onChange={(e) => setTrustIssueNotes(e.target.value)}
                    placeholder="e.g. Demanded GST registration proof and client references..."
                    className="h-9 text-xs bg-white dark:bg-slate-900 border-rose-300"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 4: Financial & Payment Details */}
          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <IndianRupee className="h-3.5 w-3.5 text-emerald-600" />
              <span>Payment Details & Balances</span>
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Total Agreed Deal Amount (₹)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="100"
                  value={dealAmount || ""}
                  onChange={(e) => setDealAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                  placeholder="e.g. 5000"
                  className="h-9 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Advance / Received Amount (₹)
                </label>
                <Input
                  type="number"
                  min="0"
                  step="100"
                  value={receivedAmount || ""}
                  onChange={(e) => setReceivedAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                  placeholder="e.g. 2000"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Live Financial Breakdown Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-500">Total Agreed</span>
                <p className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">
                  {formatINR(dealAmount)}
                </p>
              </div>
              <div className="border-x border-slate-200 dark:border-slate-800 px-2">
                <span className="text-[10px] uppercase font-bold text-emerald-600">Received</span>
                <p className="text-sm font-bold text-emerald-600 mt-0.5">
                  {formatINR(receivedAmount)}
                </p>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-amber-600">Pending Balance</span>
                <p className="text-sm font-bold text-amber-600 mt-0.5">
                  {formatINR(calculatedPending)}
                </p>
              </div>
            </div>

            {/* Work Done Toggle */}
            <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 cursor-pointer hover:bg-slate-50/70 transition-colors">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={workDone}
                  onChange={(e) => setWorkDone(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                />
                <div>
                  <span className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                    Mark Work Done
                  </span>
                  <span className="text-[11px] text-slate-500">
                    Check this once the promised service work is completed for the client
                  </span>
                </div>
              </div>
              {workDone && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300">
                  ✓ Work Done
                </span>
              )}
            </label>

            {/* Follow-up / Payment Due Date */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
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
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  <span>Reminder Time</span>
                </label>
                <TimePicker value={paymentDueTime} onChange={setPaymentDueTime} />
              </div>
            </div>
          </div>

          {/* Section 5: Notes & Discussion History */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <span>Discussion Notes & Instructions</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Important notes, client terms, WhatsApp discussion summary..."
              className="w-full text-xs p-3 rounded-lg border border-slate-200 dark:border-slate-800 dark:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 resize-none"
            />
          </div>

          {/* Past Transactions Log Preview */}
          {lead.history && lead.history.length > 0 && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <History className="h-3 w-3" />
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
                      className="flex items-center justify-between text-[11px] p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800"
                    >
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200 capitalize">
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

          {/* Footer */}
          <DialogFooter className="pt-4 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between sm:justify-between">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer shadow-sm shadow-indigo-600/25"
            >
              {isSubmitting ? "Saving Changes..." : "Save All Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

