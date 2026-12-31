"use client";

import { useMemo, useState } from "react";
import { Check, Search, Users, X } from "lucide-react";
import { MemberAvatar } from "@/components/pages/leads/components/lead-table-cell-renderers";

export interface SelectableMember {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  initials?: string;
  badge?: string;
}

interface MemberMultiSelectorProps {
  label?: string;
  members: SelectableMember[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  searchPlaceholder?: string;
  emptyText?: string;
  maxHeightClassName?: string;
  showSelectAll?: boolean;
}

export function MemberMultiSelector({
  label = "Team Members",
  members,
  selectedIds,
  onChange,
  searchPlaceholder = "Search member by name or email...",
  emptyText = "No members found",
  maxHeightClassName = "max-h-56",
  showSelectAll = false,
}: MemberMultiSelectorProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.email && m.email.toLowerCase().includes(q))
    );
  }, [members, query]);

  const toggle = (id: string) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-primary/10 text-primary">
            <Users className="h-3 w-3" />
          </span>
          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
            {label}
          </span>
          <span
            className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold border tabular-nums ${
              selectedIds.length > 0
                ? "bg-primary/10 text-primary border-primary/25"
                : "bg-slate-100 text-slate-500 border-slate-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700"
            }`}
          >
            {selectedIds.length}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {showSelectAll &&
            members.length > 0 &&
            selectedIds.length < members.length && (
              <button
                type="button"
                onClick={() => onChange(members.map((m) => m.id))}
                className="text-[11px] font-semibold text-slate-500 hover:text-primary cursor-pointer"
              >
                Select all
              </button>
            )}
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => onChange([])}
              className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
            >
              Clear ({selectedIds.length})
            </button>
          )}
        </div>
      </div>

      <div className="rounded-lg border border-slate-200/90 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/40 overflow-hidden shadow-2xs">
        {members.length > 4 && (
          <div className="relative p-2 border-b border-slate-200/70 dark:border-zinc-800 bg-white dark:bg-zinc-900">
            <Search className="pointer-events-none absolute left-4.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full h-8 pl-7 pr-7 rounded-md border border-slate-200/80 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-950 text-xs text-slate-800 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary transition-colors"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        <div
          className={`${maxHeightClassName} overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800/80 bg-white dark:bg-zinc-900`}
        >
          {filtered.length === 0 ? (
            <div className="py-6 text-center text-xs text-slate-400">
              {emptyText}
            </div>
          ) : (
            filtered.map((m) => {
              const isSelected = selectedIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => toggle(m.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? "bg-primary/[0.07] hover:bg-primary/[0.1]"
                      : "hover:bg-slate-50 dark:hover:bg-zinc-800/60"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <MemberAvatar
                      name={m.name}
                      initials={m.initials}
                      avatar={m.avatar}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-xs truncate leading-tight ${
                          isSelected
                            ? "font-bold text-primary"
                            : "font-semibold text-slate-900 dark:text-zinc-100"
                        }`}
                      >
                        {m.name}
                      </div>
                      {m.email && (
                        <div className="text-[10.5px] text-slate-400 truncate mt-0.5">
                          {m.email}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {m.badge && (
                      <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-zinc-800 text-[10px] font-semibold text-slate-600 dark:text-zinc-300">
                        {m.badge}
                      </span>
                    )}
                    <span
                      className={`flex h-4.5 w-4.5 items-center justify-center rounded-md border transition-all ${
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground shadow-2xs"
                          : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                      }`}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[2.75]" />}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
