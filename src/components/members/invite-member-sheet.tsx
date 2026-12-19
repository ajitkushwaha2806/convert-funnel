"use client";

import { useState } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { FloatingField } from "@/components/ui/floating-field";
import { Loader2, Mail, Shield, User, UserPlus } from "lucide-react";

interface InviteMemberSheetProps {
  isOpen: boolean;
  onClose: () => void;
  organisationId?: string;
  organizationName?: string;
  onInvited: (inviteLink?: string) => void;
}

export function InviteMemberSheet({
  isOpen,
  onClose,
  organisationId,
  organizationName = "Organization",
  onInvited,
}: InviteMemberSheetProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Member" | "Admin">("Member");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!organisationId) {
      setError("No active organisation selected.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/organisations/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          organisationId,
          email: cleanEmail,
          role,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to send invite");
      }

      setEmail("");
      setRole("Member");
      onInvited(data.inviteLink);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send invite");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-[420px] p-0 flex flex-col justify-between bg-white dark:bg-zinc-900"
      >
        <div className="p-5 sm:p-6 space-y-6">
          <SheetHeader className="text-left space-y-1 p-0">
            <SheetTitle className="text-lg font-bold text-slate-900 dark:text-zinc-100">
              Invite to Organization
            </SheetTitle>
            <SheetDescription className="text-xs text-slate-500 dark:text-zinc-400">
              Send an invite link to join {organizationName}
            </SheetDescription>
          </SheetHeader>

          <form id="invite-member-form" onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <FloatingField
              id="invite-email"
              label="Email Address *"
              icon={Mail}
              type="email"
              placeholder="colleague@company.com"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              labelBgClassName="bg-white dark:bg-zinc-900"
              autoFocus
              required
            />

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 dark:text-zinc-200 block">
                Role in Organization
              </label>
              <div className="grid grid-cols-2 gap-1.5 rounded-md bg-slate-100/90 dark:bg-zinc-800 p-1 border border-slate-200/70 dark:border-zinc-700">
                <button
                  type="button"
                  onClick={() => setRole("Member")}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-all cursor-pointer ${
                    role === "Member"
                      ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-800"
                  }`}
                >
                  <User className="size-3.5" />
                  <span>Member</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole("Admin")}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold transition-all cursor-pointer ${
                    role === "Admin"
                      ? "bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 shadow-xs"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-800"
                  }`}
                >
                  <Shield className="size-3.5" />
                  <span>Admin</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        <div className="border-t border-slate-200/70 dark:border-zinc-800 p-4 sm:px-6 bg-white dark:bg-zinc-900 grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-10 text-xs font-semibold cursor-pointer"
          >
            Close
          </Button>
          <Button
            type="submit"
            form="invite-member-form"
            disabled={isSubmitting}
            className="h-10 gap-1.5 bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>Sending...</span>
              </>
            ) : (
              <>
                <UserPlus className="size-3.5" />
                <span>Send Invite</span>
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
