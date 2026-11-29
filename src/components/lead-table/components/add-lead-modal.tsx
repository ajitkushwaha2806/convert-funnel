"use client";

import { useState } from "react";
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
import { Checkbox } from "@/components/ui/checkbox";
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
} from "@/types/lead";
import {
  SERVICES_CONFIG,
  SOURCE_LABELS,
  STATUS_CONFIG,
  TEAM_MEMBERS,
} from "@/constants/lead.constants";
import { ServiceSolidIcon, StatusSolidIcon } from "./lead-table-cell-renderers";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  Layers,
  Mail,
  MapPin,
  Phone,
  PhoneOff,
  Plus,
  Sparkles,
  User,
} from "lucide-react";

interface AddLeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (createdLead: Lead) => void;
}

export function AddLeadModal({ isOpen, onClose, onSuccess }: AddLeadModalProps) {
  const [restaurantName, setRestaurantName] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("Mumbai, MH");
  const [services, setServices] = useState<ServiceType[]>([
    "fssai_license",
    "swiggy_onboarding",
  ]);
  const [status, setStatus] = useState<LeadStatus>("new");
  const [source, setSource] = useState<LeadSource>("website");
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

    if (!restaurantName.trim()) {
      setError("Please enter the restaurant or outlet name");
      return;
    }
    if (!name.trim()) {
      setError("Please enter the owner or contact person name");
      return;
    }
    if (!phone.trim()) {
      setError("Please enter a valid phone number");
      return;
    }
    if (services.length === 0) {
      setError("Please select at least one required service");
      return;
    }

    setIsSubmitting(true);

    try {
      const assignedTo = TEAM_MEMBERS[0];

      let computedDueDate: string | undefined = undefined;
      if (paymentDueDate) {
        const [year, month, day] = paymentDueDate.split("-").map(Number);
        const [hours, minutes] = (paymentDueTime || "17:00").split(":").map(Number);
        computedDueDate = new Date(year, month - 1, day, hours, minutes, 0, 0).toISOString();
      }

      const payload: CreateLeadInput = {
        restaurantName: restaurantName.trim(),
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim(),
        city: city.trim(),
        services,
        status,
        source,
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
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-indigo-600">
            <Sparkles className="h-5 w-5" />
            <DialogTitle className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Add New Restaurant Lead
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs text-slate-500">
            Intake onboarding details, select food-tech services, and initialize lead transaction history.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Restaurant & Owner Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-indigo-600" />
                Restaurant / Brand Name *
              </label>
              <Input
                placeholder="e.g. Charcoal Biryani House"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-slate-500" />
                Owner / Contact Name *
              </label>
              <Input
                placeholder="e.g. Vikram Malhotra"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          {/* Contact & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-indigo-600" />
                Phone Number *
              </label>
              <Input
                placeholder="+91 98765 43210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 text-xs font-medium"
                required
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                Email Address
              </label>
              <Input
                type="email"
                placeholder="owner@restaurant.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                City / Location *
              </label>
              <Input
                placeholder="e.g. Mumbai, MH"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="h-9 text-xs"
                required
              />
            </div>
          </div>

          {/* Services Checklist */}
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-indigo-600" />
                Required Food-Tech Services ({services.length} selected)
              </label>
              <span className="text-[11px] text-muted-foreground">Select all that apply</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs border border-slate-200 rounded-lg p-2.5 bg-slate-50/50 dark:bg-slate-900/50 dark:border-slate-800">
              {(Object.keys(SERVICES_CONFIG) as ServiceType[]).map((serviceKey) => {
                const config = SERVICES_CONFIG[serviceKey];
                const isChecked = services.includes(serviceKey);
                return (
                  <label
                    key={serviceKey}
                    className={`flex items-center gap-2 p-2 rounded-md border cursor-pointer transition-all ${
                      isChecked
                        ? `${config.color} font-semibold shadow-2xs`
                        : "border-slate-200/80 bg-white hover:bg-slate-50 text-slate-700 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-300"
                    }`}
                  >
                    <Checkbox
                      checked={isChecked}
                      onCheckedChange={() => toggleService(serviceKey)}
                    />
                    <ServiceSolidIcon service={serviceKey} className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{config.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Status & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Initial Status
              </label>
              <Select value={status} onValueChange={(v) => setStatus(v as LeadStatus)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Status" />
                </SelectTrigger>
                <SelectContent className="w-[170px] p-1.5">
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
              <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Lead Source
              </label>
              <Select value={source} onValueChange={(v) => setSource(v as LeadSource)}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Source" />
                </SelectTrigger>
                <SelectContent className="w-[180px] p-1.5">
                  {Object.entries(SOURCE_LABELS).map(([key, label]) => (
                    <SelectItem key={key} value={key} className="py-1.5 px-2.5">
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
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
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
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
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
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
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
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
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
                  <label className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1">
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
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Lead Notes / Client Requirements
            </label>
            <Input
              placeholder="e.g. New outlet opening in Bandra next month; wants fast-track FSSAI & Swiggy onboarding."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <DialogFooter className="pt-2 gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer shadow-sm shadow-indigo-600/25 gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>{isSubmitting ? "Adding Lead..." : "Save Restaurant Lead"}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
