"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { GlobalBadge, GlobalButton, GlobalLoader } from "@/components/global";
import { MembersService, type MemberSessionItem } from "@/services/members.service";
import { Clock, Globe, Laptop, LogOut, ShieldAlert, Smartphone, Tablet } from "lucide-react";

interface MemberSessionsPanelProps {
  memberId: string;
  memberName: string;
  organisationId: string;
  canRevoke: boolean;
}

function formatDateTime(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function renderDeviceIcon(deviceType: MemberSessionItem["deviceType"]) {
  if (deviceType === "mobile") return <Smartphone className="size-4" />;
  if (deviceType === "tablet") return <Tablet className="size-4" />;
  return <Laptop className="size-4" />;
}

export function MemberSessionsPanel({
  memberId,
  memberName,
  organisationId,
  canRevoke,
}: MemberSessionsPanelProps) {
  const queryClient = useQueryClient();
  const queryKey = ["members", "sessions", organisationId, memberId] as const;

  const { data, isLoading, error } = useQuery({
    queryKey,
    staleTime: 15_000,
    queryFn: () => MembersService.getMemberSessions(memberId, organisationId),
  });

  const sessions = data?.sessions ?? [];

  const revokeOneMutation = useMutation({
    mutationFn: (sessionId: string) =>
      MembersService.revokeMemberSession(memberId, organisationId, sessionId),
    onMutate: async (sessionId) => {
      await queryClient.cancelQueries({ queryKey });
      const prev = queryClient.getQueryData(queryKey);
      queryClient.setQueryData(
        queryKey,
        (old: { sessions: MemberSessionItem[]; count: number } | undefined) => {
          if (!old) return old;
          const next = old.sessions.filter((s) => s.id !== sessionId);
          return { sessions: next, count: next.length };
        }
      );
      return { prev };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.prev) queryClient.setQueryData(queryKey, ctx.prev);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const revokeAllMutation = useMutation({
    mutationFn: () =>
      MembersService.revokeAllMemberSessions(memberId, organisationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey });
    },
  });

  const handleRevokeAll = () => {
    if (
      !window.confirm(
        `Force log out ${memberName} from all ${sessions.length} active device(s)?`
      )
    ) {
      return;
    }
    revokeAllMutation.mutate();
  };

  return (
    <div className="bg-slate-50/70 dark:bg-zinc-900/40 px-3.5 py-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-300">
            Active Devices
          </span>
          <GlobalBadge
            size="xs"
            variant={sessions.length > 0 ? "info" : "neutral"}
            className="border-0"
            text={`${sessions.length}`}
          />
        </div>

        {canRevoke && sessions.length > 1 && (
          <GlobalButton
            variant="destructive"
            size="xs"
            className="rounded-sm"
            leftIcon={<LogOut className="size-3" />}
            loading={revokeAllMutation.isPending}
            disabled={revokeAllMutation.isPending || revokeOneMutation.isPending}
            text="Log out all devices"
            action={handleRevokeAll}
          />
        )}
      </div>

      {isLoading ? (
        <GlobalLoader variant="inline" size="sm" className="py-4" />
      ) : error ? (
        <div className="flex items-center gap-2 rounded-sm bg-rose-50 dark:bg-rose-950/30 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
          <ShieldAlert className="size-4 shrink-0" />
          <span>
            {error instanceof Error
              ? error.message
              : "Failed to load active devices"}
          </span>
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-sm bg-white dark:bg-zinc-950 px-3 py-4 text-center text-xs text-slate-400">
          No active refresh sessions recorded for this member yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
          {sessions.map((s) => {
            const isRevoking =
              revokeOneMutation.isPending && revokeOneMutation.variables === s.id;
            return (
              <div
                key={s.id}
                className="rounded-sm border border-slate-200/60 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${
                        s.isCurrent
                          ? "bg-primary/10 text-primary"
                          : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300"
                      }`}
                    >
                      {renderDeviceIcon(s.deviceType)}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                          {s.deviceName}
                        </span>
                        {s.isCurrent && (
                          <GlobalBadge
                            size="xs"
                            variant="success"
                            className="border-0"
                            text="This device"
                          />
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[10.5px] text-slate-500 dark:text-zinc-400 mt-0.5 flex-wrap">
                        <span>{s.browser}</span>
                        <span>·</span>
                        <span>{s.os}</span>
                        {s.ipAddress && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-mono">
                              <Globe className="size-3" />
                              {s.ipAddress}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {canRevoke && (
                    <GlobalButton
                      variant="outline"
                      size="xs"
                      className="rounded-sm shrink-0 border-0 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 dark:bg-rose-950/40 dark:text-rose-300"
                      leftIcon={<LogOut className="size-3" />}
                      loading={isRevoking}
                      disabled={isRevoking || revokeAllMutation.isPending}
                      text="Log out"
                      action={() => revokeOneMutation.mutate(s.id)}
                    />
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800 text-[10.5px]">
                  <div className="min-w-0">
                    <div className="text-slate-400 flex items-center gap-1">
                      <Clock className="size-2.5" />
                      Last active
                    </div>
                    <div className="font-semibold text-slate-700 dark:text-zinc-300 truncate mt-0.5">
                      {formatDateTime(s.lastActiveAt)}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-400">Signed in</div>
                    <div className="font-semibold text-slate-700 dark:text-zinc-300 truncate mt-0.5">
                      {formatDateTime(s.createdAt)}
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="text-slate-400">Expires</div>
                    <div className="font-semibold text-slate-700 dark:text-zinc-300 truncate mt-0.5">
                      {formatDateTime(s.expiresAt)}
                    </div>
                  </div>
                </div>

                {s.userAgent && (
                  <p
                    title={s.userAgent}
                    className="text-[10px] font-mono text-slate-400 dark:text-zinc-500 bg-slate-50 dark:bg-zinc-900 rounded-sm px-2 py-1 truncate"
                  >
                    {s.userAgent}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
