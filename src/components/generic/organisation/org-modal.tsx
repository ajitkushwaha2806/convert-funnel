"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Organisation } from "@/components/generic/organisation/organisation.types";
import { Building2, Loader2, Sparkles } from "lucide-react";

interface OrgModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingOrg?: Organisation | null;
  onSave: (data: { name: string; logo?: string }) => Promise<void>;
}

export function OrgModal({ isOpen, onClose, editingOrg, onSave }: OrgModalProps) {
  const [name, setName] = useState("");
  const [logo, setLogo] = useState("/logo.png");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setName(editingOrg ? editingOrg.name : "");
      setLogo(editingOrg ? editingOrg.logo || "/logo.png" : "/logo.png");
      setError(null);
    }
  }, [isOpen, editingOrg]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Organisation name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({ name: name.trim(), logo: logo.trim() || "/logo.png" });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to save organisation");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[420px] p-0 overflow-hidden border-slate-200 dark:border-slate-800">
        <div className="bg-slate-900 p-5 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-white">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <Building2 className="h-4 w-4 text-indigo-300" />
              </div>
              <span>{editingOrg ? "Edit Organisation" : "Create Organisation"}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-300">
              {editingOrg
                ? "Update your organisation name or logo."
                : "Create a separate workspace with its own leads, challenges, and analytics."}
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Organisation Name
            </label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Zomato Growth Studio"
              className="h-9 text-xs font-medium"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Logo URL (Optional)
            </label>
            <Input
              value={logo}
              onChange={(e) => setLogo(e.target.value)}
              placeholder="/logo.png"
              className="h-9 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onClose}
              className="text-xs cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={isSubmitting}
              className="gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{editingOrg ? "Save Changes" : "Create Organisation"}</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
