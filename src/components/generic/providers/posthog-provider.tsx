"use client";

import posthog from "posthog-js";
import { PostHogProvider as PHProvider, usePostHog } from "posthog-js/react";
import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useOrganisation } from "@/contexts/organisation-context";

const POSTHOG_KEY =
  process.env.NEXT_PUBLIC_POSTHOG_KEY ||
  "phc_r2WJ6pgKioF4f3cKGnrPC5m5MyTNjsuj4DNqbmzoYh4p";
const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com";

if (typeof window !== "undefined" && POSTHOG_KEY) {
  posthog.init(POSTHOG_KEY, {
    api_host: POSTHOG_HOST,
    person_profiles: "identified_only",
    capture_pageview: false,
    capture_pageleave: true,
    autocapture: true,
    disable_session_recording: false,
    enable_recording_console_log: true,
    capture_exceptions: true,
    session_recording: {
      maskAllInputs: false,
      maskInputOptions: {
        password: true,
      },
    },
  });
}

function PostHogPageView() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const ph = usePostHog();

  useEffect(() => {
    if (!pathname || !ph) return;
    let url = window.origin + pathname;
    const qs = searchParams?.toString();
    if (qs) url += `?${qs}`;
    ph.capture("$pageview", { $current_url: url });
  }, [pathname, searchParams, ph]);

  return null;
}

function PostHogIdentityAndErrorTracker() {
  const ph = usePostHog();
  const { activeOrgId, activeOrg } = useOrganisation();
  const fetchPatchedRef = useRef(false);

  // Identify authenticated user + organisation group for replay filtering
  useEffect(() => {
    if (!ph) return;
    let cancelled = false;

    fetch("/api/auth/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.user) return;
        const u = data.user;
        const distinctId = String(u.id || u._id || u.email || "");
        if (!distinctId) return;
        ph.identify(distinctId, {
          email: u.email,
          name: u.name,
          organisationId: activeOrgId || undefined,
          organisationName: activeOrg?.name || undefined,
          role: activeOrg?.role || undefined,
        });
        if (activeOrgId) {
          ph.group("organisation", activeOrgId, {
            name: activeOrg?.name || activeOrgId,
          });
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [ph, activeOrgId, activeOrg?.name, activeOrg?.role]);

  // Capture 5xx / network failures on /api/* and link directly to the replay timestamp
  useEffect(() => {
    if (typeof window === "undefined" || fetchPatchedRef.current || !ph) return;
    fetchPatchedRef.current = true;

    const origFetch = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const urlStr =
        typeof input === "string"
          ? input
          : input instanceof URL
          ? input.toString()
          : input.url;

      try {
        const res = await origFetch(input, init);
        if (res.status >= 500 && urlStr.includes("/api/")) {
          ph.capture("api_error", {
            endpoint: urlStr.split("?")[0],
            method: init?.method || "GET",
            status: res.status,
            pathname: window.location.pathname,
            session_replay_url: ph.get_session_replay_url({ withTimestamp: true }),
          });
        }
        return res;
      } catch (err) {
        if (
          urlStr.includes("/api/") &&
          !(err instanceof Error && err.name === "AbortError")
        ) {
          ph.capture("api_network_error", {
            endpoint: urlStr.split("?")[0],
            method: init?.method || "GET",
            error: err instanceof Error ? err.message : "Network error",
            pathname: window.location.pathname,
            session_replay_url: ph.get_session_replay_url({ withTimestamp: true }),
          });
        }
        throw err;
      }
    };
  }, [ph]);

  return null;
}

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  return (
    <PHProvider client={posthog}>
      <Suspense fallback={null}>
        <PostHogPageView />
      </Suspense>
      <PostHogIdentityAndErrorTracker />
      {children}
    </PHProvider>
  );
}
