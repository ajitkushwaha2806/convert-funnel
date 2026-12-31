"use client";

import { cn } from "@/lib/utils";
import { GlobalUser } from "./user";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useMemo, useState } from "react";
import { Check, Search, User, Users, X } from "lucide-react";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface EmployeeOption {
  id?: string;
  name: string;
  email: string;
  avatar?: string;
  initials?: string;
}

export interface EmployeeSelectorProps {
  employees: EmployeeOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  multiple?: boolean;
  valueField?: "email" | "id";
  tooltip?: string;
  allLabel?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  align?: "start" | "center" | "end";
  className?: string;
}

function getOptionValue(emp: EmployeeOption, valueField: "email" | "id"): string {
  if (valueField === "id") return String(emp.id || emp.email);
  return emp.email;
}

export function EmployeeSelector({
  employees,
  selectedValues,
  onChange,
  multiple = true,
  valueField = "email",
  tooltip = "Filter by employee",
  allLabel = "All Employees",
  searchPlaceholder = "Search employee...",
  emptyText = "No employees found",
  align = "start",
  className,
}: EmployeeSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const normalizedSelected = useMemo(
    () => new Set(selectedValues.map((v) => v.toLowerCase())),
    [selectedValues]
  );

  const selectedEmployees = useMemo(
    () =>
      employees.filter((emp) =>
        normalizedSelected.has(getOptionValue(emp, valueField).toLowerCase())
      ),
    [employees, normalizedSelected, valueField]
  );

  const filteredEmployees = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q)
    );
  }, [employees, searchQuery]);

  const toggleValue = (rawVal: string) => {
    const lower = rawVal.toLowerCase();
    if (!multiple) {
      onChange(normalizedSelected.has(lower) ? [] : [rawVal]);
      setOpen(false);
      return;
    }
    const exists = normalizedSelected.has(lower);
    const next = exists
      ? selectedValues.filter((v) => v.toLowerCase() !== lower)
      : [...selectedValues, rawVal];
    onChange(next);
  };

  const tooltipLabel =
    selectedEmployees.length === 0
      ? tooltip
      : selectedEmployees.map((m) => m.name).join(", ");

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setSearchQuery("");
      }}
    >
      <HoverTooltip label={tooltipLabel}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={tooltip}
            className={cn(
              "relative h-8 w-8 rounded-sm transition-all cursor-pointer shadow-2xs shrink-0",
              selectedValues.length === 0
                ? "border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                : "bg-primary/10 text-primary border-primary/30 border",
              className
            )}
          >
            {selectedEmployees.length === 1 ? (
              <span className="flex size-5 items-center justify-center rounded-sm overflow-hidden bg-primary/15 text-primary text-[9px] font-bold">
                {selectedEmployees[0].avatar ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={selectedEmployees[0].avatar}
                    alt={selectedEmployees[0].name}
                    className="size-full object-cover"
                  />
                ) : (
                  selectedEmployees[0].initials ||
                  selectedEmployees[0].name.slice(0, 2).toUpperCase()
                )}
              </span>
            ) : (
              <User className="h-4 w-4 text-primary shrink-0" />
            )}
            {selectedValues.length > 1 && (
              <span className="absolute -top-1 -right-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground">
                {selectedValues.length}
              </span>
            )}
          </Button>
        </PopoverTrigger>
      </HoverTooltip>

      <PopoverContent
        align={align}
        className="w-[280px] p-2 shadow-xl rounded-sm border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
      >
        <div className="relative mb-2">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            placeholder={searchPlaceholder}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-7 h-8 text-xs rounded-sm border-slate-200/90 dark:border-zinc-700"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="max-h-[240px] overflow-y-auto space-y-0.5">
          <button
            type="button"
            onClick={() => {
              onChange([]);
              setOpen(false);
            }}
            className={cn(
              "w-full flex items-center justify-between py-1.5 px-2 rounded-sm text-xs cursor-pointer transition-colors",
              selectedValues.length === 0
                ? "bg-primary/10 text-primary font-bold"
                : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 font-semibold"
            )}
          >
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary border border-primary/20">
                <Users className="h-3.5 w-3.5" />
              </span>
              <span>{allLabel}</span>
            </div>
            {selectedValues.length === 0 && (
              <Check className="h-3.5 w-3.5 text-primary stroke-[2.5]" />
            )}
          </button>

          <div className="my-1 h-px bg-slate-100 dark:bg-zinc-800" />

          {filteredEmployees.length === 0 ? (
            <div className="py-4 text-center text-[11px] text-muted-foreground">
              {emptyText}
            </div>
          ) : (
            filteredEmployees.map((emp) => {
              const val = getOptionValue(emp, valueField);
              const isSelected = normalizedSelected.has(val.toLowerCase());
              return (
                <button
                  key={emp.id || emp.email}
                  type="button"
                  onClick={() => toggleValue(val)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-sm text-xs cursor-pointer transition-colors text-left",
                    isSelected
                      ? "bg-primary/10 text-primary font-semibold"
                      : "hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                  )}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border transition-colors",
                        isSelected
                          ? "bg-primary border-primary text-primary-foreground"
                          : "border-slate-300 dark:border-zinc-600 bg-white dark:bg-zinc-900"
                      )}
                    >
                      {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <GlobalUser
                      size="sm"
                      name={emp.name}
                      avatar={emp.avatar}
                      initials={emp.initials}
                      subtitle={emp.email}
                      className="flex-1"
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
