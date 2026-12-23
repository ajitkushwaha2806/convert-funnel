"use client";

import { Smartphone } from "lucide-react";

interface IncomingCallOverlayProps {
  name: string;
  phone: string;
  badgeText?: string;
  onAccept: () => void;
  onDecline: () => void;
}

function SolidHandsetIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M6.62 10.79a15.053 15.053 0 0 0 6.59 6.59l2.2-2.2a1 1 0 0 1 1.01-.24c1.12.37 2.33.57 3.58.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1C10.61 21 3 13.39 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.46.57 3.58a1 1 0 0 1-.25 1.01l-2.2 2.2Z" />
    </svg>
  );
}

export function IncomingCallOverlay({
  name,
  phone,
  badgeText = "Laptop Dial Request",
  onAccept,
  onDecline,
}: IncomingCallOverlayProps) {
  const displayName = name || phone;
  const initials =
    displayName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "LD";

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950 text-white px-6 py-12 select-none">
      {/* Top Badge */}
      <div className="flex flex-col items-center gap-2 pt-2">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-wider uppercase text-emerald-300 backdrop-blur-md">
          <Smartphone className="h-3.5 w-3.5" />
          <span>{badgeText}</span>
        </div>
      </div>

      {/* Center Caller Card */}
      <div className="flex flex-col items-center text-center space-y-5">
        <div className="relative flex items-center justify-center mb-2">
          <span className="absolute h-28 w-28 rounded-full bg-primary/20 animate-ping" />
          <span className="absolute h-28 w-28 rounded-full bg-white/5 border border-white/10" />
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground text-2xl font-bold shadow-2xl border-2 border-white/20">
            {initials}
          </div>
        </div>

        <div className="space-y-1.5 max-w-xs">
          <h2 className="text-2xl font-bold tracking-tight text-white truncate">
            {displayName}
          </h2>
          <p className="text-base font-medium text-zinc-300 tabular-nums">
            {phone}
          </p>
        </div>
      </div>

      {/* Bottom Tap Decline / Accept Controls */}
      <div className="flex items-center justify-around w-full max-w-[280px] mx-auto pb-8">
        {/* Decline */}
        <button
          type="button"
          onClick={onDecline}
          aria-label="Decline call"
          className="flex flex-col items-center gap-2.5 cursor-pointer touch-manipulation select-none group active:scale-90 transition-transform duration-150 focus:outline-none"
        >
          <span className="flex h-[70px] w-[70px] items-center justify-center rounded-full bg-red-600 shadow-lg shadow-red-600/40 ring-4 ring-red-500/15 group-hover:scale-105 group-active:scale-90 group-active:brightness-90 transition-all duration-150">
            <SolidHandsetIcon className="h-7 w-7 text-white rotate-[135deg]" />
          </span>
          <span className="text-sm font-medium text-white/95">Decline</span>
        </button>

        {/* Accept */}
        <button
          type="button"
          onClick={onAccept}
          aria-label="Accept call"
          className="flex flex-col items-center gap-2.5 cursor-pointer touch-manipulation select-none group active:scale-90 transition-transform duration-150 focus:outline-none"
        >
          <span className="relative flex h-[70px] w-[70px] items-center justify-center rounded-full bg-green-500 shadow-lg shadow-green-500/40 ring-4 ring-green-500/20 group-hover:scale-105 group-active:scale-90 group-active:brightness-90 transition-all duration-150">
            <span className="absolute inset-0 rounded-full bg-green-400/30 animate-ping" />
            <SolidHandsetIcon className="relative h-7 w-7 text-white" />
          </span>
          <span className="text-sm font-medium text-white/95">Accept</span>
        </button>
      </div>
    </div>
  );
}
