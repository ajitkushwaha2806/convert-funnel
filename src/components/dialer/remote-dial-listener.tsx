"use client";

import { useEffect, useRef, useState } from "react";
import {
  base64ToBlob,
  isNativeCapacitorDialer,
  placeNativeCall,
  requestNativeDialerPermissions,
  subscribeNativeCallEnded,
  syncNativeBackgroundDialer,
} from "@/lib/capacitor-dialer";
import { Phone, PhoneCall, X } from "lucide-react";

interface ActiveRemoteCmd {
  id: string;
  leadId: string;
  phone: string;
  restaurantName?: string;
  organisationId?: string;
}

export function RemoteDialListener() {
  const [banner, setBanner] = useState<string>("");
  const [pendingPrompt, setPendingPrompt] = useState<ActiveRemoteCmd | null>(null);
  const activeCmdRef = useRef<ActiveRemoteCmd | null>(null);
  const autoAcceptRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isNativeCapacitorDialer()) return;

    let unsub: (() => void) | undefined;
    let cancelled = false;

    const syncSettings = async () => {
      try {
        const res = await fetch("/api/settings", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        const enabled = Boolean(data?.autoAcceptCall);
        autoAcceptRef.current = enabled;

        if (data?.dialerToken) {
          await syncNativeBackgroundDialer({
            enabled,
            autoAccept: enabled,
            serverUrl: window.location.origin,
            token: data.dialerToken,
          });
        }
      } catch {
        // Ignore transient errors
      }
    };

    syncSettings();

    subscribeNativeCallEnded(async (ev) => {
      const cmd = activeCmdRef.current;
      if (!cmd || ev.leadId !== cmd.leadId) return;
      activeCmdRef.current = null;

      try {
        let recordingUrl: string | undefined;
        if (ev.recordingBase64) {
          const blob = base64ToBlob(
            ev.recordingBase64,
            ev.recordingMimeType || "audio/mp4"
          );
          const fd = new FormData();
          fd.append("file", blob, `call-${cmd.leadId}.m4a`);
          fd.append("leadId", cmd.leadId);
          if (cmd.organisationId) fd.append("organisationId", cmd.organisationId);
          if (ev.durationSec > 0) fd.append("durationSec", String(ev.durationSec));

          const upRes = await fetch("/api/calls/recording", {
            method: "POST",
            body: fd,
          });
          if (upRes.ok) {
            const upData = await upRes.json();
            recordingUrl = upData?.url;
          }
        }

        await fetch("/api/calls/commands", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: cmd.id,
            status: "completed",
            outcome: ev.outcome,
            durationSec: ev.durationSec,
            ...(recordingUrl ? { recordingUrl } : {}),
          }),
        });
      } catch (err) {
        console.error("Failed to report remote call result:", err);
      } finally {
        setBanner("");
      }
    }).then((fn) => {
      if (cancelled) fn();
      else unsub = fn;
    });

    const interval = setInterval(async () => {
      if (activeCmdRef.current || pendingPrompt) return;
      try {
        const res = await fetch("/api/calls/commands?mode=listen", {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        const cmd = json?.command as ActiveRemoteCmd | null;
        if (!cmd) return;

        if (!autoAcceptRef.current) {
          setPendingPrompt(cmd);
          return;
        }

        const granted = await requestNativeDialerPermissions();
        if (!granted) {
          setBanner("Allow Phone & Call Log permissions to dial from laptop");
          return;
        }

        activeCmdRef.current = cmd;
        setBanner(`Dialing ${cmd.restaurantName || cmd.phone} from laptop...`);
        await placeNativeCall(cmd.phone, cmd.leadId);
      } catch {
        // Ignore transient network errors during background polling
      }
    }, 2500);

    return () => {
      cancelled = true;
      clearInterval(interval);
      unsub?.();
    };
  }, [pendingPrompt]);

  if (pendingPrompt) {
    return (
      <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 rounded-md border border-emerald-500/30 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-xs shadow-xl">
        <div className="min-w-0">
          <div className="font-bold text-slate-900 dark:text-zinc-100 truncate">
            Dial {pendingPrompt.restaurantName || pendingPrompt.phone}?
          </div>
          <div className="text-[11px] text-slate-500">{pendingPrompt.phone}</div>
        </div>
        <button
          type="button"
          onClick={async () => {
            const cmd = pendingPrompt;
            setPendingPrompt(null);
            const granted = await requestNativeDialerPermissions();
            if (!granted) return;
            activeCmdRef.current = cmd;
            setBanner(`Dialing ${cmd.restaurantName || cmd.phone}...`);
            await placeNativeCall(cmd.phone, cmd.leadId);
          }}
          className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 font-semibold cursor-pointer"
        >
          <Phone className="h-3.5 w-3.5" />
          <span>Call</span>
        </button>
        <button
          type="button"
          onClick={async () => {
            const cmd = pendingPrompt;
            setPendingPrompt(null);
            await fetch("/api/calls/commands", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ id: cmd.id, status: "cancelled" }),
            });
          }}
          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  if (!banner) return null;

  return (
    <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-md bg-emerald-600 text-white px-3.5 py-2 text-xs font-semibold shadow-lg">
      <PhoneCall className="h-3.5 w-3.5 animate-pulse" />
      <span>{banner}</span>
    </div>
  );
}
