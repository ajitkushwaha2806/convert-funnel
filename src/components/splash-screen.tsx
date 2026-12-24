"use client";

import { useEffect, useState } from "react";

export function SplashScreen() {
  const [fadingOut, setFadingOut] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const fadeTimer = setTimeout(() => {
      setFadingOut(true);
    }, 850);

    const unmountTimer = setTimeout(() => {
      setVisible(false);
    }, 1350);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(unmountTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#cb604e] select-none transition-opacity duration-500 ease-out ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Centered Leadio Logo */}
      <div
        className={`relative flex flex-col items-center transition-all duration-500 ease-out ${
          fadingOut ? "scale-105 opacity-0" : "scale-100 opacity-100"
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.png"
          alt="Leadio"
          className="w-60 sm:w-72 h-auto object-contain"
        />
      </div>

      {/* Minimal loading indicator */}
      <div className="absolute bottom-12 flex flex-col items-center gap-2.5">
        <div className="w-24 h-1 rounded-full bg-white/25 overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-white/90 animate-[pulse_1s_ease-in-out_infinite]" />
        </div>
      </div>
    </div>
  );
}
