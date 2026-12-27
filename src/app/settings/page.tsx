"use client";

import { useCallback, useEffect, useState } from "react";
import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  NativePermissionStatus,
  SimCardInfo,
  getNativePermissionStatus,
  getNativeSimCards,
  isNativeCapacitorDialer,
  openNativeAppInfoSettings,
  openNativeBackgroundSettings,
  openNativeBatterySettings,
  requestNativeDialerPermissions,
  requestSingleNativePermission,
  setNativePreferredSim,
  syncNativeBackgroundDialer,
} from "@/lib/capacitor-dialer";
import {
  BatteryCharging,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  FileAudio,
  History,
  Layers,
  Phone,
  PhoneCall,
  ShieldCheck,
  Smartphone,
  Zap,
} from "lucide-react";
import { IncomingCallOverlay } from "@/components/dialer/incoming-call-overlay";

export default function SettingsPage() {
  const { activeOrg, updateOrganisation } = useOrganisation();
  const isAdmin = activeOrg?.role !== "Member";
  const autoTriggerPaymentLink = Boolean(
    activeOrg?.autoTriggerPaymentLinkOnDiscussion
  );
  const followUpMissedAction =
    activeOrg?.followUpMissedAction === "return_to_godown"
      ? "return_to_godown"
      : "wait_for_owner";
  const [graceInput, setGraceInput] = useState(
    String(
      typeof activeOrg?.followUpGraceMinutes === "number"
        ? activeOrg.followUpGraceMinutes
        : 120
    )
  );
  useEffect(() => {
    setGraceInput(
      String(
        typeof activeOrg?.followUpGraceMinutes === "number"
          ? activeOrg.followUpGraceMinutes
          : 120
      )
    );
  }, [activeOrg?.followUpGraceMinutes]);
  const [isSavingOrgSetting, setIsSavingOrgSetting] = useState(false);

  const [autoAcceptCall, setAutoAcceptCall] = useState(false);
  const [preferredSimSlot, setPreferredSimSlot] = useState<number>(-1);
  const [simCards, setSimCards] = useState<SimCardInfo[]>([]);
  const [permStatus, setPermStatus] = useState<NativePermissionStatus | null>(null);
  const [dialerToken, setDialerToken] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [isNativeApp, setIsNativeApp] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const refreshPermissions = useCallback(async () => {
    if (!isNativeCapacitorDialer()) return;
    const status = await getNativePermissionStatus();
    if (status) setPermStatus(status);
    const sims = await getNativeSimCards();
    if (sims.length > 0) setSimCards(sims);
  }, []);

  useEffect(() => {
    const native = isNativeCapacitorDialer();
    setIsNativeApp(native);
    if (native) {
      refreshPermissions();
    }
    fetch("/api/settings", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setAutoAcceptCall(Boolean(data.autoAcceptCall));
          setPreferredSimSlot(
            typeof data.preferredSimSlot === "number" ? data.preferredSimSlot : -1
          );
          setDialerToken(data.dialerToken || "");
        }
      })
      .finally(() => setIsLoading(false));

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        refreshPermissions();
      }
    };
    window.addEventListener("focus", refreshPermissions);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", refreshPermissions);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshPermissions]);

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
            await refreshPermissions();
          }
          await syncNativeBackgroundDialer({
            enabled: nextVal,
            autoAccept: nextVal,
            serverUrl: window.location.origin,
            token: dialerToken,
            preferredSimSlot,
          });
        }
        setSavedMsg(nextVal ? "Auto-accept enabled" : "Auto-accept disabled");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSelectSim = async (slotIndex: number) => {
    setPreferredSimSlot(slotIndex);
    setIsSaving(true);
    setSavedMsg("");
    try {
      await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferredSimSlot: slotIndex }),
      });
      if (isNativeApp) {
        await setNativePreferredSim(slotIndex);
        if (dialerToken) {
          await syncNativeBackgroundDialer({
            enabled: autoAcceptCall,
            autoAccept: autoAcceptCall,
            serverUrl: window.location.origin,
            token: dialerToken,
            preferredSimSlot: slotIndex,
          });
        }
      }
      setSavedMsg(
        slotIndex === -1 ? "Ask every time" : `SIM ${slotIndex + 1} selected`
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleRequestAll = async () => {
    await requestNativeDialerPermissions();
    await refreshPermissions();
    setSavedMsg("Permissions checked");
  };

  const handleTapRuntimePerm = async (alias: string, granted?: boolean) => {
    if (granted) return;
    await requestSingleNativePermission(alias);
    await refreshPermissions();
  };

  const simOptions = [
    {
      slotIndex: -1,
      title: "Ask Every Time",
      subtitle: "System prompt",
    },
    ...(simCards.length > 0
      ? simCards.map((s) => ({
          slotIndex: s.slotIndex,
          title: `SIM ${s.slotIndex + 1}${s.carrierName ? ` · ${s.carrierName}` : ""}`,
          subtitle: s.number || s.displayName || "Office SIM",
        }))
      : [
          { slotIndex: 0, title: "SIM 1", subtitle: "Primary slot" },
          { slotIndex: 1, title: "SIM 2", subtitle: "Secondary slot" },
        ]),
  ];

  const permissionRows = [
    {
      key: "callPhone",
      title: "Phone Calls",
      subtitle: "Place calls directly from Leadio",
      icon: PhoneCall,
      granted: permStatus?.callPhone ?? false,
      onTap: () => handleTapRuntimePerm("callPhone", permStatus?.callPhone),
    },
    {
      key: "phoneState",
      title: "SIM & Call State",
      subtitle: "Detect ringing, pickup & SIM slots",
      icon: Smartphone,
      granted: permStatus?.phoneState ?? false,
      onTap: () => handleTapRuntimePerm("phoneState", permStatus?.phoneState),
    },
    {
      key: "callLog",
      title: "Call History",
      subtitle: "Read call duration after hangup",
      icon: History,
      granted: permStatus?.callLog ?? false,
      onTap: () => handleTapRuntimePerm("callLog", permStatus?.callLog),
    },
    {
      key: "mediaAudio",
      title: "Call Recordings",
      subtitle: "Access audio files to upload recordings",
      icon: FileAudio,
      granted: permStatus?.mediaAudio ?? false,
      onTap: () => handleTapRuntimePerm("mediaAudio", permStatus?.mediaAudio),
    },
    {
      key: "overlay",
      title: "Display Over Other Apps",
      subtitle: "Show incoming dial prompt in background",
      icon: Layers,
      granted: permStatus?.overlay ?? false,
      onTap: () => openNativeBackgroundSettings(),
    },
    {
      key: "battery",
      title: "Unrestricted Battery",
      subtitle: "Keep background listener alive",
      icon: BatteryCharging,
      granted: permStatus?.battery ?? false,
      onTap: () => openNativeBatterySettings(),
    },
  ];

  const missingCount = permStatus
    ? permissionRows.filter((r) => !r.granted).length
    : 0;

  return (
    <WorkspaceShell>
      <div className="w-full max-w-full min-w-0 bg-white dark:bg-zinc-950 rounded-sm border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
        {/* Top Mobile-App Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <div>
            <h1 className="text-base font-bold text-slate-900 dark:text-zinc-100 tracking-tight">
              Settings
            </h1>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Dialer &amp; app preferences
            </p>
          </div>

          {savedMsg && (
            <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="size-3 shrink-0" />
              <span>{savedMsg}</span>
            </span>
          )}
        </div>

        {/* Section: Dialer */}
        <div className="px-4 pt-3.5 pb-1.5 bg-white dark:bg-zinc-950">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
            Dialer
          </span>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-950">
          {/* Auto-Accept Calls */}
          <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-white dark:bg-zinc-950">
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
                <PhoneCall className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                  Auto-Accept Laptop Calls
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                  Dial immediately without tapping Accept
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
                autoAcceptCall ? "bg-primary" : "bg-slate-200 dark:bg-zinc-700"
              } ${isLoading || isSaving ? "opacity-60" : ""}`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  autoAcceptCall ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Preview Incoming Call UI Row */}
          <button
            type="button"
            onClick={() => setShowPreview(true)}
            className="w-full flex items-center justify-between gap-3 px-4 py-3.5 bg-white dark:bg-zinc-950 hover:bg-slate-50/80 dark:hover:bg-zinc-900/60 active:bg-slate-100/70 transition-colors text-left cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0 flex-1">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
                <Eye className="size-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                  Preview Incoming Call Screen
                </div>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                  Test the mobile call prompt UI
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-slate-400 shrink-0" />
          </button>
        </div>

        {/* Admin-only: Payment Link Automation */}
        {isAdmin && activeOrg && (
          <>
            <div className="px-4 pt-4 pb-1.5 bg-slate-50/60 dark:bg-zinc-900/40 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Payments &amp; Automation
              </span>
              <span className="text-[10px] font-semibold text-primary">
                Admin Only
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-950">
              <div className="flex items-center justify-between gap-3 px-4 py-3.5 bg-white dark:bg-zinc-950">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
                    <Zap className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                      Auto-Send Payment Link
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Trigger Razorpay link &amp; require Deal + Collect Now on In Discussion
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={autoTriggerPaymentLink}
                  disabled={isSavingOrgSetting}
                  onClick={async () => {
                    const nextVal = !autoTriggerPaymentLink;
                    setIsSavingOrgSetting(true);
                    setSavedMsg("");
                    try {
                      await updateOrganisation(activeOrg.id, {
                        autoTriggerPaymentLinkOnDiscussion: nextVal,
                      });
                      setSavedMsg(
                        nextVal
                          ? "Auto payment link enabled"
                          : "Auto payment link disabled"
                      );
                    } finally {
                      setIsSavingOrgSetting(false);
                    }
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                    autoTriggerPaymentLink
                      ? "bg-primary"
                      : "bg-slate-200 dark:bg-zinc-700"
                  } ${isSavingOrgSetting ? "opacity-60" : ""}`}
                >
                  <span
                    className={`pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                      autoTriggerPaymentLink ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>

              {/* Missed Follow-up Escalation (When Owner is Offline) */}
              <div className="px-4 py-3.5 bg-white dark:bg-zinc-950 border-t border-slate-100 dark:border-zinc-800/80 space-y-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-amber-500/10 text-amber-600">
                    <Clock className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                      Follow-up Escalation (When Owner Offline)
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Decide what happens if a due follow-up is missed while the rep is offline
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    {
                      value: "wait_for_owner" as const,
                      title: "Wait for Same Owner",
                      desc: "Keep held until rep comes online",
                    },
                    {
                      value: "return_to_godown" as const,
                      title: "Return to Lead Godown",
                      desc: "Re-distribute after grace period",
                    },
                  ].map((opt) => {
                    const active = followUpMissedAction === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        disabled={isSavingOrgSetting}
                        onClick={async () => {
                          if (active) return;
                          setIsSavingOrgSetting(true);
                          setSavedMsg("");
                          try {
                            await updateOrganisation(activeOrg.id, {
                              followUpMissedAction: opt.value,
                            });
                            setSavedMsg("Follow-up escalation updated");
                          } finally {
                            setIsSavingOrgSetting(false);
                          }
                        }}
                        className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-sm border text-left transition-all cursor-pointer focus:outline-none ${
                          active
                            ? "bg-primary/[0.07] border-primary/40 text-slate-900 dark:text-zinc-100"
                            : "bg-slate-50/70 dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-100/70"
                        }`}
                      >
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-bold ${
                              active ? "text-primary" : "text-slate-800 dark:text-zinc-200"
                            }`}
                          >
                            {opt.title}
                          </div>
                          <div className="text-[10.5px] text-slate-400 mt-0.5">
                            {opt.desc}
                          </div>
                        </div>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                            active
                              ? "border-primary bg-primary text-white"
                              : "border-slate-300 dark:border-zinc-600"
                          }`}
                        >
                          {active && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {followUpMissedAction === "return_to_godown" && (
                  <div className="rounded-sm border border-slate-200/80 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/60 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-700 dark:text-zinc-200">
                        Grace Period
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200/80 text-[10.5px] font-bold tabular-nums">
                        {Number(graceInput) === 0
                          ? "Immediate"
                          : Number(graceInput) >= 60 && Number(graceInput) % 60 === 0
                          ? `${Number(graceInput) / 60} hr`
                          : `${Number(graceInput) || 0} min`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {[
                        { label: "+30m", val: "30" },
                        { label: "+1h", val: "60" },
                        { label: "+2h", val: "120" },
                      ].map((p) => (
                        <button
                          key={p.val}
                          type="button"
                          disabled={isSavingOrgSetting}
                          onClick={async () => {
                            setGraceInput(p.val);
                            setIsSavingOrgSetting(true);
                            setSavedMsg("");
                            try {
                              await updateOrganisation(activeOrg.id, {
                                followUpGraceMinutes: Number(p.val),
                              });
                              setSavedMsg("Grace period saved");
                            } finally {
                              setIsSavingOrgSetting(false);
                            }
                          }}
                          className={`h-8 min-w-[56px] px-3 rounded-sm text-[11px] font-semibold border cursor-pointer transition-all focus:outline-none shrink-0 ${
                            graceInput === p.val
                              ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                              : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                      <div className="relative flex-1 min-w-[80px]">
                        <input
                          type="number"
                          min={0}
                          value={graceInput}
                          onChange={(e) => setGraceInput(e.target.value)}
                          onBlur={async () => {
                            const num = Math.max(0, Number(graceInput) || 0);
                            if (num === activeOrg?.followUpGraceMinutes) return;
                            setIsSavingOrgSetting(true);
                            setSavedMsg("");
                            try {
                              await updateOrganisation(activeOrg.id, {
                                followUpGraceMinutes: num,
                              });
                              setSavedMsg("Grace period saved");
                            } finally {
                              setIsSavingOrgSetting(false);
                            }
                          }}
                          className="w-full h-8 pl-1.5 pr-8 border-0 border-b-2 border-slate-300 dark:border-zinc-700 rounded-none bg-transparent text-xs font-semibold tabular-nums focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <span className="pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 text-[10.5px] font-semibold text-slate-400">
                          min
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* Section: SIM Selection (Android App) */}
        {isNativeApp && (
          <>
            <div className="px-4 pt-4 pb-1.5 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Office Dialing SIM
              </span>
            </div>

            <div className="px-4 pb-4 pt-1.5 bg-white dark:bg-zinc-950 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {simOptions.map((opt) => {
                  const isSelected = preferredSimSlot === opt.slotIndex;
                  return (
                    <button
                      key={opt.slotIndex}
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleSelectSim(opt.slotIndex)}
                      className={`text-left rounded-sm border p-3 transition-all cursor-pointer ${
                        isSelected
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 hover:bg-slate-50 dark:hover:bg-zinc-900 text-slate-700 dark:text-zinc-200"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Phone className="size-3.5 shrink-0 opacity-80" />
                          <span className="text-xs font-bold truncate">{opt.title}</span>
                        </div>
                        {isSelected && <Check className="size-3.5 shrink-0 text-primary" />}
                      </div>
                      <div className="text-[11px] opacity-75 truncate mt-0.5 pl-5">
                        {opt.subtitle}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Section: Android Permissions Checklist */}
            <div className="flex items-center justify-between px-4 pt-4 pb-2 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                  Mobile Permissions
                </span>
                {permStatus && (
                  <span
                    className={`px-1.5 py-0.5 rounded-sm text-[10px] font-semibold ${
                      missingCount === 0
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                        : "bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800"
                    }`}
                  >
                    {missingCount === 0 ? "All Allowed" : `${missingCount} Pending`}
                  </span>
                )}
              </div>

              {missingCount > 0 && (
                <button
                  type="button"
                  onClick={handleRequestAll}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-primary text-primary-foreground text-[11px] font-semibold cursor-pointer hover:bg-primary/90 transition-colors"
                >
                  <ShieldCheck className="size-3" />
                  <span>Enable All</span>
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-950">
              {permissionRows.map((row) => {
                const Icon = row.icon;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={row.onTap}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-zinc-950 hover:bg-slate-50/80 dark:hover:bg-zinc-900/60 active:bg-slate-100/70 transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`flex size-9 shrink-0 items-center justify-center rounded-sm ${
                          row.granted
                            ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        <Icon className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-semibold text-slate-900 dark:text-zinc-100">
                          {row.title}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                          {row.subtitle}
                        </p>
                      </div>
                    </div>

                    {row.granted ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800 text-[11px] font-semibold shrink-0">
                        <Check className="size-3" />
                        <span>Allowed</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm bg-primary/10 text-primary border border-primary/25 text-[11px] font-semibold shrink-0">
                        <span>Allow</span>
                        <ChevronRight className="size-3" />
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Fallback: Open Android App Info Settings */}
              <button
                type="button"
                onClick={() => openNativeAppInfoSettings()}
                className="w-full flex items-center justify-between gap-3 px-4 py-3 bg-slate-50/50 dark:bg-zinc-900/30 hover:bg-slate-100/70 dark:hover:bg-zinc-900/60 transition-colors text-left cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-slate-200/70 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                    <ExternalLink className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-slate-800 dark:text-zinc-200">
                      Open Android App Permissions
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                      Use if a permission popup is blocked on your device
                    </p>
                  </div>
                </div>
                <ChevronRight className="size-4 text-slate-400 shrink-0" />
              </button>
            </div>
          </>
        )}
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
