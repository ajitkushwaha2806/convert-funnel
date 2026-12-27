"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { DatePicker, TimePicker } from "@/components/ui/custom-date-picker";
import { useOrganisation } from "@/contexts/organisation-context";
import { SERVICES_CONFIG, STATUS_CONFIG } from "../constants/lead-table.constants";
import { ServiceSolidIcon, StatusSolidIcon } from "./lead-table-cell-renderers";
import { Lead, LeadStatus } from "@/types/lead";
import {
  base64ToBlob,
  isNativeCapacitorDialer,
  placeNativeCall,
  requestNativeDialerPermissions,
  subscribeNativeCallEnded,
} from "@/lib/capacitor-dialer";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  MapPin,
  Mic,
  Phone,
  PhoneCall,
  PhoneOff,
  Smartphone,
  Square,
  Upload,
  X,
} from "lucide-react";

interface PowerDialerSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  leads: Lead[];
  initialLeadId?: string | null;
  onUpdateLead: (id: string, updates: Partial<Lead>) => Promise<Lead | null | void>;
  onOpenConvertModal?: (lead: Lead) => void;
  onOpenNotInterestedModal?: (lead: Lead) => void;
}

function formatTimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function PowerDialerSheet({
  open,
  onOpenChange,
  leads,
  initialLeadId,
  onUpdateLead,
  onOpenConvertModal,
  onOpenNotInterestedModal,
}: PowerDialerSheetProps) {
  const { activeOrgId } = useOrganisation();

  // Prioritize New & Not Connected leads at the front of the queue
  const queue = useMemo(() => {
    const priority: Record<LeadStatus, number> = {
      new: 0,
      not_connected: 1,
      in_discussion: 2,
      converted: 3,
      not_interested: 4,
      invalid_number: 5,
    };
    return [...leads].sort(
      (a, b) => (priority[a.status] ?? 9) - (priority[b.status] ?? 9)
    );
  }, [leads]);

  const [index, setIndex] = useState(0);
  const [callSeconds, setCallSeconds] = useState(0);
  const [isCalling, setIsCalling] = useState(false);
  const [isNativeApp, setIsNativeApp] = useState(false);
  const [autoRingDispose, setAutoRingDispose] = useState(true);
  const [nativeStatusMsg, setNativeStatusMsg] = useState<string>("");
  const [remoteCommandId, setRemoteCommandId] = useState<string>("");
  const [remoteRecordingUrl, setRemoteRecordingUrl] = useState<string>("");
  const [ringingSeconds, setRingingSeconds] = useState<number>(0);
  const [lastCallOutcome, setLastCallOutcome] = useState<string>("");

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioPreviewUrl, setAudioPreviewUrl] = useState<string>("");
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Disposition remark & follow-up
  const [remark, setRemark] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [followUpTime, setFollowUpTime] = useState("17:00");
  const [isSaving, setIsSaving] = useState(false);

  const currentLead = queue[index];

  useEffect(() => {
    setIsNativeApp(isNativeCapacitorDialer());
  }, []);

  useEffect(() => {
    if (!isCalling) return;
    const t = setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [isCalling]);

  useEffect(() => {
    if (open && initialLeadId) {
      const targetIdx = queue.findIndex((l) => l.id === initialLeadId);
      if (targetIdx >= 0) {
        setIndex(targetIdx);
      }
    }
  }, [open, initialLeadId, queue]);

  useEffect(() => {
    if (!open || !isNativeApp) return;
    let unsub: (() => void) | undefined;

    subscribeNativeCallEnded(async (ev) => {
      setIsCalling(false);
      if (!currentLead || ev.leadId !== currentLead.id) return;

      if (ev.durationSec > 0) {
        setCallSeconds(ev.durationSec);
      }
      if (ev.ringingDurationSec !== undefined) {
        setRingingSeconds(ev.ringingDurationSec);
      }
      setLastCallOutcome(ev.outcome);

      if (ev.recordingBase64) {
        const blob = base64ToBlob(
          ev.recordingBase64,
          ev.recordingMimeType || "audio/mp4"
        );
        clearAudio();
        setAudioBlob(blob);
        setAudioPreviewUrl(URL.createObjectURL(blob));
        setNativeStatusMsg("Call recording attached from phone");
      }

      if (autoRingDispose && ev.outcome === "ringing_no_answer") {
        const ringTag = ev.ringingDurationSec ? ` (${ev.ringingDurationSec}s ring)` : "";
        setNativeStatusMsg(`No answer${ringTag} — marking Ringing & moving next...`);
        await handleQuickDisposition(
          "not_connected",
          "Ringing / No Answer",
          undefined,
          0,
          ev.ringingDurationSec,
          "ringing_no_answer"
        );
      } else if (autoRingDispose && ev.outcome === "busy") {
        setNativeStatusMsg("Busy detected — marking Busy & moving next...");
        await handleQuickDisposition(
          "not_connected",
          "Busy / Switched Off",
          undefined,
          0,
          ev.ringingDurationSec,
          "busy"
        );
      } else if (ev.outcome === "answered") {
        const ringStr = ev.ringingDurationSec ? ` • Ring: ${ev.ringingDurationSec}s` : "";
        setNativeStatusMsg(
          `Picked up (${formatTimer(ev.durationSec)}${ringStr}). Select disposition.`
        );
      }
    }).then((fn) => {
      unsub = fn;
    });

    return () => {
      unsub?.();
    };
  }, [open, isNativeApp, currentLead?.id, autoRingDispose]);

  useEffect(() => {
    if (!open || isNativeApp || !remoteCommandId) return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/calls/commands?id=${encodeURIComponent(remoteCommandId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) return;
        const json = await res.json();
        const cmd = json?.command;
        if (!cmd) return;

        if (cmd.status === "pending") {
          setNativeStatusMsg("Waiting for Leadio Android app...");
        } else if (cmd.status === "dialing") {
          setNativeStatusMsg("Dialing on your phone...");
        } else if (cmd.status === "completed") {
          clearInterval(interval);
          setRemoteCommandId("");
          setIsCalling(false);
          if (cmd.durationSec > 0) setCallSeconds(cmd.durationSec);
          if (cmd.ringingDurationSec !== undefined) setRingingSeconds(cmd.ringingDurationSec);
          if (cmd.outcome) setLastCallOutcome(cmd.outcome);
          if (cmd.recordingUrl) {
            setRemoteRecordingUrl(cmd.recordingUrl);
            setAudioPreviewUrl(cmd.recordingUrl);
          }

          if (autoRingDispose && (cmd.outcome === "ringing_no_answer" || cmd.outcome === "busy")) {
            // /api/calls/commands PATCH already saved status + ringingDurationSec into Lead history
            setNativeStatusMsg(
              cmd.outcome === "busy"
                ? "Busy — logged & moving next..."
                : `No answer (${cmd.ringingDurationSec || 0}s ring) — logged & moving next...`
            );
            const nextIdx = index + 1 < queue.length ? index + 1 : 0;
            setTimeout(() => resetForNextLead(nextIdx), 900);
          } else if (cmd.outcome === "answered") {
            const ringStr = cmd.ringingDurationSec ? ` • Ring: ${cmd.ringingDurationSec}s` : "";
            setNativeStatusMsg(
              `Picked up (${formatTimer(cmd.durationSec || 0)}${ringStr}) — select disposition`
            );
          } else {
            setNativeStatusMsg("Call ended — select disposition");
          }
        }
      } catch {
        // Ignore transient polling errors
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [open, isNativeApp, remoteCommandId, autoRingDispose]);

  useEffect(() => {
    if (!open) {
      setIsCalling(false);
      setCallSeconds(0);
      setNativeStatusMsg("");
      setRemoteCommandId("");
      setRemoteRecordingUrl("");
      stopRecording();
      clearAudio();
      setRemark("");
      setFollowUpDate("");
    }
  }, [open]);

  useEffect(() => {
    if (index >= queue.length && queue.length > 0) {
      setIndex(0);
    }
  }, [queue.length, index]);

  useEffect(() => {
    if (!isCalling) return;
    const t = setInterval(() => setCallSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isCalling]);

  useEffect(() => {
    if (!isRecording) return;
    const t = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [isRecording]);

  const clearAudio = () => {
    if (audioPreviewUrl && audioPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(audioPreviewUrl);
    }
    setAudioBlob(null);
    setAudioPreviewUrl("");
    setRemoteRecordingUrl("");
    setRecordSeconds(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const resetForNextLead = (nextIdx: number) => {
    setIsCalling(false);
    setCallSeconds(0);
    setNativeStatusMsg("");
    setRemoteCommandId("");
    setRemoteRecordingUrl("");
    setRingingSeconds(0);
    setLastCallOutcome("");
    stopRecording();
    clearAudio();
    setRemark("");
    setFollowUpDate("");
    setFollowUpTime("17:00");
    setIndex(nextIdx);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        setAudioBlob(blob);
        setAudioPreviewUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((tr) => tr.stop());
      };
      mediaRecorderRef.current = recorder;
      clearAudio();
      recorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Microphone permission error:", err);
      alert("Microphone access is required to record call audio.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileAttach = (file: File) => {
    clearAudio();
    setAudioBlob(file);
    setAudioPreviewUrl(URL.createObjectURL(file));
  };

  const uploadRecordingIfPresent = async (leadId: string): Promise<string | undefined> => {
    if (!audioBlob) return undefined;
    const fd = new FormData();
    fd.append("file", audioBlob, `call-${leadId}.webm`);
    fd.append("leadId", leadId);
    if (activeOrgId) fd.append("organisationId", activeOrgId);
    const dur = recordSeconds || callSeconds;
    if (dur > 0) fd.append("durationSec", String(dur));

    const res = await fetch("/api/calls/recording", {
      method: "POST",
      body: fd,
    });
    if (!res.ok) return undefined;
    const data = await res.json();
    return data?.url as string | undefined;
  };

  const handleQuickDisposition = async (
    targetStatus: LeadStatus,
    defaultNote: string,
    overrideRecordingUrl?: string,
    overrideDurationSec?: number,
    overrideRingingSec?: number,
    overrideOutcome?: string
  ) => {
    if (!currentLead || isSaving) return;
    setIsSaving(true);
    try {
      if (isRecording) stopRecording();
      const recordingUrl =
        overrideRecordingUrl ||
        remoteRecordingUrl ||
        (await uploadRecordingIfPresent(currentLead.id));

      let dueIso: string | undefined;
      if (followUpDate) {
        const [y, m, d] = followUpDate.split("-").map(Number);
        const [hh, mm] = (followUpTime || "17:00").split(":").map(Number);
        dueIso = new Date(y, m - 1, d, hh, mm, 0, 0).toISOString();
      }

      const finalNote = remark.trim() || defaultNote;
      const finalDur = overrideDurationSec ?? (recordSeconds || callSeconds);
      const finalRing = overrideRingingSec ?? ringingSeconds;
      const finalOutcome = overrideOutcome || lastCallOutcome || undefined;
      const updates: Partial<Lead> = {
        status: targetStatus,
        notes: finalNote,
        ...(dueIso ? { paymentDueDate: dueIso } : {}),
        ...(recordingUrl ? { recordingUrl } : {}),
        ...(finalDur > 0 ? { callDurationSec: finalDur } : {}),
        ...(finalRing > 0 ? { ringingDurationSec: finalRing } : {}),
        ...(finalOutcome ? { callOutcome: finalOutcome } : {}),
      };

      await onUpdateLead(currentLead.id, updates);

      const nextIdx = index + 1 < queue.length ? index + 1 : 0;
      resetForNextLead(nextIdx);
    } catch (err) {
      console.error("Dialer disposition error:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const statusMeta = currentLead
    ? STATUS_CONFIG[currentLead.status] || STATUS_CONFIG.new
    : STATUS_CONFIG.new;

  const handleCutCall = () => {
    setIsCalling(false);
    setRemoteCommandId("");
    setNativeStatusMsg("Call cut — select disposition");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        hideCloseButton
        className="!inset-0 !w-full !max-w-none sm:!max-w-none h-dvh p-0 flex flex-col bg-slate-50 dark:bg-zinc-950 border-0"
      >
        <SheetHeader className="px-4 sm:px-6 py-3 border-b border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 shrink-0">
          <div className="max-w-2xl mx-auto w-full flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground shadow-2xs">
                <PhoneCall className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <span>Phone Dialer</span>
                  {isNativeApp && (
                    <span className="inline-flex items-center gap-1 rounded-sm bg-emerald-50 text-emerald-700 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold">
                      <Smartphone className="h-2.5 w-2.5" />
                      Android Auto
                    </span>
                  )}
                </SheetTitle>
                <SheetDescription className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                  {isNativeApp
                    ? "Auto-dials via SIM, detects ringing & syncs recording"
                    : "Dial via phone, cut call & log disposition"}
                </SheetDescription>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {queue.length > 0 && (
                <div className="flex items-center gap-1 mr-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={index === 0}
                    onClick={() => resetForNextLead(Math.max(0, index - 1))}
                    className="h-8 w-8 rounded-md cursor-pointer"
                    title="Previous lead"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <span className="rounded-md bg-primary/10 border border-primary/20 px-2.5 py-1 text-[11px] font-bold text-primary tabular-nums">
                    {index + 1} / {queue.length}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    disabled={index + 1 >= queue.length}
                    onClick={() =>
                      resetForNextLead(Math.min(queue.length - 1, index + 1))
                    }
                    className="h-8 w-8 rounded-md cursor-pointer"
                    title="Next lead"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => onOpenChange(false)}
                className="h-8 w-8 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-zinc-100 cursor-pointer"
                aria-label="Close dialer"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </SheetHeader>

        {queue.length === 0 || !currentLead ? (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-2">
            <PhoneOff className="h-8 w-8 text-slate-300" />
            <p className="text-sm font-semibold text-slate-700 dark:text-zinc-200">
              No leads in current view
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-400">
              Adjust your filters or date range to load leads into the dialer.
            </p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
            <div className="max-w-2xl mx-auto w-full space-y-3.5">
              {/* Lead Hero Card */}
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3 shadow-2xs">
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0">
                    <div className="text-base font-bold text-slate-900 dark:text-zinc-100 truncate">
                      {currentLead.restaurantName || currentLead.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 flex items-center gap-1.5 mt-0.5">
                      {currentLead.name &&
                        currentLead.name.toLowerCase() !==
                          (currentLead.restaurantName || "").toLowerCase() && (
                          <>
                            <span>{currentLead.name}</span>
                            {currentLead.city && <span>•</span>}
                          </>
                        )}
                      {currentLead.city && (
                        <span className="inline-flex items-center gap-0.5">
                          <MapPin className="h-3 w-3" />
                          {currentLead.city}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold border shrink-0 ${statusMeta.buttonClass}`}
                  >
                    <StatusSolidIcon status={currentLead.status} />
                    <span>{statusMeta.label}</span>
                  </span>
                </div>

                {/* Services & Zomato URL */}
                {(currentLead.services.length > 0 || currentLead.zomatoUrl) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {currentLead.services.map((svc) => {
                      const cfg = SERVICES_CONFIG[svc];
                      return (
                        <span
                          key={svc}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-[10.5px] font-semibold ${
                            cfg?.color || "bg-slate-100 text-slate-700"
                          }`}
                        >
                          <ServiceSolidIcon service={svc} className="h-3 w-3" />
                          <span>{cfg?.short || cfg?.label || svc}</span>
                        </span>
                      );
                    })}
                    {currentLead.zomatoUrl && (
                      <a
                        href={
                          currentLead.zomatoUrl.startsWith("http")
                            ? currentLead.zomatoUrl
                            : `https://${currentLead.zomatoUrl}`
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-rose-50 text-rose-700 border border-rose-200 text-[10.5px] font-semibold"
                      >
                        <span>Zomato</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                )}

                {/* Call / Call Cut Controls */}
                <div className="pt-1 flex items-center gap-2">
                  {isCalling ? (
                    <>
                      <div className="flex-1 h-11 px-3.5 rounded-md bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="size-2.5 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                          <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 truncate tabular-nums">
                            {currentLead.phone}
                          </span>
                        </div>
                        <span className="rounded-sm bg-emerald-600 text-white px-2 py-0.5 text-xs font-bold tabular-nums shrink-0">
                          {formatTimer(callSeconds)}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCutCall}
                        className="h-11 px-4 rounded-md bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 shadow-2xs cursor-pointer transition-colors"
                      >
                        <PhoneOff className="h-4 w-4" />
                        <span>Cut Call</span>
                      </button>
                    </>
                  ) : isNativeApp ? (
                    <button
                      type="button"
                      onClick={async () => {
                        const granted = await requestNativeDialerPermissions();
                        if (!granted) {
                          setNativeStatusMsg("Please allow Phone & Call Log permissions");
                          return;
                        }
                        setNativeStatusMsg("Dialing via SIM...");
                        setCallSeconds(0);
                        setIsCalling(true);
                        await placeNativeCall(currentLead.phone, currentLead.id);
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-2 h-11 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                    >
                      <Phone className="h-4 w-4" />
                      <span>Call {currentLead.phone}</span>
                    </button>
                  ) : (
                    <div className="flex-1 flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            setNativeStatusMsg("Sending call to Leadio phone app...");
                            setCallSeconds(0);
                            setIsCalling(true);
                            const res = await fetch("/api/calls/commands", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                leadId: currentLead.id,
                                phone: currentLead.phone,
                                restaurantName:
                                  currentLead.restaurantName || currentLead.name,
                                organisationId: activeOrgId || undefined,
                              }),
                            });
                            const data = await res.json();
                            if (res.ok && data?.id) {
                              setRemoteCommandId(data.id);
                              setNativeStatusMsg("Waiting for Leadio Android app...");
                            } else {
                              setIsCalling(false);
                              setNativeStatusMsg(
                                data?.error || "Failed to send call to phone"
                              );
                            }
                          } catch {
                            setIsCalling(false);
                            setNativeStatusMsg("Failed to send call to phone");
                          }
                        }}
                        className="flex-1 min-w-0 inline-flex items-center justify-center gap-2 h-11 px-3 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                      >
                        <Smartphone className="h-4 w-4 shrink-0" />
                        <span className="truncate">
                          Dial on Phone ({currentLead.phone})
                        </span>
                      </button>
                      <a
                        href={`tel:${currentLead.phone}`}
                        onClick={() => {
                          setCallSeconds(0);
                          setIsCalling(true);
                        }}
                        title="Open default phone dialer"
                        className="inline-flex items-center justify-center h-11 w-11 rounded-md border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 text-slate-700 dark:text-zinc-200 shrink-0"
                      >
                        <Phone className="h-4 w-4" />
                      </a>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-600 dark:text-zinc-300">
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoRingDispose}
                      onChange={(e) => setAutoRingDispose(e.target.checked)}
                      className="rounded border-slate-300 text-primary"
                    />
                    <span>Auto-mark Ringing &amp; next lead</span>
                  </label>
                  {nativeStatusMsg && (
                    <span className="text-primary font-semibold truncate max-w-[200px]">
                      {nativeStatusMsg}
                    </span>
                  )}
                </div>
              </div>

              {/* Call Recording Section */}
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Call Recording (Optional)
                </span>
                {isRecording && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-rose-600 tabular-nums">
                    <span className="size-2 rounded-full bg-rose-600 animate-pulse" />
                    Recording {formatTimer(recordSeconds)}
                  </span>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileAttach(f);
                }}
              />

              <div className="grid grid-cols-2 gap-2">
                {!isRecording ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={startRecording}
                    className="h-8 text-xs gap-1.5 rounded-md font-semibold cursor-pointer"
                  >
                    <Mic className="h-3.5 w-3.5 text-primary" />
                    <span>Record Audio</span>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    onClick={stopRecording}
                    className="h-8 text-xs gap-1.5 rounded-md font-semibold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                  >
                    <Square className="h-3 w-3 fill-current" />
                    <span>Stop ({formatTimer(recordSeconds)})</span>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-8 text-xs gap-1.5 rounded-md font-semibold cursor-pointer"
                >
                  <Upload className="h-3.5 w-3.5 text-primary" />
                  <span>Attach File</span>
                </Button>
              </div>

              {audioPreviewUrl && (
                <div className="flex items-center gap-2 pt-1">
                  <audio controls src={audioPreviewUrl} className="flex-1 h-8" />
                  <button
                    type="button"
                    onClick={clearAudio}
                    className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                    title="Remove recording"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Remark & Follow-up */}
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3 shadow-2xs">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Call Remark
                </label>
                <textarea
                  rows={2}
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Write what was discussed (optional for Ringing)..."
                  className="w-full rounded-md border border-slate-200/90 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950/50 p-2.5 text-xs focus:outline-none focus:border-primary focus:bg-white dark:focus:bg-zinc-900 resize-none"
                />
              </div>

              {(currentLead.status === "in_discussion" ||
                (currentLead.status === "converted" &&
                  (currentLead.pendingAmount > 0 || Boolean(currentLead.paymentDueDate)))) && (
                <div className="grid grid-cols-2 gap-2">
                  <DatePicker
                    value={followUpDate}
                    onChange={setFollowUpDate}
                    placeholder={
                      currentLead.status === "converted"
                        ? "Payment due date"
                        : "Callback date"
                    }
                  />
                  <TimePicker value={followUpTime} onChange={setFollowUpTime} />
                </div>
              )}
            </div>

            {/* 1-Tap Dispositions */}
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3 shadow-2xs">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                1-Tap Disposition &amp; Next
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() =>
                    handleQuickDisposition("not_connected", "Ringing / No Answer")
                  }
                  className="h-9 text-xs font-semibold rounded-md border-purple-200 bg-purple-50/70 text-purple-800 hover:bg-purple-100 cursor-pointer"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : null}
                  Ringing / No Answer
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() =>
                    handleQuickDisposition("not_connected", "Busy / Switched Off")
                  }
                  className="h-9 text-xs font-semibold rounded-md border-amber-200 bg-amber-50/70 text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  Busy / Switch Off
                </Button>

                <Button
                  type="button"
                  disabled={isSaving}
                  onClick={() =>
                    handleQuickDisposition("in_discussion", "Connected - In Discussion")
                  }
                  className="h-9 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
                >
                  In Discussion
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  disabled={isSaving}
                  onClick={() => {
                    if (onOpenConvertModal) {
                      onOpenConvertModal(currentLead);
                    } else {
                      handleQuickDisposition("converted", "Converted on call");
                    }
                  }}
                  className="h-9 text-xs font-semibold rounded-md border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100 gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Converted</span>
                </Button>
              </div>

              <div className="flex items-center justify-between pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isSaving}
                  onClick={() => {
                    if (onOpenNotInterestedModal) {
                      onOpenNotInterestedModal(currentLead);
                    } else {
                      handleQuickDisposition("not_interested", "Not Interested");
                    }
                  }}
                  className="h-8 text-xs font-semibold text-rose-600 hover:text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  Not Interested
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    resetForNextLead(index + 1 < queue.length ? index + 1 : 0)
                  }
                  className="h-8 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  Skip to Next →
                </Button>
              </div>
            </div>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
