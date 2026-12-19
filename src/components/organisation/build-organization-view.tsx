"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  CheckCircle2,
  Globe,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Phone,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { useOrganisation } from "@/contexts/organisation-context";

export default function BuildOrganizationView() {
  const router = useRouter();
  const { createOrganisation } = useOrganisation();

  const [name, setName] = useState("");
  const [logo, setLogo] = useState("");
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [website, setWebsite] = useState("");
  const [address, setAddress] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user?.email) {
          setEmail((prev) => prev || data.user.email);
        }
      })
      .catch(() => {});
  }, []);

  const clearError = (field: string) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingLogo(true);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogo(reader.result);
      }
      setIsUploadingLogo(false);
    };
    reader.onerror = () => {
      setIsUploadingLogo(false);
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Enter at least 2 characters for company name";
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) {
      nextErrors.email = "Enter a valid company email (e.g. hello@company.com)";
    }

    const trimmedPhone = phone.trim();
    const phoneDigits = trimmedPhone.replace(/\D/g, "");
    if (
      !trimmedPhone ||
      /[a-zA-Z]/.test(trimmedPhone) ||
      phoneDigits.length < 10 ||
      phoneDigits.length > 15
    ) {
      nextErrors.phone = "Enter a valid 10–15 digit phone number";
    }

    const trimmedWebsite = website.trim();
    if (
      trimmedWebsite &&
      !/^(https?:\/\/)?[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(\/.*)?$/.test(trimmedWebsite)
    ) {
      nextErrors.website = "Enter a valid website URL (e.g. https://company.com)";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);
    try {
      await createOrganisation({
        name: name.trim(),
        logo: logo || "/logo.png",
        email: trimmedEmail,
        phone: trimmedPhone,
        website: trimmedWebsite,
        address: address.trim(),
      });
      router.replace("/");
      router.refresh();
    } catch (err: unknown) {
      setSubmitError(err instanceof Error ? err.message : "Failed to create organization");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/sign-in");
    router.refresh();
  };

  return (
    <div className="min-h-screen w-full bg-slate-50/60 dark:bg-zinc-950 flex flex-col">
      {/* Header matching HR BuildOrganization */}
      <header className="sticky top-0 z-30 min-h-14 w-full border-b border-slate-200/70 dark:border-zinc-800 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5 py-2 min-w-0">
          <div className="size-9 rounded-md overflow-hidden border border-slate-200/70 dark:border-zinc-700 shrink-0 bg-white flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={logo || "/logo.png"}
              alt={name || "Leadio"}
              className="size-full object-contain p-0.5"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-zinc-100 tracking-tight truncate">
              {name.trim() || "Leadio"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
              Organization Setup
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleSignOut}
          className="h-8.5 px-2.5 sm:px-3 rounded-md text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 gap-1.5 shrink-0 cursor-pointer"
        >
          <LogOut className="size-3.5" />
          <span>Sign Out</span>
        </Button>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 w-full px-0 sm:px-4 lg:px-6 py-0 sm:py-4 flex flex-col">
        <div className="w-full flex-1 sm:flex-initial flex flex-col bg-white dark:bg-zinc-900 px-4 pt-5 pb-0 sm:p-6 lg:p-8 sm:rounded-md sm:border sm:border-slate-200/70 dark:sm:border-zinc-800 sm:shadow-xs">
          <form
            onSubmit={handleSubmit}
            className="flex-1 flex flex-col justify-between gap-6 sm:gap-8"
          >
            <div className="space-y-6">
              {submitError && (
                <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600">
                  {submitError}
                </div>
              )}

              {/* Company Logo Upload */}
              <div className="flex justify-center">
                <div className="relative">
                  <button
                    type="button"
                    disabled={isUploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    aria-label="Upload company logo"
                    className="relative size-20 rounded-md border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50/80 dark:bg-zinc-900/60 hover:border-primary/60 hover:bg-primary/[0.03] transition-colors flex items-center justify-center overflow-hidden cursor-pointer disabled:opacity-60"
                  >
                    {logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={logo} alt="Company logo" className="size-full object-cover" />
                    ) : (
                      <Building2 className="size-7 text-primary/60" />
                    )}
                    {isUploadingLogo && (
                      <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                        <Loader2 className="size-5 text-white animate-spin" />
                      </div>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isUploadingLogo}
                    onClick={() => logoInputRef.current?.click()}
                    aria-label={logo ? "Change logo" : "Upload logo"}
                    className="absolute -bottom-1.5 -right-1.5 size-7 rounded-full bg-primary text-primary-foreground shadow-sm border-2 border-white dark:border-zinc-900 flex items-center justify-center cursor-pointer hover:bg-primary/90 transition-colors"
                  >
                    <Upload className="size-3.5" />
                  </button>

                  {logo && (
                    <button
                      type="button"
                      onClick={() => setLogo("")}
                      aria-label="Remove logo"
                      className="absolute -top-1.5 -right-1.5 size-6 rounded-full bg-white dark:bg-zinc-800 text-slate-500 hover:text-rose-600 shadow-sm border border-slate-200 dark:border-zinc-700 flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  )}
                </div>

                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </div>

              {/* Floating Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-5 pt-1">
                <FloatingField
                  id="org-name"
                  label="Company / Organization Name *"
                  icon={Building2}
                  placeholder="e.g. Kravy Growth Agency"
                  value={name}
                  error={errors.name}
                  onChange={(e) => {
                    setName(e.target.value);
                    clearError("name");
                  }}
                  labelBgClassName="bg-white dark:bg-zinc-900"
                  required
                />

                <FloatingField
                  id="org-email"
                  label="Company Email *"
                  icon={Mail}
                  type="email"
                  placeholder="hello@company.com"
                  value={email}
                  error={errors.email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearError("email");
                  }}
                  labelBgClassName="bg-white dark:bg-zinc-900"
                  required
                />

                <FloatingField
                  id="org-phone"
                  label="Phone Number *"
                  icon={Phone}
                  type="tel"
                  inputMode="tel"
                  maxLength={18}
                  placeholder="+91 98765 43210"
                  value={phone}
                  error={errors.phone}
                  onChange={(e) => {
                    const sanitized = e.target.value.replace(/[^\d+\s-]/g, "");
                    setPhone(sanitized);
                    clearError("phone");
                  }}
                  labelBgClassName="bg-white dark:bg-zinc-900"
                  required
                />

                <FloatingField
                  id="org-website"
                  label="Website (Optional)"
                  icon={Globe}
                  placeholder="https://company.com"
                  value={website}
                  error={errors.website}
                  onChange={(e) => {
                    setWebsite(e.target.value);
                    clearError("website");
                  }}
                  labelBgClassName="bg-white dark:bg-zinc-900"
                />

                <FloatingField
                  id="org-address"
                  label="Office Address (Optional)"
                  icon={MapPin}
                  placeholder="Building, Street, City"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="md:col-span-2"
                  labelBgClassName="bg-white dark:bg-zinc-900"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="mt-auto sticky bottom-0 sm:static z-20 -mx-4 px-4 sm:mx-0 sm:px-0 pt-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] sm:pt-6 sm:pb-0 bg-white/95 dark:bg-zinc-900/95 sm:bg-transparent backdrop-blur-sm sm:backdrop-blur-none border-t border-slate-200/60 flex items-center justify-end">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-11 px-9 rounded-md text-xs font-bold gap-2 shadow-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer w-full sm:w-auto justify-center"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Creating Organization...</span>
                  </>
                ) : (
                  <>
                    <span>Complete Setup</span>
                    <CheckCircle2 className="size-4" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </div>
      </main>
    </div>
  );
}
