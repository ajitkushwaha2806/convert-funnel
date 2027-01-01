"use client";

import { useEffect, useState } from "react";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FloatingField } from "@/components/ui/floating-field";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CreateLeadInput,
  Lead,
  LeadSource,
  LeadStatus,
  ServiceType,
} from "@/components/pages/leads/leads.types";
import {
  SOURCE_LABELS,
  STATUS_CONFIG,
  TEAM_MEMBERS,
} from "@/constants/lead.constants";
import { SERVICE_COLOR_CLASS_MAP, useServiceCatalog } from "@/components/pages/services";
import { StatusSolidIcon } from "./lead-table-cell-renderers";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Layers,
  Link2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  PhoneOff,
  Plus,
  User,
} from "lucide-react";

interface AddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdLead: Lead) => void;
}

export function AddLeadModal({ isOpen, onClose, onSuccess }: AddLeadModalProps) {
  const { activeOrgId } = useOrganisation();
  const { activeServices, isLoading: servicesLoading } = useServiceCatalog(activeOrgId);
  const [restaurantName, setRestaurantName] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [zomatoUrl, setZomatoUrl] = useState("");
  const [city, setCity] = useState("Mumbai, MH");
  const [services, setServices] = useState<ServiceType[]>([]);
  const [status, setStatus] = useState<LeadStatus>("new");
  const [source, setSource] = useState<string>("whatsapp");
  const [orgSources, setOrgSources] = useState<
    Array<{ id: string; name: string; code: string; isActive: boolean }>
  >([]);

  useEffect(() => {
    if (!isOpen || !activeOrgId) return;
    fetch(`/api/lead-distribution/sources?organisationId=${encodeURIComponent(activeOrgId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const active = Array.isArray(data?.sources)
          ? data.sources.filter((s: { isActive?: boolean }) => s.isActive !== false)
          : [];
        setOrgSources(active);
        if (active.length > 0) {
          setSource((prev) =>
            active.some((s: { code: string }) => s.code === prev) ? prev : active[0].code
          );
        }
      })
      .catch(() => {});
  }, [isOpen, activeOrgId]);
  const [dealAmount, setDealAmount] = useState<number>(0);
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [paymentDueDate, setPaymentDueDate] = useState<string>("");
  const [paymentDueTime, setPaymentDueTime] = useState<string>("17:00");
  const [notes, setNotes] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleService = (key: ServiceType) => {
    setServices((prev) =>
      prev.includes(key) ? prev.filter((s) => s !== key) : [...prev, key]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!phone.trim()) {
      setError("Please enter a valid phone number");
      return;
    }

    setIsSubmitting(true);

    try {
      const assignedTo = {
        id: "",
        name: "Unassigned",
        email: "",
        initials: "",
      };

      let computedDueDate: string | undefined = undefined;
      if (paymentDueDate) {
        const [year, month, day] = paymentDueDate.split("-").map(Number);
        const [hours, minutes] = (paymentDueTime || "17:00").split(":").map(Number);
        computedDueDate = new Date(year, month - 1, day, hours, minutes, 0, 0).toISOString();
      }

      const cleanPhone = phone.trim();
      const resolvedRestaurant = restaurantName.trim() || name.trim() || cleanPhone;
      const resolvedName = name.trim() || restaurantName.trim() || cleanPhone;

      const selectedOrgSource = orgSources.find((s) => s.code === source);
      const resolvedCode = selectedOrgSource?.code || source || "whatsapp";

      const payload: CreateLeadInput = {
        organisationId: activeOrgId,
        restaurantName: resolvedRestaurant,
        name: resolvedName,
        phone: cleanPhone,
        email: email.trim(),
        zomatoUrl: zomatoUrl.trim() || undefined,
        city: city.trim() || "Unspecified",
        services,
        status,
        source: resolvedCode,
        sourceId: selectedOrgSource?.id,
        sourceCode: resolvedCode,
        assignedTo,
        dealAmount: status === "converted" ? dealAmount : 0,
        receivedAmount: status === "converted" ? receivedAmount : 0,
        paymentDueDate: (status === "converted" || status === "not_connected") ? computedDueDate : undefined,
        notes: notes.trim(),
      };

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create lead");
      }

      const newLead: Lead = await res.json();

      // Reset form
      setRestaurantName("");
      setName("");
      setPhone("");
      setEmail("");
      setZomatoUrl("");
      setServices(["fssai_license", "swiggy_onboarding"]);
      setStatus("new");
      setDealAmount(0);
      setReceivedAmount(0);
      setPaymentDueDate("");
      setPaymentDueTime("17:00");
      setNotes("");

      onSuccess(newLead);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to add lead. Please try again.";
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[460px] p-0 flex flex-col justify-between bg-white dark:bg-zinc-900"
      >
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <SheetHeader className="text-left space-y-1 p-0">
            <SheetTitle className="text-lg font-bold text-slate-900 dark:text-zinc-100">
              Add Restaurant Lead
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500 dark:text-zinc-400">
              Capture restaurant details, services, and pipeline status.
            </SheetDescription>
          </SheetHeader>

          <form id="add-lead-form" onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <FloatingField
              label="Restaurant / Brand Name"
              placeholder="e.g. Charcoal Biryani House"
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              icon={Building2}
            />

            <FloatingField
              label="Owner / Contact Name"
              placeholder="e.g. Vikram Malhotra"
              value={name}
              onChange={(e) => setName(e.target.value)}
              icon={User}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FloatingField
                label="Phone Number *"
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                icon={Phone}
                required
              />

              <FloatingField
                label="City / Location"
                placeholder="e.g. Mumbai, MH"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                icon={MapPin}
              />
            </div>

            <FloatingField
              label="Email Address"
              type="email"
              placeholder="owner@restaurant.in"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              icon={Mail}
            />

            <FloatingField
              label="Zomato Restaurant URL"
              type="url"
              placeholder="https://www.zomato.com/..."
              value={zomatoUrl}
              onChange={(e) => setZomatoUrl(e.target.value)}
              icon={Link2}
            />

            {/* Services (fetched from workspace catalog) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-primary" />
                  <span>Services</span>
                  <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary text-[10px] font-bold tabular-nums normal-case">
                    {services.length} selected
                  </span>
                </label>
              </div>

              {servicesLoading ? (
                <div className="flex flex-wrap gap-1.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-7 w-24 rounded-sm bg-slate-100 dark:bg-zinc-800 animate-pulse"
                    />
                  ))}
                </div>
              ) : activeServices.length === 0 ? (
                <div className="rounded-sm bg-slate-50 dark:bg-zinc-900 px-3 py-2.5 text-xs text-slate-500">
                  No services created in this workspace yet.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {activeServices.map((svc) => {
                    const key = svc.key as ServiceType;
                    const isChecked = services.includes(key);
                    const badgeClass =
                      SERVICE_COLOR_CLASS_MAP[svc.colorKey] ||
                      SERVICE_COLOR_CLASS_MAP.sky;

                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => toggleService(key)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm text-xs transition-all cursor-pointer select-none ${badgeClass} ${
                          isChecked
                            ? "ring-2 ring-primary/60 font-bold shadow-2xs"
                            : "opacity-85 hover:opacity-100 font-medium"
                        }`}
                      >
                        {isChecked ? (
                          <CheckCircle2 className="size-3.5 shrink-0" />
                        ) : (
                          <Plus className="size-3.5 shrink-0 opacity-75" />
                        )}
                        <span className="whitespace-nowrap">{svc.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Status & Source */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Initial Status
                </label>
                <Select value={status} onValueChange={(v) => setStatus(v as LeadStatus)}>
                  <SelectTrigger className="h-10 text-xs rounded-md">
                    <SelectValue placeholder="Status" />
                  </SelectTrigger>
                  <SelectContent className="w-[180px] p-1.5">
                    {Object.values(STATUS_CONFIG).map((s) => (
                      <SelectItem key={s.value} value={s.value} className="py-1.5 px-2.5">
                        <div className="flex items-center gap-2">
                          <StatusSolidIcon status={s.value} />
                          <span>{s.label}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Lead Source
                </label>
                <Select value={source} onValueChange={setSource}>
                  <SelectTrigger className="h-10 text-xs rounded-md">
                    <SelectValue placeholder="Source" />
                  </SelectTrigger>
                  <SelectContent className="w-[240px] p-1.5">
                    {orgSources.length > 0
                      ? orgSources.map((s) => (
                          <SelectItem key={s.id} value={s.code} className="py-1.5 px-2.5 text-xs">
                            {s.name}
                          </SelectItem>
                        ))
                      : Object.entries(SOURCE_LABELS).map(([key, label]) => (
                          <SelectItem key={key} value={key} className="py-1.5 px-2.5 text-xs">
                            {label}
                          </SelectItem>
                        ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

          {/* Conditional Converted Details */}
          {status === "converted" && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-3 dark:bg-emerald-950/20 dark:border-emerald-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Converted Deal Details & Payment Terms</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <IndianRupee className="h-3 w-3" />
                    Deal Amount (₹)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="25000"
                    value={dealAmount || ""}
                    onChange={(e) => setDealAmount(Number(e.target.value))}
                    className="h-8 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <IndianRupee className="h-3 w-3 text-emerald-600" />
                    Advance Received (₹)
                  </label>
                  <Input
                    type="number"
                    min="0"
                    placeholder="10000"
                    value={receivedAmount || ""}
                    onChange={(e) => setReceivedAmount(Number(e.target.value))}
                    className="h-8 text-xs font-bold text-emerald-600"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-amber-600" />
                    Follow-up Date & Time
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    <DatePicker
                      value={paymentDueDate}
                      onChange={setPaymentDueDate}
                      placeholder="Follow-up date"
                    />
                    <TimePicker
                      value={paymentDueTime}
                      onChange={setPaymentDueTime}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Conditional Not Connected Details */}
          {status === "not_connected" && (
            <div className="rounded-lg border border-purple-200 bg-purple-50/50 p-3 space-y-3 dark:bg-purple-950/20 dark:border-purple-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-purple-800 dark:text-purple-300">
                <PhoneOff className="h-4 w-4 text-purple-600" />
                <span>Call Not Connected - Follow-up Schedule</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-purple-600" />
                    Follow-up Date
                  </label>
                  <DatePicker
                    value={paymentDueDate}
                    onChange={setPaymentDueDate}
                    placeholder="Callback date"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                    <Clock className="h-3 w-3 text-purple-600" />
                    Follow-up Time
                  </label>
                  <TimePicker
                    value={paymentDueTime}
                    onChange={setPaymentDueTime}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Initial Notes */}
            <FloatingField
              label="Lead Notes / Client Requirements"
              placeholder="e.g. Fast-track FSSAI & Swiggy onboarding."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </form>
        </div>

        <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-6 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="h-10 text-xs font-semibold cursor-pointer rounded-md"
          >
            Close
          </Button>
          <Button
            type="submit"
            form="add-lead-form"
            disabled={isSubmitting}
            className="h-10 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer rounded-md"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Plus className="size-3.5" />
                <span>Save Lead</span>
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
