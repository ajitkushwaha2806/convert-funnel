"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  Loader2,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOrganisation } from "@/contexts/organisation-context";

function OtpBoxesInput({
  value = "",
  onChange,
  disabled = false,
}: {
  value: string;
  onChange: (val: string) => void;
  disabled?: boolean;
}) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || "");

  const focusBox = (index: number) => {
    const el = inputsRef.current[index];
    if (el) {
      el.focus();
      el.select?.();
    }
  };

  const handleChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      onChange(next.join(""));
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < cleaned.length && index + i < 6; i++) {
        next[index + i] = cleaned[i];
      }
      onChange(next.join(""));
      focusBox(Math.min(5, index + cleaned.length));
      return;
    }

    const next = [...digits];
    next[index] = cleaned[0];
    onChange(next.join(""));
    if (index < 5) {
      focusBox(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (digits[index]) {
        const next = [...digits];
        next[index] = "";
        onChange(next.join(""));
      } else if (index > 0) {
        const next = [...digits];
        next[index - 1] = "";
        onChange(next.join(""));
        focusBox(index - 1);
      }
      e.preventDefault();
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      focusBox(index - 1);
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      focusBox(index + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const pasted = (e.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    focusBox(Math.min(5, pasted.length - 1));
  };

  return (
    <div className="grid grid-cols-6 gap-2" onPaste={handlePaste}>
      {digits.map((digit, i) => (
        <input
          key={i}
          ref={(el) => {
            inputsRef.current[i] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          maxLength={6}
          disabled={disabled}
          value={digit}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          aria-label={`OTP digit ${i + 1}`}
          className="h-11 w-full rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-center font-mono text-base font-bold text-slate-900 dark:text-zinc-100 outline-none transition-all focus:border-primary focus:ring-2 focus:ring-primary/25 disabled:opacity-60"
        />
      ))}
    </div>
  );
}

const HERO_SLIDES = [
  {
    id: "hero-main",
    badge: "Leadio CRM",
    titlePrefix: "India's",
    highlight: "#1",
    titleLine1: "Restaurant Growth",
    titleLine2: "& Sales Pipeline CRM",
    subtitle:
      "WhatsApp lead capture, onboarding stages, and real-time revenue analytics in one place.",
    tags: ["WhatsApp Sync", "Pipeline", "Analytics"],
  },
  {
    id: "hero-deals",
    badge: "Smart Conversions",
    titlePrefix: "Close",
    highlight: "2x",
    titleLine1: "More Swiggy &",
    titleLine2: "Zomato Onboardings",
    subtitle:
      "Track advance payments, pending balances, and service completion without missing a follow-up.",
    tags: ["FSSAI", "Onboarding", "Menu Setup"],
  },
  {
    id: "hero-sprint",
    badge: "Challenge Mode",
    titlePrefix: "Hit",
    highlight: "₹50K+",
    titleLine1: "Weekly Sales",
    titleLine2: "Sprint Targets",
    subtitle:
      "Launch custom sales challenges, monitor daily run rates, and manage multiple organisations.",
    tags: ["7-Day Sprint", "Multi-Org", "Live ROI"],
  },
];

function AuthHeroSlider() {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 3500);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="relative w-full shrink-0 flex flex-col items-center justify-end min-h-[260px] h-[38dvh] max-h-[340px] sm:h-[300px] overflow-hidden select-none bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100">
      {HERO_SLIDES.map((slide, idx) => {
        const isActive = idx === activeSlide;
        return (
          <div
            key={slide.id}
            aria-hidden={!isActive}
            className={`absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-primary/[0.07] via-white to-white dark:from-primary/10 dark:via-zinc-900 dark:to-zinc-900 px-6 pt-5 pb-12 text-center overflow-hidden transition-opacity duration-300 ${
              isActive ? "opacity-100 z-[1]" : "opacity-0 pointer-events-none z-0"
            }`}
          >
            <div className="pointer-events-none absolute -top-16 -right-12 size-44 rounded-full bg-primary/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-16 -left-12 size-44 rounded-full bg-orange-300/15 blur-3xl" />

            <div className="relative mb-2.5 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo.png"
                alt="Leadio"
                className="h-10 w-10 rounded-md object-cover shadow-xs"
              />
            </div>

            <span className="relative mb-2.5 inline-flex items-center gap-1.5 rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
              <span className="size-1.5 rounded-full bg-primary" />
              {slide.badge}
            </span>

            <h2 className="relative font-sans font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 text-[22px] sm:text-[25px] leading-[1.16] max-w-[340px]">
              {slide.titlePrefix}{" "}
              <span className="text-primary">{slide.highlight}</span>{" "}
              {slide.titleLine1}
              <br />
              {slide.titleLine2}
            </h2>

            <p className="relative mt-2.5 max-w-[290px] text-xs sm:text-[13px] font-medium text-zinc-500 dark:text-zinc-400 leading-relaxed">
              {slide.subtitle}
            </p>

            <div className="relative mt-4 flex flex-wrap items-center justify-center gap-1.5">
              {slide.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-zinc-200/80 dark:border-zinc-700 bg-zinc-50/90 dark:bg-zinc-800 px-2.5 py-1 text-[10.5px] font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
        );
      })}

      {/* Carousel Dots */}
      <div className="relative z-10 mb-4 flex items-center gap-1.5 rounded-full bg-black/35 backdrop-blur-sm px-2.5 py-1.5">
        {HERO_SLIDES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setActiveSlide(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all cursor-pointer shadow-xs ${
              idx === activeSlide
                ? "w-5 bg-white"
                : "w-1.5 bg-white/50 hover:bg-white/80"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export default function AuthCard({
  initialMode = "signin",
}: {
  initialMode?: "signin" | "signup";
}) {
  const router = useRouter();
  const { refreshOrganisations } = useOrganisation();

  // "email" | "password" | "otp" | "details" | "reset"
  const [step, setStep] = useState<"email" | "password" | "otp" | "details" | "reset">(
    "email"
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [devOtpHint, setDevOtpHint] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteInfo, setInviteInfo] = useState<{
    valid: boolean;
    status: "pending" | "accepted" | "revoked" | "expired" | "invalid";
    email?: string;
    role?: string;
    organizationName?: string;
    invitedByName?: string;
    message?: string;
  } | null>(null);
  const [isCheckingInvite, setIsCheckingInvite] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const tokenParam = params.get("invite")?.trim() || null;
    const emailParam = params.get("email")?.trim() || "";
    if (emailParam) {
      setEmail((prev) => prev || emailParam);
    }
    if (!tokenParam) return;

    setInviteToken(tokenParam);
    setIsCheckingInvite(true);
    fetch(`/api/organisations/invite?token=${encodeURIComponent(tokenParam)}`)
      .then((res) => res.json())
      .then((data) => {
        if (data && data.status) {
          setInviteInfo(data);
          if (data.email) {
            setEmail((prev) => prev || data.email);
          }
        }
      })
      .catch(() => {})
      .finally(() => setIsCheckingInvite(false));
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const finishAuth = async () => {
    await refreshOrganisations();
    try {
      const orgRes = await fetch("/api/organisations");
      if (orgRes.ok) {
        const orgData = await orgRes.json();
        const orgs = orgData?.organisations || [];
        if (orgs.length === 0) {
          router.replace("/build-organization");
          router.refresh();
          return;
        }
      }
    } catch {
      // fallback to home
    }
    router.replace("/");
    router.refresh();
  };

  const sendOtp = async (purpose: "LOGIN" | "REGISTER" | "RESET_PASSWORD") => {
    const cleanEmail = email.trim().toLowerCase();
    const res = await fetch("/api/auth/otp/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: cleanEmail, purpose }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(json?.message || "Failed to send verification code");
    }
    setDevOtpHint(json?.data?.devOtp || null);
    setResendTimer(30);
  };

  const handleCheckEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Please enter a valid email address");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Could not verify email address");
      }

      const { hasPassword } = json?.data || {};
      setEmail(cleanEmail);
      setPassword("");
      setOtp("");
      setDevOtpHint(null);

      if (hasPassword && initialMode !== "signup") {
        setStep("password");
      } else if (hasPassword) {
        setStep("password");
      } else {
        await sendOtp("REGISTER");
        setStep("otp");
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not verify email address");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          inviteToken: inviteToken || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Invalid email or password");
      }
      await finishAuth();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Invalid email or password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifySignupOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (otp.trim().length !== 6) {
      setErrorMsg("Please enter the 6-digit verification code sent to your email");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          purpose: "REGISTER",
          verifyOnly: true,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Invalid or expired verification code");
      }
      setStep("details");
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Invalid or expired verification code"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (name.trim().length < 2) {
      setErrorMsg("Please enter your full name");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("Password must be at least 6 characters long");
      return;
    }

    if (
      inviteInfo &&
      (inviteInfo.status === "revoked" ||
        inviteInfo.status === "expired" ||
        inviteInfo.status === "invalid")
    ) {
      setErrorMsg(inviteInfo.message || "This invitation is no longer valid.");
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          otp: otp.trim(),
          purpose: "REGISTER",
          inviteToken: inviteToken || undefined,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Could not create account");
      }
      await finishAuth();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Could not create account");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResendOtp = async (purpose: "LOGIN" | "REGISTER" | "RESET_PASSWORD") => {
    setErrorMsg("");
    try {
      setIsSubmitting(true);
      await sendOtp(purpose);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to send verification code"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg("");
    setOtp("");
    setNewPassword("");
    setDevOtpHint(null);
    try {
      setIsSubmitting(true);
      await sendOtp("RESET_PASSWORD");
      setStep("reset");
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to send reset code");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (otp.trim().length !== 6) {
      setErrorMsg("Please enter the 6-digit verification code");
      return;
    }
    if (newPassword.length < 6) {
      setErrorMsg("New password must be at least 6 characters long");
      return;
    }
    try {
      setIsSubmitting(true);
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otp.trim(),
          newPassword,
          purpose: "RESET_PASSWORD",
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(json?.message || "Failed to reset password");
      }
      await finishAuth();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to reset password");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetToEmailStep = () => {
    setStep("email");
    setPassword("");
    setNewPassword("");
    setOtp("");
    setDevOtpHint(null);
    setErrorMsg("");
  };

  const buttonConfig = {
    email: { label: "Continue", disabled: isSubmitting },
    password: { label: "Sign In", disabled: isSubmitting },
    otp: { label: "Verify Code", disabled: isSubmitting || otp.length !== 6 },
    details: {
      label: "Create Account",
      disabled: isSubmitting || name.trim().length < 2 || password.length < 6,
    },
    reset: {
      label: "Reset Password & Sign In",
      disabled: isSubmitting || otp.length !== 6 || newPassword.length < 6,
    },
  }[step];

  return (
    <div className="w-full h-full sm:h-auto sm:flex-initial sm:max-w-md bg-white dark:bg-zinc-900 sm:rounded-md sm:border sm:border-slate-200/80 dark:sm:border-zinc-800 sm:shadow-sm overflow-hidden flex flex-col">
      {/* Scrollable Content (Hero Slider + Form) */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
        <AuthHeroSlider />

        {/* Main White Auth Sheet */}
        <div className="-mt-3 rounded-t-2xl sm:rounded-none sm:mt-0 bg-white dark:bg-zinc-900 px-5 pt-5 pb-4 sm:p-6 flex-1 flex flex-col space-y-4 relative z-10">
          <div className="space-y-4">
            {isCheckingInvite && (
              <div className="p-2.5 rounded-md bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 text-xs text-zinc-600 dark:text-zinc-300">
                Checking invitation details...
              </div>
            )}

            {inviteInfo && !isCheckingInvite && (
              <div
                className={`p-3 rounded-md border text-xs leading-relaxed ${
                  inviteInfo.status === "pending"
                    ? "bg-primary/10 border-primary/25 text-primary"
                    : inviteInfo.status === "accepted"
                    ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400"
                    : "bg-rose-500/10 border-rose-500/25 text-rose-600 dark:text-rose-400"
                }`}
              >
                {inviteInfo.status === "pending" ? (
                  <p>
                    You&apos;re invited to join{" "}
                    <strong className="font-semibold">
                      {inviteInfo.organizationName || "the organisation"}
                    </strong>{" "}
                    as <strong className="font-semibold">{inviteInfo.role || "Member"}</strong>
                    {inviteInfo.invitedByName ? ` by ${inviteInfo.invitedByName}` : ""}.
                  </p>
                ) : (
                  <p className="font-medium">
                    {inviteInfo.message ||
                      (inviteInfo.status === "accepted"
                        ? "This invitation has already been accepted. Please sign in to continue."
                        : "This invitation is invalid, expired, or has been revoked.")}
                  </p>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="p-2.5 rounded-md bg-rose-500/10 border border-rose-500/25 text-xs font-medium text-rose-600 dark:text-rose-400">
                {errorMsg}
              </div>
            )}

            {devOtpHint && (step === "otp" || step === "reset") && (
              <div className="p-2.5 rounded-md bg-primary/10 border border-primary/25 text-xs font-medium text-primary">
                Verification OTP: <strong className="tracking-widest font-mono">{devOtpHint}</strong>
              </div>
            )}

            {/* STEP 1: ENTER EMAIL */}
            {step === "email" && (
              <form id="auth-main-form" onSubmit={handleCheckEmail} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Address</Label>
                  <div className="relative">
                    <Mail className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      autoFocus
                      className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                  </div>
                </div>
              </form>
            )}

            {/* STEP 2A: EXISTING USER -> PASSWORD */}
            {step === "password" && (
              <form id="auth-main-form" onSubmit={handlePasswordLogin} className="space-y-3.5">
                <div className="p-2.5 rounded-md bg-slate-100/80 dark:bg-zinc-800/70 border border-slate-200/70 dark:border-zinc-700 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">Signing in as</p>
                    <p className="font-semibold text-slate-900 dark:text-zinc-100 truncate">{email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={resetToEmailStep}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">Password</Label>
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleForgotPassword}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer disabled:opacity-60"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoFocus
                      className="h-11 sm:h-10.5 pl-9.5 pr-10 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* STEP 2B: NEW USER -> VERIFY EMAIL OTP */}
            {step === "otp" && (
              <form id="auth-main-form" onSubmit={handleVerifySignupOtp} className="space-y-3.5">
                <div className="p-2.5 rounded-md bg-slate-100/80 dark:bg-zinc-800/70 border border-slate-200/70 dark:border-zinc-700 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Verification code sent to
                    </p>
                    <p className="font-semibold text-slate-900 dark:text-zinc-100 truncate">{email}</p>
                  </div>
                  <button
                    type="button"
                    onClick={resetToEmailStep}
                    className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
                  >
                    Change
                  </button>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">6-Digit OTP Code</Label>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={() => handleResendOtp("REGISTER")}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 disabled:text-slate-400 hover:underline cursor-pointer"
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                    </button>
                  </div>
                  <OtpBoxesInput value={otp} onChange={setOtp} disabled={isSubmitting} />
                </div>
              </form>
            )}

            {/* STEP 3: NEW USER -> NAME & PASSWORD (EMAIL DISABLED) */}
            {step === "details" && (
              <form
                id="auth-main-form"
                onSubmit={handleCompleteRegistration}
                className="space-y-3.5"
              >
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Email Address</Label>
                  <div className="relative">
                    <Mail className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      value={email}
                      disabled
                      className="h-11 sm:h-10.5 pl-9.5 pr-14 text-sm sm:text-[13px] rounded-md bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 opacity-100 cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={resetToEmailStep}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Full Name</Label>
                  <div className="relative">
                    <User className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Ajit Kushwaha"
                      autoFocus
                      className="h-11 sm:h-10.5 pl-9.5 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Create Password</Label>
                  <div className="relative">
                    <Lock className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      className="h-11 sm:h-10.5 pl-9.5 pr-10 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* STEP 2C: FORGOT PASSWORD RESET */}
            {step === "reset" && (
              <form id="auth-main-form" onSubmit={handleResetPassword} className="space-y-3.5">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Account Email</Label>
                  <div className="relative">
                    <Mail className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type="email"
                      value={email}
                      disabled
                      className="h-11 sm:h-10.5 pl-9.5 pr-14 text-sm sm:text-[13px] rounded-md bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700 opacity-100 cursor-not-allowed"
                    />
                    <button
                      type="button"
                      onClick={resetToEmailStep}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                    >
                      Edit
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-semibold">6-Digit OTP Code</Label>
                    <button
                      type="button"
                      disabled={resendTimer > 0 || isSubmitting}
                      onClick={() => handleResendOtp("RESET_PASSWORD")}
                      className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 disabled:text-slate-400 hover:underline cursor-pointer"
                    >
                      {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend code"}
                    </button>
                  </div>
                  <OtpBoxesInput value={otp} onChange={setOtp} disabled={isSubmitting} />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">New Password</Label>
                  <div className="relative">
                    <Lock className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <Input
                      type={showPassword ? "text" : "password"}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      minLength={6}
                      className="h-11 sm:h-10.5 pl-9.5 pr-10 text-sm sm:text-[13px] rounded-md"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep("password");
                    setOtp("");
                    setNewPassword("");
                    setDevOtpHint(null);
                    setErrorMsg("");
                  }}
                  className="w-full flex items-center justify-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer pt-1"
                >
                  <ArrowLeft className="size-3.5" />
                  <span>Back to Password</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Primary Button */}
      <div className="shrink-0 bg-white/95 dark:bg-zinc-900/95 sm:bg-transparent border-t sm:border-t-0 border-slate-200/60 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] sm:shadow-none px-5 pt-3.5 pb-[calc(env(safe-area-inset-bottom,0px)+0.85rem)] sm:px-6 sm:pb-6 sm:pt-0 z-20">
        <Button
          type="submit"
          form="auth-main-form"
          disabled={buttonConfig?.disabled}
          className="w-full h-11 sm:h-10 rounded-md text-[13px] sm:text-xs font-semibold gap-1.5 cursor-pointer bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm shadow-primary/20 active:scale-[0.99] transition-all"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <>
              <span>{buttonConfig?.label}</span>
              <ArrowRight className="size-3.5" />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
