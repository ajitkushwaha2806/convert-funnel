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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOrganisation } from "@/contexts/organisation-context";
import { SOURCE_LABELS } from "../constants/lead-table.constants";
import { AssignableMember, MemberAvatar } from "./lead-table-cell-renderers";
import { CreateLeadInput, LeadSource, ServiceType } from "@/components/pages/leads/leads.types";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from "lucide-react";

interface ImportLeadsSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignableMembers?: AssignableMember[];
  isAdmin?: boolean;
  onSuccess?: () => void;
}

type LeadFieldKey =
  | "restaurantName"
  | "name"
  | "phone"
  | "city"
  | "email"
  | "source"
  | "adSource"
  | "services"
  | "notes";

const FIELD_LABELS: { key: LeadFieldKey; label: string; required?: boolean }[] = [
  { key: "phone", label: "Phone Number", required: true },
  { key: "restaurantName", label: "Restaurant / Business" },
  { key: "name", label: "Owner / Contact Name" },
  { key: "city", label: "City" },
  { key: "email", label: "Email" },
  { key: "source", label: "Source" },
  { key: "adSource", label: "Ad / Campaign" },
  { key: "services", label: "Services" },
  { key: "notes", label: "Remark / Notes" },
];

function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const clean = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell.trim());
        cell = "";
      } else if (ch === "\r" && next === "\n") {
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        cell = "";
        i++;
      } else if (ch === "\n" || ch === "\r") {
        row.push(cell.trim());
        if (row.some((c) => c !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    if (row.some((c) => c !== "")) rows.push(row);
  }

  if (rows.length === 0) return { headers: [], rows: [] };
  const [headers, ...dataRows] = rows;
  return { headers, rows: dataRows };
}

function autoDetectMapping(headers: string[]): Record<LeadFieldKey, string> {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const findMatch = (candidates: string[]) => {
    for (const h of headers) {
      const nh = norm(h);
      if (candidates.some((c) => nh === c || nh.includes(c))) return h;
    }
    return "__none__";
  };

  return {
    phone: findMatch(["phone", "mobile", "whatsapp", "contactnumber", "number", "tel"]),
    restaurantName: findMatch(["restaurant", "business", "company", "brand", "outlet", "shop"]),
    name: findMatch(["owner", "fullname", "contactname", "client", "name"]),
    city: findMatch(["city", "location", "area", "town"]),
    email: findMatch(["email", "mail"]),
    source: findMatch(["source", "channel", "platform"]),
    adSource: findMatch(["adsource", "campaign", "adname", "ad"]),
    services: findMatch(["service"]),
    notes: findMatch(["remark", "note", "comment", "description"]),
  };
}

function parseSourceValue(raw: string | undefined, fallback: LeadSource): LeadSource {
  if (!raw) return fallback;
  const v = raw.trim().toLowerCase();
  if (v.includes("insta") || v.includes("fb") || v.includes("facebook") || v.includes("meta")) {
    return "instagram";
  }
  if (v.includes("web") || v.includes("site") || v.includes("form")) {
    return "website";
  }
  if (v.includes("whats") || v === "wa") {
    return "whatsapp";
  }
  if (v === "other") return "other";
  return fallback;
}

function parseServicesValue(raw: string | undefined): ServiceType[] {
  if (!raw) return [];
  const lower = raw.toLowerCase();
  const matched: ServiceType[] = [];
  if (lower.includes("fssai")) matched.push("fssai_license");
  if (lower.includes("swiggy") && lower.includes("onboard")) matched.push("swiggy_onboarding");
  if (lower.includes("zomato") && lower.includes("onboard")) matched.push("zomato_onboarding");
  if (lower.includes("swiggy") && lower.includes("menu")) matched.push("swiggy_menu_setup");
  if (lower.includes("zomato") && lower.includes("menu")) matched.push("zomato_menu_setup");
  if (lower.includes("growth") || lower.includes("account") || lower.includes("handling")) {
    matched.push("account_handling_growth");
  }
  return Array.from(new Set(matched));
}

export function ImportLeadsSheet({
  open,
  onOpenChange,
  assignableMembers = [],
  isAdmin = false,
  onSuccess,
}: ImportLeadsSheetProps) {
  const { activeOrgId } = useOrganisation();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [fileName, setFileName] = useState<string>("");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<Record<LeadFieldKey, string>>({
    phone: "__none__",
    restaurantName: "__none__",
    name: "__none__",
    city: "__none__",
    email: "__none__",
    source: "__none__",
    adSource: "__none__",
    services: "__none__",
    notes: "__none__",
  });
  const [defaultSource, setDefaultSource] = useState<string>("whatsapp");
  const [orgSources, setOrgSources] = useState<
    Array<{ id: string; name: string; code: string; isActive: boolean }>
  >([]);

  useEffect(() => {
    if (!open || !activeOrgId) return;
    fetch(`/api/lead-distribution/sources?organisationId=${encodeURIComponent(activeOrgId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const active = Array.isArray(data?.sources)
          ? data.sources.filter((s: { isActive?: boolean }) => s.isActive !== false)
          : [];
        setOrgSources(active);
        if (active.length > 0) {
          setDefaultSource((prev) =>
            active.some((s: { code: string }) => s.code === prev) ? prev : active[0].code
          );
        }
      })
      .catch(() => {});
  }, [open, activeOrgId]);
  const [assignMemberId, setAssignMemberId] = useState<string>("__unassigned__");
  const [skipDuplicates, setSkipDuplicates] = useState<boolean>(true);
  const [isImporting, setIsImporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resultMsg, setResultMsg] = useState<string | null>(null);
  const [skippedLeads, setSkippedLeads] = useState<
    Array<{
      restaurantName: string;
      name: string;
      phone: string;
      city: string;
      email: string;
      reason: string;
    }>
  >([]);

  const resetState = () => {
    setFileName("");
    setHeaders([]);
    setRows([]);
    setError(null);
    setResultMsg(null);
    setSkippedLeads([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFile = async (file: File) => {
    setError(null);
    setResultMsg(null);
    if (!file.name.toLowerCase().endsWith(".csv") && file.type !== "text/csv") {
      setError("Please upload a .csv file.");
      return;
    }
    const text = await file.text();
    const parsed = parseCsvText(text);
    if (parsed.headers.length === 0 || parsed.rows.length === 0) {
      setError("The CSV file appears empty or has no data rows.");
      return;
    }
    setFileName(file.name);
    setHeaders(parsed.headers);
    setRows(parsed.rows);
    setMapping(autoDetectMapping(parsed.headers));
  };

  const handleDownloadSample = () => {
    const sampleCsv = [
      "restaurantName,name,phone,city,email,source,adSource,services,notes",
      '"Spice Garden","Rahul Sharma","+919876543210","Delhi","rahul@spice.in","whatsapp","Meta Cafe Ad","swiggy_onboarding, fssai","Interested in Swiggy setup"',
      '"Biryani House","Imran Khan","+919811223344","Mumbai","","instagram","Zomato Growth Ad","zomato_menu_setup","Call tomorrow at 4 PM"',
    ].join("\n");
    const blob = new Blob([sampleCsv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "leadio-sample-leads.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const { validLeads, skippedCount } = useMemo(() => {
    const getColIndex = (key: LeadFieldKey) => {
      const h = mapping[key];
      return h && h !== "__none__" ? headers.indexOf(h) : -1;
    };

    const idxPhone = getColIndex("phone");
    const idxRest = getColIndex("restaurantName");
    const idxName = getColIndex("name");
    const idxCity = getColIndex("city");
    const idxEmail = getColIndex("email");
    const idxSource = getColIndex("source");
    const idxAd = getColIndex("adSource");
    const idxServices = getColIndex("services");
    const idxNotes = getColIndex("notes");

    const valid: CreateLeadInput[] = [];
    let skipped = 0;

    for (const r of rows) {
      const rawPhone = idxPhone >= 0 ? (r[idxPhone] || "").trim() : "";
      if (!rawPhone) {
        skipped++;
        continue;
      }
      const rawRest = idxRest >= 0 ? (r[idxRest] || "").trim() : "";
      const rawName = idxName >= 0 ? (r[idxName] || "").trim() : "";
      const rawCity = idxCity >= 0 ? (r[idxCity] || "").trim() : "";
      const rawEmail = idxEmail >= 0 ? (r[idxEmail] || "").trim() : "";
      const rawSource = idxSource >= 0 ? r[idxSource] : undefined;
      const rawAd = idxAd >= 0 ? (r[idxAd] || "").trim() : "";
      const rawServices = idxServices >= 0 ? r[idxServices] : undefined;
      const rawNotes = idxNotes >= 0 ? (r[idxNotes] || "").trim() : "";

      const selectedOrgSource = orgSources.find((s) => s.code === defaultSource);
      const resolvedDefaultCode = selectedOrgSource?.code || defaultSource || "whatsapp";
      const resolvedRowSource = rawSource
        ? parseSourceValue(rawSource, resolvedDefaultCode)
        : resolvedDefaultCode;

      valid.push({
        organisationId: activeOrgId || undefined,
        phone: rawPhone,
        restaurantName: rawRest || rawName || rawPhone,
        name: rawName || rawRest || rawPhone,
        city: rawCity || "Unspecified",
        email: rawEmail,
        source: resolvedRowSource,
        sourceId: rawSource ? undefined : selectedOrgSource?.id,
        sourceCode: resolvedRowSource,
        adSource: rawAd,
        services: parseServicesValue(rawServices),
        notes: rawNotes,
      });
    }

    return { validLeads: valid, skippedCount: skipped };
  }, [rows, headers, mapping, defaultSource, orgSources, activeOrgId]);

  const handleImport = async () => {
    if (validLeads.length === 0 || isImporting) return;
    setIsImporting(true);
    setError(null);
    setResultMsg(null);

    try {
      const selectedMember =
        assignMemberId !== "__unassigned__"
          ? assignableMembers.find((m) => m.id === assignMemberId)
          : undefined;

      const assignedTo = selectedMember
        ? {
            id: selectedMember.id,
            name: selectedMember.name,
            email: selectedMember.email,
            initials: selectedMember.initials,
          }
        : undefined;

      let totalCreated = 0;
      let totalSkipped = skippedCount;
      const collectedSkipped: Array<{
        restaurantName: string;
        name: string;
        phone: string;
        city: string;
        email: string;
        reason: string;
      }> = [];

      const CHUNK_SIZE = 100;
      for (let i = 0; i < validLeads.length; i += CHUNK_SIZE) {
        const chunk = validLeads.slice(i, i + CHUNK_SIZE);
        const res = await fetch("/api/leads/batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            organisationId: activeOrgId || undefined,
            skipDuplicates,
            leads: chunk,
            ...(assignedTo ? { assignedTo } : {}),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || "Failed to import leads");
        }
        totalCreated += data.count || 0;
        if (Array.isArray(data.skipped)) {
          totalSkipped += data.skipped.length;
          for (const s of data.skipped) {
            const item = s?.item || {};
            collectedSkipped.push({
              restaurantName: String(item.restaurantName || ""),
              name: String(item.name || ""),
              phone: String(item.phone || ""),
              city: String(item.city || ""),
              email: String(item.email || ""),
              reason: String(s?.reason || "Skipped"),
            });
          }
        }
      }

      setSkippedLeads(collectedSkipped);
      setResultMsg(
        `Imported ${totalCreated} lead${totalCreated === 1 ? "" : "s"}${
          totalSkipped > 0 ? ` (${totalSkipped} skipped)` : ""
        }.`
      );
      onSuccess?.();
      if (collectedSkipped.length === 0) {
        setTimeout(() => {
          resetState();
          onOpenChange(false);
        }, 900);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to import CSV");
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadDuplicates = () => {
    if (skippedLeads.length === 0) return;
    const esc = (v: string) => `"${String(v || "").replace(/"/g, '""')}"`;
    const lines = [
      "Restaurant Name,Owner Name,Phone,City,Email,Reason",
      ...skippedLeads.map((l) =>
        [
          esc(l.restaurantName),
          esc(l.name),
          esc(l.phone),
          esc(l.city),
          esc(l.email),
          esc(l.reason),
        ].join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `duplicate-leads-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next && !isImporting) resetState();
        onOpenChange(next);
      }}
    >
      <SheetContent
        side="right"
        hideCloseButton
        className="w-full sm:max-w-[540px] p-0 flex flex-col bg-white dark:bg-zinc-900 border-l border-slate-200 dark:border-zinc-800"
      >
        <SheetHeader className="px-4 sm:px-5 py-3.5 border-b border-slate-100 dark:border-zinc-800 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
              <FileSpreadsheet className="h-4 w-4" />
            </div>
            <div className="min-w-0 text-left">
              <SheetTitle className="text-sm font-bold text-slate-900 dark:text-zinc-100 leading-tight">
                Import Leads (CSV)
              </SheetTitle>
              <SheetDescription className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                Bulk upload leads &amp; map columns
              </SheetDescription>
            </div>
          </div>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* Upload / Sample Box */}
          <div className="rounded-md border border-dashed border-slate-300 dark:border-zinc-700 bg-slate-50/60 dark:bg-zinc-950/40 p-5 text-center space-y-3">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
              }}
            />

            {fileName ? (
              <div className="flex items-center justify-between gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md px-3 py-2.5 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileSpreadsheet className="h-4 w-4 text-primary shrink-0" />
                  <span className="font-semibold truncate text-slate-800 dark:text-zinc-200">
                    {fileName}
                  </span>
                  <span className="text-slate-400 shrink-0">({rows.length} rows)</span>
                </div>
                <button
                  type="button"
                  onClick={resetState}
                  className="text-slate-400 hover:text-rose-500 p-1 rounded-sm cursor-pointer"
                  title="Remove file"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <>
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-md bg-primary/10 text-primary border border-primary/20">
                  <Upload className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                    Upload a CSV file
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Supports .csv spreadsheets up to 5,000 rows
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    className="h-10 px-5 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground shadow-2xs cursor-pointer"
                  >
                    Select CSV File
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleDownloadSample}
                    className="h-10 px-4 text-xs font-semibold rounded-md gap-2 cursor-pointer bg-white dark:bg-zinc-900"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Sample CSV</span>
                  </Button>
                </div>
              </>
            )}
          </div>

          {!fileName && (
            <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 space-y-3">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Supported Columns
              </div>
              <div className="flex flex-wrap gap-1.5">
                {FIELD_LABELS.map((f) => (
                  <span
                    key={f.key}
                    className={`inline-flex items-center px-2 py-1 rounded-sm text-[11px] font-medium border ${
                      f.required
                        ? "bg-primary/10 text-primary border-primary/20 font-semibold"
                        : "bg-slate-50 dark:bg-zinc-950 text-slate-600 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-800"
                    }`}
                  >
                    {f.label}
                    {f.required ? " *" : ""}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center gap-2 rounded-md border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {resultMsg && (
            <div className="rounded-md border border-emerald-200 dark:border-emerald-900 bg-emerald-50 dark:bg-emerald-950/30 px-3 py-2.5 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{resultMsg}</span>
              </div>
              {skippedLeads.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleDownloadDuplicates}
                  className="h-8 px-3 gap-1.5 text-xs font-semibold rounded-md bg-white dark:bg-zinc-900 border-emerald-300/80 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100/60 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Duplicate / Skipped Leads ({skippedLeads.length})</span>
                </Button>
              )}
            </div>
          )}

          {/* Column Mapping & Defaults */}
          {headers.length > 0 && (
            <>
              {/* Import Settings Card */}
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 sm:p-4 space-y-3">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Import Settings
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                      Default Source
                    </label>
                    <Select
                      value={defaultSource}
                      onValueChange={setDefaultSource}
                    >
                      <SelectTrigger className="h-9 text-xs rounded-md bg-slate-50/70 dark:bg-zinc-950/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {orgSources.length > 0
                          ? orgSources.map((s) => (
                              <SelectItem key={s.id} value={s.code} className="text-xs">
                                {s.name}
                              </SelectItem>
                            ))
                          : (Object.keys(SOURCE_LABELS) as LeadSource[]).map((key) => (
                              <SelectItem key={key} value={key} className="text-xs">
                                {SOURCE_LABELS[key]}
                              </SelectItem>
                            ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {isAdmin && assignableMembers.length > 0 && (
                    <div className="space-y-1.5">
                      <label className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                        Assign Leads To
                      </label>
                      <Select value={assignMemberId} onValueChange={setAssignMemberId}>
                        <SelectTrigger className="h-9 text-xs rounded-md bg-slate-50/70 dark:bg-zinc-950/50">
                          <SelectValue placeholder="Unassigned" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__unassigned__" className="text-xs">
                            Unassigned
                          </SelectItem>
                          {assignableMembers.map((m) => (
                            <SelectItem key={m.id} value={m.id} className="text-xs">
                              <div className="flex items-center gap-2">
                                <MemberAvatar
                                  name={m.name}
                                  initials={m.initials}
                                  avatar={m.avatar}
                                  size="xs"
                                />
                                <span>{m.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {/* Skip Duplicates Toggle */}
                <label className="flex items-center justify-between gap-3 pt-2.5 border-t border-slate-100 dark:border-zinc-800 cursor-pointer select-none">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-800 dark:text-zinc-200">
                      Skip already seeded / duplicate leads
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                      Skips leads whose phone number already exists in this organisation
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-primary accent-primary shrink-0 cursor-pointer"
                  />
                </label>
              </div>

              {/* Column Mapping */}
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                <div className="flex items-center justify-between px-3.5 sm:px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Map CSV Columns
                  </span>
                  <span className="text-[11px] font-medium text-slate-400">
                    {FIELD_LABELS.filter((f) => mapping[f.key] && mapping[f.key] !== "__none__").length}/{FIELD_LABELS.length} mapped
                  </span>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
                  {FIELD_LABELS.map((f) => {
                    const isMapped = Boolean(mapping[f.key] && mapping[f.key] !== "__none__");
                    return (
                      <div
                        key={f.key}
                        className="grid grid-cols-[minmax(120px,42%)_1fr] items-center gap-2.5 px-3.5 sm:px-4 py-2"
                      >
                        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-zinc-300 truncate">
                          <span
                            className={`size-1.5 rounded-full shrink-0 ${
                              isMapped
                                ? "bg-emerald-500"
                                : f.required
                                ? "bg-rose-500"
                                : "bg-slate-300 dark:bg-zinc-700"
                            }`}
                          />
                          <span className="truncate">{f.label}</span>
                          {f.required && <span className="text-rose-500 shrink-0">*</span>}
                        </label>
                        <Select
                          value={mapping[f.key]}
                          onValueChange={(val) =>
                            setMapping((prev) => ({ ...prev, [f.key]: val }))
                          }
                        >
                          <SelectTrigger
                            className={`h-8 text-xs rounded-md ${
                              isMapped
                                ? "bg-primary/[0.04] border-primary/30 text-slate-900 dark:text-zinc-100 font-medium"
                                : "bg-slate-50/70 dark:bg-zinc-950/50 text-slate-500"
                            }`}
                          >
                            <SelectValue placeholder="Skip" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="__none__" className="text-xs text-slate-400">
                              — Skip —
                            </SelectItem>
                            {headers.map((h) => (
                              <SelectItem key={h} value={h} className="text-xs">
                                {h}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Preview */}
              <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 sm:px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/40">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Preview
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-sm bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800 font-semibold">
                      {validLeads.length} ready
                    </span>
                    {skippedCount > 0 && (
                      <span className="px-2 py-0.5 rounded-sm bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 font-medium">
                        {skippedCount} skipped
                      </span>
                    )}
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-slate-50/80 dark:bg-zinc-900 border-b border-slate-100 dark:border-zinc-800 text-slate-500">
                      <tr>
                        <th className="py-2 px-3 font-semibold">Restaurant</th>
                        <th className="py-2 px-3 font-semibold">Phone</th>
                        <th className="py-2 px-3 font-semibold">City</th>
                        <th className="py-2 px-3 font-semibold">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
                      {validLeads.slice(0, 5).map((l, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium text-slate-800 dark:text-zinc-200 truncate max-w-[140px]">
                            {l.restaurantName}
                          </td>
                          <td className="py-2 px-3 tabular-nums text-slate-600 dark:text-zinc-300 whitespace-nowrap">
                            {l.phone}
                          </td>
                          <td className="py-2 px-3 text-slate-500 truncate max-w-[90px]">
                            {l.city}
                          </td>
                          <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                            {SOURCE_LABELS[l.source || "whatsapp"]}
                          </td>
                        </tr>
                      ))}
                      {validLeads.length === 0 && (
                        <tr>
                          <td
                            colSpan={4}
                            className="py-5 text-center text-slate-400"
                          >
                            Map the Phone Number column to preview leads.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-4 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-end gap-2.5 bg-white dark:bg-zinc-900">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isImporting}
            className="h-11 sm:h-10 flex-1 sm:flex-initial px-5 text-xs font-semibold rounded-md cursor-pointer"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={handleImport}
            disabled={validLeads.length === 0 || isImporting}
            className="h-11 sm:h-10 flex-1 sm:flex-initial px-5 gap-2 text-xs font-semibold rounded-md bg-primary hover:bg-primary/90 text-primary-foreground shadow-2xs cursor-pointer"
          >
            {isImporting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Importing...</span>
              </>
            ) : (
              <>
                <Upload className="h-3.5 w-3.5" />
                <span>
                  Import {validLeads.length > 0 ? `${validLeads.length} Leads` : "Leads"}
                </span>
              </>
            )}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
