"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AssignableMember, MemberAvatar } from "./lead-table-cell-renderers";
import { Check, Loader2, Search, UserPlus, Users } from "lucide-react";

interface AssignNextModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: AssignableMember[];
  filters: {
    organisationId?: string;
    search?: string;
    status?: string;
    service?: string;
    source?: string;
    selectedDate?: string;
  };
  onAssigned: (count: number) => void;
}

const COUNT_PRESETS = [25, 50, 100, 200];

export function AssignNextModal({
  open,
  onOpenChange,
  members,
  filters,
  onAssigned,
}: AssignNextModalProps) {
  const [count, setCount] = useState<number>(50);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [allDates, setAllDates] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const filteredMembers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q)
    );
  }, [members, query]);

  const selectedMembers = useMemo(
    () => members.filter((m) => selectedIds.includes(m.id)),
    [members, selectedIds]
  );

  const toggleMember = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
    if (error) setError("");
  };

  const handleAssign = async () => {
    const targetCount = Math.min(1000, Math.max(1, Number(count) || 0));
    if (targetCount < 1) {
      setError("Enter at least 1 lead to assign.");
      return;
    }
    if (selectedMembers.length === 0) {
      setError("Select at least one team member.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/leads/batch", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assignNextCount: targetCount,
          organisationId: filters.organisationId,
          filters: {
            ...filters,
            selectedDate: allDates ? "all" : filters.selectedDate,
          },
          assignees: selectedMembers.map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            initials: m.initials,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Failed to assign leads");
      }
      const modified = Number(data?.modifiedCount || 0);
      if (modified === 0) {
        setError("No unassigned leads matched the current filters.");
        return;
      }
      onAssigned(modified);
      onOpenChange(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to assign leads");
    } finally {
      setIsSubmitting(false);
    }
  };

  const perMember =
    selectedMembers.length > 0 && count > 0
      ? Math.floor(count / selectedMembers.length)
      : 0;

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent className="p-0 gap-0 max-w-[460px] rounded-md bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
        <DialogHeader className="px-5 py-4 border-b border-slate-100 dark:border-zinc-800 text-left">
          <div className="flex items-center gap-2.5 pr-6">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
              <UserPlus className="h-4 w-4" />
            </div>
            <div>
              <DialogTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100">
                Assign Next Unassigned Leads
              </DialogTitle>
              <DialogDescription className="text-[11px] text-slate-500 dark:text-zinc-400">
                Distribute unassigned leads evenly across selected members
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[75dvh] overflow-y-auto">
          {error && (
            <div className="rounded-md border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Lead Count Selector */}
          <div className="space-y-2">
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
              Number of Unassigned Leads
            </label>
            <div className="grid grid-cols-4 gap-2">
              {COUNT_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setCount(preset)}
                  className={`h-9 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                    count === preset
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-50"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
            <input
              type="number"
              min={1}
              max={1000}
              value={count}
              onChange={(e) => setCount(Math.max(0, Number(e.target.value)))}
              placeholder="Custom count (1–1000)"
              className="w-full h-9 px-3 rounded-md border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950/50 text-xs font-semibold text-slate-900 dark:text-zinc-100 focus:outline-none focus:bg-white focus:border-primary"
            />
          </div>

          {/* Date Scope Toggle */}
          <label className="flex items-center justify-between gap-3 rounded-md border border-slate-200/80 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40 px-3 py-2.5 cursor-pointer select-none">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                Include all dates
              </div>
              <div className="text-[11px] text-slate-500 dark:text-zinc-400">
                {allDates
                  ? "Pulls from all unassigned leads matching other filters"
                  : "Pulls only from currently selected date range"}
              </div>
            </div>
            <input
              type="checkbox"
              checked={allDates}
              onChange={(e) => setAllDates(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-primary shrink-0 cursor-pointer"
            />
          </label>

          {/* Team Members Multi-Select */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Select Members ({selectedMembers.length} selected)
              </span>
              <div className="flex items-center gap-2 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSelectedIds(members.map((m) => m.id))}
                  className="text-primary hover:underline cursor-pointer"
                >
                  Select all
                </button>
                {selectedMembers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 overflow-hidden">
              <div className="relative p-2 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40">
                <Search className="absolute left-4.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search team member..."
                  className="w-full h-8 pl-7 pr-2.5 rounded-sm border border-slate-200/80 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-xs focus:outline-none focus:border-primary"
                />
              </div>

              <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filteredMembers.length === 0 ? (
                  <div className="py-6 text-center text-xs text-slate-400">
                    No members found
                  </div>
                ) : (
                  filteredMembers.map((m) => {
                    const isSelected = selectedIds.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => toggleMember(m.id)}
                        className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-primary/[0.06]"
                            : "hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <MemberAvatar
                            name={m.name}
                            initials={m.initials}
                            avatar={m.avatar}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                              {m.name}
                            </div>
                            <div className="text-[10.5px] text-slate-400 truncate">
                              {m.email}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                            isSelected
                              ? "bg-primary border-primary text-primary-foreground"
                              : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                          }`}
                        >
                          {isSelected && <Check className="h-3 w-3" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {selectedMembers.length > 0 && count > 0 && (
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-primary bg-primary/10 border border-primary/20 rounded-md px-2.5 py-1.5">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span>
                  ~{perMember} lead{perMember === 1 ? "" : "s"} per member (round-robin across {selectedMembers.length} member{selectedMembers.length === 1 ? "" : "s"})
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2 bg-slate-50/50 dark:bg-zinc-950/30">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs font-semibold rounded-md cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            disabled={isSubmitting || selectedMembers.length === 0 || count < 1}
            onClick={handleAssign}
            className="h-9 px-4 gap-1.5 text-xs font-bold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Assigning...</span>
              </>
            ) : (
              <span>Assign {count || 0} Leads</span>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
