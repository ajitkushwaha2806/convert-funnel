"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import {
  Clock,
  GitBranch,
  Globe,
  Layers,
  Megaphone,
  MessageCircle,
  Pencil,
  Plus,
  Trash2,
  Users,
  Warehouse,
} from "lucide-react";

export interface GraphSourceItem {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  godownId?: string;
  waitingCount: number;
  cooldownCount: number;
  assignedCount: number;
}

export interface GraphGodownItem {
  id: string;
  name: string;
  priority: number;
  notConnectedCooldownMinutes?: number;
  maxNotConnectedAttempts?: number;
  followUpRetentionMinutes?: number;
  isActive: boolean;
  sourceIds: string[];
  waitingCount: number;
  cooldownCount: number;
  assignedCount: number;
}

export interface GraphTeamItem {
  id: string;
  name: string;
  memberIds: string[];
  maxActiveLeads: number;
  isActive: boolean;
}

export interface GraphRuleItem {
  id: string;
  godownId: string;
  teamId: string;
  mode: "primary" | "priority" | "weighted";
  priority: number;
  weight: number;
  isActive: boolean;
}

interface EdgePath {
  id: string;
  d: string;
  midX: number;
  midY: number;
  color: string;
  dashed?: boolean;
  label?: string;
  subLabel?: string;
  rule?: GraphRuleItem;
  sourceId?: string;
  godownId?: string;
  teamId?: string;
}

interface RoutingGraphProps {
  sources: GraphSourceItem[];
  godowns: GraphGodownItem[];
  teams: GraphTeamItem[];
  rules: GraphRuleItem[];
  onlineCountByTeam: Record<string, number>;
  workloadByTeam: Record<string, number>;
  onAddSource: () => void;
  onEditSource: (s: GraphSourceItem) => void;
  onDeleteSource: (s: GraphSourceItem) => void;
  onAddGodown: () => void;
  onEditGodown: (g: GraphGodownItem) => void;
  onDeleteGodown: (g: GraphGodownItem) => void;
  onAddTeam: () => void;
  onEditTeam: (t: GraphTeamItem) => void;
  onDeleteTeam: (t: GraphTeamItem) => void;
  onAddRuleForGodown: (godownId?: string) => void;
  onEditRule: (r: GraphRuleItem) => void;
  onDeleteRule: (r: GraphRuleItem) => void;
}

