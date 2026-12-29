"use client";

import { useState } from "react";
import { usePostHog } from "posthog-js/react";
import { usePathname } from "next/navigation";
import { useOrganisation } from "@/contexts/organisation-context";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Bug, CheckCircle2, Flag } from "lucide-react";

const CATEGORIES = [
  { id: "ui_bug", label: "UI / Layout" },
  { id: "api_error", label: "API / Loading Error" },
  { id: "lead_distribution", label: "Lead Distribution" },
  { id: "dialer", label: "Dialer / Calls" },
  { id: "other", label: "Other" },
] as const;

const SEVERITIES = [
  { id: "high", label: "High (Blocking)", cls: "border-rose-200 bg-rose-50 text-rose-700" },
  { id: "medium", label: "Medium", cls: "border-amber-200 bg-amber-50 text-amber-700" },
  { id: "low", label: "Low", cls: "border-slate-200 bg-slate-50 text-slate-700" },
] as const;

export function FlagIssueButton() {
  const ph = usePostHog();
  const pathname = usePathname();
  const { activeOrgId, activeOrg } = useOrganisation();

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("ui_bug");
  const [severity, setSeverity] = useState<string>("medium");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (!trimmed) return;

    const replayUrl =
      ph?.get_session_replay_url?.({ withTimestamp: true }) || "";

    ph?.capture("issue_flagged", {
      category,
      severity,
      description: trimmed,
      pathname,
      page_url: typeof window !== "undefined" ? window.location.href : pathname,
      organisationId: activeOrgId || undefined,
      organisationName: activeOrg?.name || undefined,
      session_replay_url: replayUrl,
    });

    setSubmitted(true);
    setTimeout(() => {
      setOpen(false);
      setSubmitted(false);
      setDescription("");
    }, 1100);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setSubmitted(false);
          setOpen(true);
        }}
        title="Flag Software Issue (attaches Session Replay)"
        aria-label="Flag Issue"
        className="inline-flex h-8 items-center gap-1.5 px-2.5 rounded-md border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-600 dark:text-zinc-300 hover:text-rose-600 hover:border-rose-200 hover:bg-rose-50/50 text-xs font-semibold transition-colors cursor-pointer"
      >
        <Flag className="h-3.5 w-3.5" />
        <span className="hidden lg:inline">Flag Issue</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[440px] p-5 rounded-md border-slate-200 dark:border-zinc-800">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800">
            <div className="flex h-8 w-8 items-center justify-center rounded-sm bg-rose-100 text-rose-600">
              <Bug className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Flag Software Issue
              </DialogTitle>
              <p className="text-[11px] text-slate-500">
                Automatically attaches your current session replay &amp; page logs
              </p>
            </div>
          </div>

          {submitted ? (
            <div className="py-8 flex flex-col items-center text-center gap-2">
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
              <p className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Issue Flagged
              </p>
              <p className="text-xs text-slate-500">
                Linked to your PostHog session replay for debugging.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5 pt-1">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Area
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategory(c.id)}
                      className={`px-2.5 py-1 rounded-sm border text-[11px] font-semibold cursor-pointer transition-colors ${
                        category === c.id
                          ? "bg-primary/10 border-primary/40 text-primary"
                          : "bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Severity
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SEVERITIES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSeverity(s.id)}
                      className={`px-2.5 py-1 rounded-sm border text-[11px] font-semibold cursor-pointer transition-colors ${
                        severity === s.id
                          ? s.cls + " ring-1 ring-offset-1 ring-slate-300"
                          : "bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  What went wrong? *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what happened or what didn't work..."
                  className="w-full p-2.5 rounded-sm border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:border-primary resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOpen(false)}
                  className="h-9 px-3 rounded-sm text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="h-9 px-4 rounded-sm bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                >
                  Flag Issue
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
