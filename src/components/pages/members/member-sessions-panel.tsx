"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MembersService, type MemberSessionItem } from "@/services/members.service";
import { GlobalBadge, GlobalButton, GlobalEmptyState, GlobalLoader } from "@/components/global";
import { Clock, Globe, Laptop, LogOut, RefreshCw, ShieldAlert, Smartphone, Tablet } from "lucide-react";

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
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatExpiry(iso?: string): string {
  if (!iso) return "—";
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "—";
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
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

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey,
    staleTime: 0,
    refetchOnMount: "always",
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
    <div className="bg-slate-50/70 dark:bg-zinc-900/40 px-3 sm:px-4 py-3 space-y-2.5">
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
          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh active devices"
            className="inline-flex size-6 items-center justify-center rounded-sm text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`size-3 ${isFetching ? "animate-spin" : ""}`} />
          </button>
        </div>

        {canRevoke && sessions.length > 1 && (
          <GlobalButton
            variant="destructive"
            size="xs"
            className="rounded-sm"
            leftIcon={<LogOut className="size-3" />}
            loading={revokeAllMutation.isPending}
            disabled={revokeAllMutation.isPending || revokeOneMutation.isPending}
            text="Log out all"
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
        <GlobalEmptyState
          size="sm"
          icon={<Laptop className="size-4" />}
          title="No active sessions yet"
          description="This member has no recorded active devices."
          className="rounded-sm bg-white dark:bg-zinc-950"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
          {sessions.map((s) => {
            const isRevoking =
              revokeOneMutation.isPending && revokeOneMutation.variables === s.id;
            return (
              <div
                key={s.id}
                className="rounded-sm bg-white dark:bg-zinc-950 px-3 py-2.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-sm mt-0.5 ${
                      s.isCurrent
                        ? "bg-primary/10 text-primary"
                        : "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300"
                    }`}
                  >
                    {renderDeviceIcon(s.deviceType)}
                  </span>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        title={s.userAgent || undefined}
                        className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate"
                      >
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

                    <div className="flex items-center flex-wrap gap-x-1.5 gap-y-0.5 text-[11px] text-slate-500 dark:text-zinc-400">
                      <span>{s.browser}</span>
                      <span>·</span>
                      <span>{s.os}</span>
                      {s.ipAddress && (
                        <>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 font-mono text-[10.5px]">
                            <Globe className="size-2.5 shrink-0" />
                            {s.ipAddress}
                          </span>
                        </>
                      )}
                    </div>

                    <div className="flex items-center flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] text-slate-400 dark:text-zinc-500">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="size-2.5 shrink-0" />
                        Active {formatDateTime(s.lastActiveAt)}
                      </span>
                      <span>Signed in {formatDateTime(s.createdAt)}</span>
                      <span>Expires {formatExpiry(s.expiresAt)}</span>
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
            );
          })}
        </div>
      )}
    </div>
  );
}
