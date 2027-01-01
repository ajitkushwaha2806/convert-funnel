"use client";

import { useRouter } from "next/navigation";
import { Laptop, LogOut, Smartphone } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { SessionsService, type ActiveSessionItem } from "@/services/sessions.service";
import { GlobalBadge, GlobalButton, GlobalEmptyState, GlobalLoader, SectionHeader } from "@/components/global";

const SESSIONS_QUERY_KEY = ["auth", "active-sessions"] as const;

const COPY = {
  SECTION_TITLE: "Active Devices",
  CURRENT_BADGE: "This device",
  BTN_LOGOUT: "Log out",
  BTN_LOGOUT_OTHERS: "Log out others",
  BTN_LOGOUT_ALL: "Log out all",
  EMPTY_TEXT: "No active sessions found.",
  CONFIRM_LOGOUT_ALL: "Log out from all devices including this one?",
  formatActiveAt: (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return "Recently active";
    return dt.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    });
  },
} as const;

function isMobileDevice(deviceName: string): boolean {
  const lower = deviceName.toLowerCase();
  return (
    lower.includes("android") ||
    lower.includes("iphone") ||
    lower.includes("ipad") ||
    lower.includes("mobile")
  );
}

export function ActiveSessionsSection() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: SESSIONS_QUERY_KEY,
    staleTime: 30_000,
    queryFn: SessionsService.listActiveSessions,
  });

  const sessions = data?.sessions ?? [];
  const otherDevicesCount = sessions.filter((s) => !s.isCurrent).length;

  const revokeMutation = useMutation({
    mutationFn: (sessionId: string) => SessionsService.revokeSession(sessionId),
    onMutate: async (sessionId) => {
      await queryClient.cancelQueries({ queryKey: SESSIONS_QUERY_KEY });
      const prev = queryClient.getQueryData(SESSIONS_QUERY_KEY);
      queryClient.setQueryData(
        SESSIONS_QUERY_KEY,
        (old: { sessions: ActiveSessionItem[]; count: number } | undefined) => {
          if (!old) return old;
          const next = old.sessions.filter((s) => s.id !== sessionId);
          return { sessions: next, count: next.length };
        }
      );
      return { prev };
    },
    onSuccess: (res) => {
      if (res.loggedOutCurrent) {
        router.replace("/sign-in");
      }
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) {
        queryClient.setQueryData(SESSIONS_QUERY_KEY, ctx.prev);
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY });
    },
  });

  const logoutAllMutation = useMutation({
    mutationFn: (includeCurrent: boolean) =>
      SessionsService.logoutAllDevices(includeCurrent),
    onSuccess: (res) => {
      if (res.loggedOutCurrent) {
        router.replace("/sign-in");
        return;
      }
      void queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY });
    },
  });

  const handleLogoutAll = () => {
    if (!window.confirm(COPY.CONFIRM_LOGOUT_ALL)) return;
    logoutAllMutation.mutate(true);
  };

  return (
    <div>
      <SectionHeader
        title={COPY.SECTION_TITLE}
        bordered
        badge={
          <GlobalBadge
            size="xs"
            variant="neutral"
            className="border-0"
            text={`${sessions.length}`}
          />
        }
      />

      {isLoading ? (
        <GlobalLoader variant="inline" size="sm" />
      ) : sessions.length === 0 ? (
        <GlobalEmptyState
          size="sm"
          icon={<Laptop className="size-4" />}
          title={COPY.EMPTY_TEXT}
        />
      ) : (
        <>
          <div className="divide-y divide-slate-100 dark:divide-zinc-800/80">
            {sessions.map((item) => {
              const mobile = isMobileDevice(item.deviceName);
              const isRevoking =
                revokeMutation.isPending && revokeMutation.variables === item.id;
              return (
                <div
                  key={item.id}
                  className="px-4 py-3 flex items-center justify-between gap-3 bg-white dark:bg-zinc-950"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${
                        item.isCurrent
                          ? "bg-primary/10 text-primary"
                          : "bg-slate-100 dark:bg-zinc-800 text-slate-500 dark:text-zinc-400"
                      }`}
                    >
                      {mobile ? (
                        <Smartphone className="size-4" />
                      ) : (
                        <Laptop className="size-4" />
                      )}
                    </span>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {item.deviceName}
                        </span>
                        {item.isCurrent && (
                          <GlobalBadge
                            size="xs"
                            variant="success"
                            className="border-0"
                            text={COPY.CURRENT_BADGE}
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 dark:text-zinc-500 truncate mt-0.5">
                        {COPY.formatActiveAt(item.lastActiveAt)}
                        {item.ipAddress ? ` · ${item.ipAddress}` : ""}
                      </p>
                    </div>
                  </div>

                  <GlobalButton
                    variant="outline"
                    size="xs"
                    className="rounded-sm shrink-0 text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200/80"
                    leftIcon={<LogOut className="size-3" />}
                    loading={isRevoking}
                    disabled={isRevoking || logoutAllMutation.isPending}
                    text={COPY.BTN_LOGOUT}
                    action={() => revokeMutation.mutate(item.id)}
                  />
                </div>
              );
            })}
          </div>

          <div className="px-4 py-3 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 flex flex-wrap items-center justify-end gap-2">
            {otherDevicesCount > 0 && (
              <GlobalButton
                variant="outline"
                size="sm"
                className="rounded-sm"
                leftIcon={<LogOut className="size-3.5" />}
                loading={
                  logoutAllMutation.isPending && !logoutAllMutation.variables
                }
                disabled={logoutAllMutation.isPending}
                text={COPY.BTN_LOGOUT_OTHERS}
                action={() => logoutAllMutation.mutate(false)}
              />
            )}
            <GlobalButton
              variant="destructive"
              size="sm"
              className="rounded-sm"
              leftIcon={<LogOut className="size-3.5" />}
              loading={
                logoutAllMutation.isPending &&
                Boolean(logoutAllMutation.variables)
              }
              disabled={logoutAllMutation.isPending}
              text={COPY.BTN_LOGOUT_ALL}
              action={handleLogoutAll}
            />
          </div>
        </>
      )}
    </div>
  );
}