export function RoutingGraph({
  sources,
  godowns,
  teams,
  rules,
  onlineCountByTeam,
  workloadByTeam,
  onAddSource,
  onEditSource,
  onDeleteSource,
  onAddGodown,
  onEditGodown,
  onDeleteGodown,
  onAddTeam,
  onEditTeam,
  onDeleteTeam,
  onAddRuleForGodown,
  onEditRule,
  onDeleteRule,
}: RoutingGraphProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [edges, setEdges] = useState<EdgePath[]>([]);
  const [svgSize, setSvgSize] = useState({ width: 0, height: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);

  const setNodeRef = useCallback(
    (key: string) => (el: HTMLDivElement | null) => {
      nodeRefs.current[key] = el;
    },
    []
  );

  const recomputeEdges = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    const cRect = container.getBoundingClientRect();
    setSvgSize({ width: container.scrollWidth, height: container.scrollHeight });

    const nextEdges: EdgePath[] = [];

    const getAnchorRight = (key: string) => {
      const el = nodeRefs.current[key];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.right - cRect.left + container.scrollLeft,
        y: r.top - cRect.top + container.scrollTop + r.height / 2,
      };
    };

    const getAnchorLeft = (key: string) => {
      const el = nodeRefs.current[key];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - cRect.left + container.scrollLeft,
        y: r.top - cRect.top + container.scrollTop + r.height / 2,
      };
    };

    // 1. Source -> Godown edges
    for (const s of sources) {
      if (!s.godownId) continue;
      const p1 = getAnchorRight(`src:${s.id}`);
      const p2 = getAnchorLeft(`gd:${s.godownId}`);
      if (!p1 || !p2) continue;
      const dx = Math.max(36, (p2.x - p1.x) * 0.5);
      const d = `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;
      nextEdges.push({
        id: `s2g-${s.id}-${s.godownId}`,
        d,
        midX: (p1.x + p2.x) / 2,
        midY: (p1.y + p2.y) / 2,
        color: s.isActive ? "#6366f1" : "#94a3b8",
        dashed: !s.isActive,
        sourceId: s.id,
        godownId: s.godownId,
      });
    }

    // 2. Godown -> Team edges
    for (const r of rules) {
      const p1 = getAnchorRight(`gd:${r.godownId}`);
      const p2 = getAnchorLeft(`tm:${r.teamId}`);
      if (!p1 || !p2) continue;

      const team = teams.find((t) => t.id === r.teamId);
      const onlineCount = onlineCountByTeam[r.teamId] || 0;
      const isTeamLive = Boolean(team?.isActive && onlineCount > 0 && r.isActive);

      const higherBlocking = rules.some((other) => {
        if (
          other.godownId !== r.godownId ||
          other.teamId === r.teamId ||
          !other.isActive ||
          (other.priority || 1) >= (r.priority || 1)
        ) {
          return false;
        }
        const ot = teams.find((t) => t.id === other.teamId);
        return Boolean(ot?.isActive && (onlineCountByTeam[other.teamId] || 0) > 0);
      });

      const color = !r.isActive || !team?.isActive
        ? "#94a3b8"
        : higherBlocking
        ? "#f59e0b"
        : isTeamLive
        ? "#10b981"
        : "#64748b";

      const dx = Math.max(48, (p2.x - p1.x) * 0.5);
      const d = `M ${p1.x} ${p1.y} C ${p1.x + dx} ${p1.y}, ${p2.x - dx} ${p2.y}, ${p2.x} ${p2.y}`;

      const label =
        r.mode === "primary"
          ? "Primary"
          : r.mode === "weighted"
          ? `${r.weight}%`
          : `P${r.priority} Fallback`;

      nextEdges.push({
        id: `g2t-${r.id}`,
        d,
        midX: (p1.x + p2.x) / 2,
        midY: (p1.y + p2.y) / 2,
        color,
        dashed: !r.isActive || !team?.isActive || higherBlocking,
        label,
        rule: r,
        godownId: r.godownId,
        teamId: r.teamId,
      });
    }

    setEdges(nextEdges);
  }, [sources, rules, teams, onlineCountByTeam]);

  useLayoutEffect(() => {
    recomputeEdges();
  }, [recomputeEdges]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const ro = new ResizeObserver(() => recomputeEdges());
    ro.observe(container);
    window.addEventListener("resize", recomputeEdges);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", recomputeEdges);
    };
  }, [recomputeEdges]);

  const isEdgeHighlighted = (edge: EdgePath) => {
    if (!hoveredNode) return true;
    return (
      hoveredNode === `src:${edge.sourceId}` ||
      hoveredNode === `gd:${edge.godownId}` ||
      hoveredNode === `tm:${edge.teamId}`
    );
  };

  return (
    <div className="rounded-md border border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-900 overflow-hidden shadow-2xs">
      {/* Graph Header */}
      <div className="px-4 py-2.5 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-950/40 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-sm bg-primary/10 text-primary">
            <GitBranch className="h-3.5 w-3.5" />
          </span>
          <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
            Visual Lead Routing Flow
          </span>
          <span className="hidden sm:inline text-[11px] text-slate-400">
            Sources → Godowns → Teams (click any connection to edit)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[10.5px] font-semibold text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Live
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Standby (Higher team online)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-slate-400" />
            Offline / Paused
          </span>
        </div>
      </div>

      {/* Scrollable 3-Column Graph Canvas */}
      <div
        ref={containerRef}
        className="relative overflow-x-auto p-4 sm:p-6 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] dark:bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:18px_18px]"
      >
        {/* SVG Connector Layer */}
        {svgSize.width > 0 && (
          <svg
            width={svgSize.width}
            height={svgSize.height}
            className="pointer-events-none absolute inset-0 z-0"
          >
            {edges.map((edge) => {
              const highlighted = isEdgeHighlighted(edge);
              return (
                <path
                  key={edge.id}
                  d={edge.d}
                  fill="none"
                  stroke={edge.color}
                  strokeWidth={highlighted ? 2.25 : 1.5}
                  strokeDasharray={edge.dashed ? "5 4" : undefined}
                  strokeOpacity={highlighted ? 0.9 : 0.2}
                  className="transition-all duration-150"
                />
              );
            })}
          </svg>
        )}

        {/* Interactive Edge Badges Layer */}
        {edges
          .filter((e) => e.rule && e.label)
          .map((edge) => {
            const r = edge.rule!;
            const highlighted = isEdgeHighlighted(edge);
            return (
              <div
                key={`badge-${edge.id}`}
                style={{
                  left: edge.midX,
                  top: edge.midY,
                  transform: "translate(-50%, -50%)",
                }}
                className={`absolute z-20 inline-flex items-center gap-1 rounded-full border bg-white dark:bg-zinc-900 px-2 py-0.5 shadow-xs transition-all ${
                  highlighted ? "opacity-100 scale-100" : "opacity-30 scale-95"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onEditRule(r)}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-700 dark:text-zinc-200 hover:text-primary cursor-pointer"
                  title="Edit routing rule"
                >
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: edge.color }}
                  />
                  <span>{edge.label}</span>
                  <Pencil className="h-2.5 w-2.5 opacity-60" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteRule(r)}
                  className="text-slate-400 hover:text-rose-600 cursor-pointer pl-0.5"
                  title="Remove connection"
                >
                  <Trash2 className="h-2.5 w-2.5" />
                </button>
              </div>
            );
          })}

        {/* 3 Columns */}
        <div className="relative z-10 grid grid-cols-3 gap-12 lg:gap-20 min-w-[820px] items-start">
          {/* Column 1: Lead Sources */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                1. Lead Sources ({sources.length})
              </span>
              <button
                type="button"
                onClick={onAddSource}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            </div>

            {sources.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-white/80 p-4 text-center text-xs text-slate-400">
                No sources yet
              </div>
            ) : (
              sources.map((s) => {
                const isWhatsapp = s.code.includes("whatsapp");
                const isSocial =
                  s.code.includes("instagram") ||
                  s.code.includes("facebook") ||
                  s.code.includes("meta");
                const isWeb = s.code.includes("website");
                const Icon = isWhatsapp
                  ? MessageCircle
                  : isSocial
                  ? Megaphone
                  : isWeb
                  ? Globe
                  : Layers;

                return (
                  <div
                    key={s.id}
                    ref={setNodeRef(`src:${s.id}`)}
                    onMouseEnter={() => setHoveredNode(`src:${s.id}`)}
                    onMouseLeave={() => setHoveredNode(null)}
                    className={`rounded-md border bg-white dark:bg-zinc-900 p-3 shadow-xs transition-all ${
                      hoveredNode === `src:${s.id}`
                        ? "border-primary ring-2 ring-primary/15"
                        : "border-slate-200/90 dark:border-zinc-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-primary/10 text-primary">
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                            {s.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 truncate">
                            {s.code}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditSource(s)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-primary hover:bg-slate-100 cursor-pointer"
                          title="Edit source"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSource(s)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete source"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {!s.godownId && (
                      <div className="mt-2">
                        <span className="px-1.5 py-0.5 rounded-sm bg-rose-50 text-rose-600 border border-rose-200/80 text-[10px] font-semibold">
                          No Godown
                        </span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Column 2: Lead Godowns */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                2. Godowns ({godowns.length})
              </span>
              <button
                type="button"
                onClick={onAddGodown}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            </div>

            {godowns.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-white/80 p-4 text-center text-xs text-slate-400">
                No godowns yet
              </div>
            ) : (
              godowns.map((g) => (
                <div
                  key={g.id}
                  ref={setNodeRef(`gd:${g.id}`)}
                  onMouseEnter={() => setHoveredNode(`gd:${g.id}`)}
                  onMouseLeave={() => setHoveredNode(null)}
                  className={`rounded-md border bg-white dark:bg-zinc-900 p-3 shadow-xs transition-all ${
                    hoveredNode === `gd:${g.id}`
                      ? "border-primary ring-2 ring-primary/15"
                      : "border-slate-200/90 dark:border-zinc-800"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-indigo-50 text-indigo-600 border border-indigo-200/80">
                        <Warehouse className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                            {g.name}
                          </span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5 tabular-nums">
                          Waiting: <strong className="text-primary">{g.waitingCount}</strong> · Hold:{" "}
                          <strong className="text-amber-600">{g.cooldownCount}</strong>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditGodown(g)}
                        className="h-6 w-6 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-primary hover:bg-slate-100 cursor-pointer"
                        title="Edit godown & connected sources"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteGodown(g)}
                        className="h-6 w-6 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete godown"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    {(() => {
                      const cd = g.notConnectedCooldownMinutes ?? 180;
                      const cdLabel =
                        cd === 0
                          ? "None"
                          : cd >= 60 && cd % 60 === 0
                          ? `${cd / 60}h`
                          : `${cd}m`;
                      const ret = g.followUpRetentionMinutes || 0;
                      const retLabel =
                        ret === 0 ? "Permanent" : `${Math.round(ret / 60)}h`;
                      return (
                        <>
                          <HoverTooltip
                            label={
                              cd === 0
                                ? "Not-Connected Cooldown: None — returns immediately"
                                : `Not-Connected Cooldown: ${cdLabel} — hold time before returning to godown`
                            }
                          >
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm bg-amber-50 text-amber-700 border border-amber-200/80 text-[10px] font-semibold cursor-help">
                              <Clock className="h-2.5 w-2.5" />
                              {cdLabel}
                            </span>
                          </HoverTooltip>
                          <HoverTooltip
                            label={
                              (g.maxNotConnectedAttempts || 0) > 0
                                ? `Max Attempts: ${g.maxNotConnectedAttempts} times before closing`
                                : "Max Attempts: Unlimited"
                            }
                          >
                            <span className="px-1.5 py-0.5 rounded-sm bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 text-[10px] font-semibold cursor-help">
                              {(g.maxNotConnectedAttempts || 0) > 0
                                ? `Max ${g.maxNotConnectedAttempts}x`
                                : "∞ tries"}
                            </span>
                          </HoverTooltip>
                          <HoverTooltip
                            label={
                              ret > 0
                                ? `Due Follow-up: returns as New in same godown after ${retLabel} overdue`
                                : "Due Follow-up: Permanent — stays with assigned rep"
                            }
                          >
                            <span className="px-1.5 py-0.5 rounded-sm bg-primary/10 text-primary text-[10px] font-semibold cursor-help">
                              {retLabel}
                            </span>
                          </HoverTooltip>
                        </>
                      );
                    })()}
                  </div>

                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-slate-400">
                      {g.sourceIds.length} {g.sourceIds.length === 1 ? "source" : "sources"}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => onAddRuleForGodown(g.id)}
                      className="h-6 px-2 gap-1 text-[10.5px] font-semibold rounded-sm cursor-pointer"
                    >
                      <Plus className="h-2.5 w-2.5" />
                      Connect Team
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Column 3: Calling Teams */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                3. Teams ({teams.length})
              </span>
              <button
                type="button"
                onClick={onAddTeam}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            </div>

            {teams.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 bg-white/80 p-4 text-center text-xs text-slate-400">
                No teams yet
              </div>
            ) : (
              teams.map((tm) => {
                const onlineCount = onlineCountByTeam[tm.id] || 0;
                const workload = workloadByTeam[tm.id] || 0;
                return (
                  <div
                    key={tm.id}
                    ref={setNodeRef(`tm:${tm.id}`)}
                    onMouseEnter={() => setHoveredNode(`tm:${tm.id}`)}
                    onMouseLeave={() => setHoveredNode(null)}
                    className={`rounded-md border bg-white dark:bg-zinc-900 p-3 shadow-xs transition-all ${
                      hoveredNode === `tm:${tm.id}`
                        ? "border-primary ring-2 ring-primary/15"
                        : "border-slate-200/90 dark:border-zinc-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-sm bg-sky-50 text-sky-600 border border-sky-200/80">
                          <Users className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 dark:text-zinc-100 truncate">
                              {tm.name}
                            </span>
                            <span
                              className={`h-2 w-2 rounded-full shrink-0 ${
                                !tm.isActive
                                  ? "bg-slate-300"
                                  : onlineCount > 0
                                  ? "bg-emerald-500"
                                  : "bg-rose-400"
                              }`}
                            />
                          </div>
                          <div className="text-[10.5px] text-slate-500 mt-0.5 tabular-nums">
                            Online:{" "}
                            <strong
                              className={
                                onlineCount > 0 ? "text-emerald-600" : "text-slate-400"
                              }
                            >
                              {onlineCount}
                            </strong>
                            /{tm.memberIds.length} · Load: <strong>{workload}</strong>/
                            {tm.maxActiveLeads}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-0.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onEditTeam(tm)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-primary hover:bg-slate-100 cursor-pointer"
                          title="Edit team"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteTeam(tm)}
                          className="h-6 w-6 inline-flex items-center justify-center rounded-sm text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete team"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
