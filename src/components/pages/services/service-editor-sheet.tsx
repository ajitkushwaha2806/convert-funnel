"use client";

import { useEffect, useState } from "react";
import { Check, IndianRupee, Layers, Save, Tag } from "lucide-react";
import type { ServiceEditorSheetProps } from "./services.types";
import { GlobalButton, GlobalSheet, SwitchRow } from "@/components/global";
import { SERVICE_COLOR_CLASS_MAP, SERVICE_COLOR_OPTIONS, SERVICES_COPY, type ServiceColorKey } from "./services.constants";

const WORD_ABBREV: Record<string, string> = {
  onboarding: "Onb.",
  registration: "Reg.",
  management: "Mgt.",
  handling: "Mgt.",
  optimization: "Opt.",
  marketing: "Mktg.",
  advertising: "Ads",
  photography: "Photo",
  verification: "Verify",
};

function suggestShortLabel(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 14);
  const first = words[0];
  const secondRaw = words[1];
  const second = WORD_ABBREV[secondRaw.toLowerCase()] || secondRaw;
  const combined = `${first} ${second}`;
  return combined.length <= 18 ? combined : `${first} ${secondRaw.slice(0, 4)}.`;
}

export function ServiceEditorSheet({
  open,
  service,
  organisationId,
  isSaving,
  onClose,
  onCreate,
  onUpdate,
}: ServiceEditorSheetProps) {
  const [label, setLabel] = useState("");
  const [shortLabel, setShortLabel] = useState("");
  const [shortTouched, setShortTouched] = useState(false);
  const [defaultPrice, setDefaultPrice] = useState("0");
  const [colorKey, setColorKey] = useState<ServiceColorKey>("sky");
  const [isActive, setIsActive] = useState(true);

  const isEdit = Boolean(service);

  useEffect(() => {
    if (!open) return;
    if (service) {
      setLabel(service.label);
      setShortLabel(service.shortLabel);
      setShortTouched(true);
      setDefaultPrice(String(service.defaultPrice ?? 0));
      setColorKey(service.colorKey || "sky");
      setIsActive(Boolean(service.isActive));
    } else {
      setLabel("");
      setShortLabel("");
      setShortTouched(false);
      setDefaultPrice("0");
      setColorKey("sky");
      setIsActive(true);
    }
  }, [open, service]);

  const handleLabelChange = (value: string) => {
    setLabel(value);
    if (!shortTouched) {
      setShortLabel(suggestShortLabel(value));
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = label.trim();
    if (!trimmed) return;
    const finalShort = shortLabel.trim() || trimmed.slice(0, 18);
    const price = Math.max(0, Number(defaultPrice) || 0);

    if (service) {
      onUpdate({
        id: service.id,
        label: trimmed,
        shortLabel: finalShort,
        colorKey,
        defaultPrice: price,
        isActive,
      });
      return;
    }

    if (!organisationId) return;
    onCreate({
      organisationId,
      label: trimmed,
      shortLabel: finalShort,
      colorKey,
      defaultPrice: price,
      isActive,
    });
  };

  const previewText = shortLabel.trim() || label.trim() || "Service Badge";
  const canSubmit = Boolean(label.trim()) && (isEdit || Boolean(organisationId));

  return (
    <GlobalSheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
      title={isEdit ? SERVICES_COPY.SHEET_EDIT_TITLE : SERVICES_COPY.SHEET_CREATE_TITLE}
      className="w-full sm:max-w-[380px]"
      footer={
        <div className="grid grid-cols-2 gap-2.5 w-full">
          <GlobalButton
            variant="outline"
            size="default"
            fullWidth
            className="h-10 py-2.5 rounded-sm"
            text={SERVICES_COPY.BTN_CANCEL}
            disabled={isSaving}
            action={onClose}
          />
          <GlobalButton
            variant="default"
            size="default"
            fullWidth
            className="h-10 py-2.5 rounded-sm"
            leftIcon={<Save className="size-3.5" />}
            loading={isSaving}
            loadingText={SERVICES_COPY.BTN_SAVING}
            disabled={!canSubmit}
            text={isEdit ? SERVICES_COPY.BTN_SAVE : SERVICES_COPY.BTN_CREATE}
            action={() => handleSubmit()}
          />
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Live Preview */}
        <div className="rounded-sm bg-slate-50 dark:bg-zinc-900/60 px-3.5 py-3 flex items-center justify-between gap-2">
          <div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400">
              Live Badge Preview
            </div>
            <div className="text-[10.5px] text-slate-400 dark:text-zinc-500 mt-0.5">
              How it appears in tables & cards
            </div>
          </div>
          <span
            className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${SERVICE_COLOR_CLASS_MAP[colorKey]}`}
          >
            {previewText}
          </span>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
            <Layers className="size-3 text-slate-400" />
            {SERVICES_COPY.LABEL_NAME}
          </label>
          <input
            type="text"
            value={label}
            onChange={(e) => handleLabelChange(e.target.value)}
            placeholder={SERVICES_COPY.PLACEHOLDER_NAME}
            className="w-full h-9.5 px-3 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <Tag className="size-3 text-slate-400" />
              {SERVICES_COPY.LABEL_SHORT}
            </label>
            <input
              type="text"
              maxLength={20}
              value={shortLabel}
              onChange={(e) => {
                setShortTouched(true);
                setShortLabel(e.target.value);
              }}
              placeholder={SERVICES_COPY.PLACEHOLDER_SHORT}
              className="w-full h-9.5 px-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:border-primary"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300 flex items-center gap-1">
              <IndianRupee className="size-3 text-slate-400" />
              {SERVICES_COPY.LABEL_PRICE}
            </label>
            <div className="relative">
              <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min={0}
                value={defaultPrice}
                onChange={(e) => setDefaultPrice(e.target.value)}
                className="w-full h-9.5 pl-6 pr-2.5 rounded-sm border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs font-semibold tabular-nums text-slate-900 dark:text-zinc-100 focus:outline-none focus:border-primary [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
              />
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <label className="text-[11px] font-semibold text-slate-600 dark:text-zinc-300">
            {SERVICES_COPY.LABEL_COLOR}
          </label>
          <div className="grid grid-cols-4 gap-1.5">
            {SERVICE_COLOR_OPTIONS.map((opt) => {
              const selected = colorKey === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setColorKey(opt.key)}
                  className={`h-8 px-2 rounded-sm flex items-center justify-center gap-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
                    selected
                      ? `${opt.badgeClass} ring-2 ring-primary/40`
                      : "bg-slate-50 hover:bg-slate-100 text-slate-600 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  <span className={`size-2.5 rounded-full shrink-0 ${opt.swatchClass}`}>
                    {selected && <Check className="size-2.5 text-white stroke-[3]" />}
                  </span>
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-sm border border-slate-100 dark:border-zinc-800 overflow-hidden">
          <SwitchRow
            icon={<Layers className="size-4 text-primary" />}
            title={SERVICES_COPY.LABEL_ACTIVE}
            subtitle={SERVICES_COPY.LABEL_ACTIVE_DESC}
            checked={isActive}
            onToggle={setIsActive}
          />
        </div>
      </form>
    </GlobalSheet>
  );
}
