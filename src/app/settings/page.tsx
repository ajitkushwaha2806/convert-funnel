"use client";

import { useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { Button } from "@/components/ui/button";
import {
  isNativeCapacitorDialer,
  openNativeBackgroundSettings,
  requestNativeDialerPermissions,
  syncNativeBackgroundDialer,
} from "@/lib/capacitor-dialer";
import {
  CheckCircle2,
  PhoneCall,
  Settings2,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { IncomingCallOverlay } from "@/components/dialer/incoming-call-overlay";

export default function SettingsPage() {
  const [autoAcceptCall, setAutoAcceptCall] = useState(false);
  const [dialerToken, setDialerToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [isNativeApp, setIsNativeApp] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    setIsNativeApp(isNativeCapacitorDialer());
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setAutoAcceptCall(Boolean(data.autoAcceptCall));
          setDialerToken(data.dialerToken || "");
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleToggleAutoAccept = async (nextVal: boolean) => {
    setAutoAcceptCall(nextVal);
    setIsSaving(true);
    setSavedMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ autoAcceptCall: nextVal }),
      });
      if (res.ok) {
        if (isNativeApp && dialerToken) {
          if (nextVal) {
            await requestNativeDialerPermissions();
          }
          await syncNativeBackgroundDialer({
            enabled: nextVal,
            autoAccept: nextVal,
            serverUrl: window.location.origin,
            token: dialerToken,
          });
        }
        setSavedMsg(
          nextVal
            ? "Auto-Accept Call enabled"
            : "Auto-Accept Call disabled"
        );
      }
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <WorkspaceShell>
      <div className="max-w-2xl space-y-4">
        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex items-center gap-2.5">
              <div className="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
                <Settings2 className="size-4" />
              </div>
              <div>
                <h1 className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                  Dialer Settings
                </h1>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  Control how laptop-triggered calls behave on your Android app.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowPreview(true)}
                className="h-7 px-2.5 text-[11px] font-semibold rounded-md cursor-pointer"
              >
                Preview Call UI
              </Button>
              {savedMsg && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="size-3" />
                  <span>{savedMsg}</span>
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800">
                <PhoneCall className="size-4" />
              </div>
              <div className="space-y-0.5">
                <div className="text-xs font-bold text-slate-900 dark:text-zinc-100">
                  Auto-Accept &amp; Dial Calls from Laptop
                </div>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  When enabled, clicking Dial on Phone from your laptop immediately places the call on your Android phone — even when the app is in the background.
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={autoAcceptCall}
              disabled={isLoading || isSaving}
              onClick={() => handleToggleAutoAccept(!autoAcceptCall)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                autoAcceptCall ? "bg-emerald-600" : "bg-slate-300 dark:bg-zinc-700"
              } ${isLoading || isSaving ? "opacity-60" : ""}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  autoAcceptCall ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {isNativeApp && (
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-zinc-100">
                <Smartphone className="size-4 text-primary" />
                <span>Android Background Calling Permissions</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                To dial calls when Leadio is minimized or the screen is off, allow Phone, Call Log, Audio, and Display Over Other Apps / Battery Unrestricted.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => requestNativeDialerPermissions()}
                  className="h-8 px-3 gap-1.5 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
                >
                  <ShieldCheck className="size-3.5" />
                  <span>Grant Call Permissions</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => openNativeBackgroundSettings()}
                  className="h-8 px-3 gap-1.5 text-xs font-semibold rounded-md cursor-pointer"
                >
                  <span>Allow Background Calling</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {showPreview && (
        <IncomingCallOverlay
          name="Charcoal Biryani House"
          phone="+91 98765 43210"
          badgeText="Laptop Dial Request (Preview)"
          onAccept={() => setShowPreview(false)}
          onDecline={() => setShowPreview(false)}
        />
      )}
    </WorkspaceShell>
  );
}
