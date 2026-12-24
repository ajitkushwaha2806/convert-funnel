"use client";

import { WorkspaceShell } from "@/components/sidebar/workspace-shell";
import { Button } from "@/components/ui/button";
import { Download, Globe, Smartphone } from "lucide-react";

export default function DownloadsPage() {
  return (
    <WorkspaceShell>
      <div className="w-full rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 sm:p-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/70 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <Globe className="size-4" />
            </div>
            <h1 className="text-base font-bold text-slate-900 dark:text-zinc-100">
              Leadio Extension
            </h1>
          </div>

          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Capture WhatsApp Web leads directly into Leadio.
          </p>

          <div>
            <a
              href="/downloads/leadio-extension.zip"
              download="leadio-extension.zip"
              className="inline-block"
            >
              <Button
                type="button"
                className="h-9 px-4 gap-2 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold rounded-md shadow-2xs cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Download Extension</span>
              </Button>
            </a>
          </div>
        </div>

        <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/80 dark:bg-zinc-900/70 p-5 space-y-3">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-emerald-600 text-white">
              <Smartphone className="size-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900 dark:text-zinc-100">
              Leadio Android App
            </h2>
          </div>

          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Install the APK for SIM calling, auto Ringing disposition &amp; call recording sync.
          </p>

          <div>
            <a
              href="/downloads/leadio-crm.apk"
              download="leadio-crm.apk"
              className="inline-block"
            >
              <Button
                type="button"
                className="h-9 px-4 gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-md shadow-2xs cursor-pointer"
              >
                <Download className="size-3.5" />
                <span>Download APK</span>
              </Button>
            </a>
          </div>
        </div>
        </div>
      </div>
    </WorkspaceShell>
  );
}
