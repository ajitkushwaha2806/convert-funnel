"use client";

import { useMemo } from "react";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import { ServiceEditorSheet } from "./service-editor-sheet";
import type { ServiceCatalogItem } from "./services.types";
import { useServicesPage, type ServiceStatusFilter } from "./use-services-page";
import { AlertCircle, CheckCircle2, Layers, PauseCircle, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { GlobalBadge, GlobalButton, GlobalTable, type GlobalTabItem, type GlobalTableColumn } from "@/components/global";
import { SERVICE_COLOR_CLASS_MAP, SERVICES_COPY, formatServicePrice } from "./services.constants";

export function ServicesView() {
  const {
    activeOrgId,
    canViewServices,
    canCreateServices,
    canEditServices,
    canDeleteServices,
    services,
    counts,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    isLoading,
    isFetching,
    toast,
    isEditorOpen,
    editingService,
    isSaving,
    deletingId,
    openCreate,
    openEdit,
    closeEditor,
    handleCreate,
    handleUpdate,
    handleToggleActive,
    handleDelete,
    refetch,
  } = useServicesPage();

  const tabs = useMemo<GlobalTabItem[]>(
    () => [
      { id: "all", label: "All", badge: counts.all },
      { id: "active", label: "Active", badge: counts.active },
      { id: "inactive", label: "Inactive", badge: counts.inactive },
    ],
    [counts]
  );

  const columns = useMemo<GlobalTableColumn<ServiceCatalogItem>[]>(
    () => [
      {
        key: "service",
        header: SERVICES_COPY.COL_SERVICE,
        cellClassName: "py-2",
        render: (item) => (
          <div className="flex items-center min-w-0" title={item.key}>
            <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
              {item.label}
            </span>
          </div>
        ),
      },
      {
        key: "badge",
        header: SERVICES_COPY.COL_BADGE,
        cellClassName: "py-2",
        render: (item) => (
          <span
            className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10.5px] font-semibold whitespace-nowrap ${
              SERVICE_COLOR_CLASS_MAP[item.colorKey] || SERVICE_COLOR_CLASS_MAP.sky
            }`}
          >
            {item.shortLabel}
          </span>
        ),
      },
      {
        key: "price",
        header: SERVICES_COPY.COL_PRICE,
        align: "right",
        cellClassName: "py-2 text-xs font-semibold tabular-nums whitespace-nowrap text-slate-700 dark:text-zinc-200",
        render: (item) => (
          <span
            className={
              item.defaultPrice > 0
                ? "text-slate-900 dark:text-zinc-100"
                : "text-slate-400 dark:text-zinc-500 font-medium"
            }
          >
            {formatServicePrice(item.defaultPrice)}
          </span>
        ),
      },
      {
        key: "status",
        header: SERVICES_COPY.COL_STATUS,
        cellClassName: "py-2",
        render: (item) => (
          <HoverTooltip
            label={
              canEditServices
                ? item.isActive
                  ? "Click to deactivate"
                  : "Click to activate"
                : item.isActive
                ? "Active"
                : "Inactive"
            }
          >
            <button
              type="button"
              disabled={!canEditServices}
              onClick={() => handleToggleActive(item)}
              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:cursor-default ${
                item.isActive ? "bg-emerald-500" : "bg-slate-200 dark:bg-zinc-700"
              }`}
              aria-label={item.isActive ? "Deactivate service" : "Activate service"}
            >
              <span
                className={`inline-block size-3.5 rounded-full bg-white shadow-xs transition-transform ${
                  item.isActive ? "translate-x-4.5" : "translate-x-1"
                }`}
              />
            </button>
          </HoverTooltip>
        ),
      },
      ...(canEditServices || canDeleteServices
        ? [
            {
              key: "actions",
              header: SERVICES_COPY.COL_ACTIONS,
              align: "right" as const,
              cellClassName: "py-2",
              render: (item: ServiceCatalogItem) => (
                <div className="inline-flex items-center gap-1 whitespace-nowrap">
                  {canEditServices && (
                    <HoverTooltip label="Edit service">
                      <span>
                        <GlobalButton
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 rounded-sm border-0 bg-primary/10 text-primary hover:bg-primary/20"
                          leftIcon={<Pencil className="size-3.5" />}
                          aria-label="Edit service"
                          action={() => openEdit(item)}
                        />
                      </span>
                    </HoverTooltip>
                  )}
                  {canDeleteServices && (
                    <HoverTooltip label="Delete service">
                      <span>
                        <GlobalButton
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 rounded-sm border-0 bg-rose-50 text-rose-600 hover:bg-rose-100 dark:bg-rose-950/40 dark:text-rose-300"
                          leftIcon={<Trash2 className="size-3.5" />}
                          loading={deletingId === item.id}
                          disabled={deletingId === item.id}
                          aria-label="Delete service"
                          action={() => handleDelete(item)}
                        />
                      </span>
                    </HoverTooltip>
                  )}
                </div>
              ),
            },
          ]
        : []),
    ],
    [canDeleteServices, canEditServices, deletingId, handleDelete, handleToggleActive, openEdit]
  );

  const topSlot = (
    <div className="grid grid-cols-3 gap-2 p-2.5 sm:p-3 bg-white dark:bg-zinc-950">
      <div className="rounded-sm bg-primary/5 dark:bg-primary/10 px-3 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
            Total Services
          </div>
          <div className="text-base font-extrabold text-primary tabular-nums leading-tight mt-0.5">
            {counts.all}
          </div>
        </div>
        <span className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary/15 text-primary">
          <Layers className="size-4" />
        </span>
      </div>

      <div className="rounded-sm bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
            Active
          </div>
          <div className="text-base font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums leading-tight mt-0.5">
            {counts.active}
          </div>
        </div>
        <span className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-sm bg-emerald-100 text-emerald-700 dark:bg-emerald-900/50 dark:text-emerald-300">
          <CheckCircle2 className="size-4" />
        </span>
      </div>

      <div className="rounded-sm bg-slate-100/80 dark:bg-zinc-900/60 px-3 py-2 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-slate-500 dark:text-zinc-400 truncate">
            Inactive
          </div>
          <div className="text-base font-extrabold text-slate-700 dark:text-zinc-300 tabular-nums leading-tight mt-0.5">
            {counts.inactive}
          </div>
        </div>
        <span className="hidden sm:flex size-8 shrink-0 items-center justify-center rounded-sm bg-slate-200/80 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
          <PauseCircle className="size-4" />
        </span>
      </div>
    </div>
  );

  if (!canViewServices) {
    return (
      <div className="p-8 text-center text-xs text-slate-400">
        You do not have permission to view services.
      </div>
    );
  }

  return (
    <>
      <GlobalTable
        data={services}
        columns={columns}
        getRowKey={(item) => item.id}
        getRowClassName={(item) =>
          item.isActive
            ? "hover:bg-slate-50/60 dark:hover:bg-zinc-900/40"
            : "bg-slate-50/60 dark:bg-zinc-900/30 opacity-70 hover:bg-slate-100/60"
        }
        isLoading={isLoading}
        loadingRows={5}
        topSlot={topSlot}
        search={{
          value: search,
          onChange: setSearch,
          placeholder: SERVICES_COPY.SEARCH_PLACEHOLDER,
        }}
        tabs={{
          items: tabs,
          activeId: statusFilter,
          onChange: (id) => setStatusFilter(id as ServiceStatusFilter),
        }}
        filterActions={
          <div className="flex items-center gap-1.5 shrink-0">
            {toast && (
              <GlobalBadge
                size="xs"
                variant={toast.type === "error" ? "error" : "success"}
                className="hidden sm:inline-flex border-0"
                icon={
                  toast.type === "error" ? (
                    <AlertCircle className="size-3" />
                  ) : (
                    <CheckCircle2 className="size-3" />
                  )
                }
                text={toast.text}
              />
            )}
            <GlobalButton
              variant="outline"
              size="icon"
              className="h-9 w-9 rounded-sm shrink-0"
              leftIcon={<RefreshCw className={`size-4 ${isFetching ? "animate-spin" : ""}`} />}
              aria-label={SERVICES_COPY.REFRESH_ARIA}
              disabled={isFetching}
              action={refetch}
            />
            {canCreateServices && (
              <GlobalButton
                variant="default"
                size="sm"
                className="h-9 rounded-sm shrink-0"
                leftIcon={<Plus className="size-4" />}
                text={SERVICES_COPY.BTN_ADD}
                action={openCreate}
              />
            )}
          </div>
        }
        renderMobileCard={(item) => (
          <div className="rounded-sm bg-slate-50/70 dark:bg-zinc-900/50 p-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                  {item.label}
                </div>
                <div className="text-[10.5px] font-mono text-slate-400 mt-0.5 truncate">
                  {item.key}
                </div>
              </div>
              <GlobalBadge
                size="xs"
                variant={item.isActive ? "success" : "neutral"}
                className="border-0 shrink-0"
                text={item.isActive ? "Active" : "Inactive"}
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-sm px-2 py-0.5 text-[10.5px] font-semibold ${
                    SERVICE_COLOR_CLASS_MAP[item.colorKey] || SERVICE_COLOR_CLASS_MAP.sky
                  }`}
                >
                  {item.shortLabel}
                </span>
                <span className="text-xs font-semibold tabular-nums text-slate-600 dark:text-zinc-300">
                  {formatServicePrice(item.defaultPrice)}
                </span>
              </div>
              {(canEditServices || canDeleteServices) && (
                <div className="flex items-center gap-1">
                  {canEditServices && (
                    <GlobalButton
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 rounded-sm border-0 bg-primary/10 text-primary"
                      leftIcon={<Pencil className="size-3.5" />}
                      aria-label="Edit service"
                      action={() => openEdit(item)}
                    />
                  )}
                  {canDeleteServices && (
                    <GlobalButton
                      variant="outline"
                      size="icon"
                      className="h-7 w-7 rounded-sm border-0 bg-rose-50 text-rose-600"
                      leftIcon={<Trash2 className="size-3.5" />}
                      loading={deletingId === item.id}
                      disabled={deletingId === item.id}
                      aria-label="Delete service"
                      action={() => handleDelete(item)}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        emptyState={{
          icon: <Layers className="size-5" />,
          title: SERVICES_COPY.EMPTY_TITLE,
          description: SERVICES_COPY.EMPTY_DESC,
          action: canCreateServices ? (
            <GlobalButton
              variant="default"
              size="sm"
              className="rounded-sm"
              leftIcon={<Plus className="size-3.5" />}
              text={SERVICES_COPY.BTN_ADD}
              action={openCreate}
            />
          ) : undefined,
        }}
      />

      <ServiceEditorSheet
        open={isEditorOpen}
        service={editingService}
        organisationId={activeOrgId}
        isSaving={isSaving}
        onClose={closeEditor}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />
    </>
  );
}
