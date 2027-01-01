"use client";

import { useMemo } from "react";
import { HoverTooltip } from "@/components/ui/hover-tooltip";
import { ServiceEditorSheet } from "./service-editor-sheet";
import type { ServiceCatalogItem } from "./services.types";
import { useServicesPage, type ServiceStatusFilter } from "./use-services-page";
import { AlertCircle, CheckCircle2, Layers, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { GlobalBadge, GlobalButton, GlobalTable, type GlobalTabItem, type GlobalTableColumn } from "@/components/global";
import { SERVICE_COLOR_CLASS_MAP, SERVICES_COPY, formatServicePrice } from "./services.constants";

export function ServicesView() {
  const {
    activeOrgId,
    canManageServices,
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
        cellClassName: "py-2.5",
        render: (item) => (
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-slate-900 dark:text-zinc-100 truncate">
                {item.label}
              </span>
              {item.isSystem && (
                <GlobalBadge
                  size="xs"
                  variant="neutral"
                  className="border-0"
                  text="Default"
                />
              )}
            </div>
            <div className="text-[10.5px] font-mono text-slate-400 dark:text-zinc-500 mt-0.5 truncate">
              {item.key}
            </div>
          </div>
        ),
      },
      {
        key: "badge",
        header: SERVICES_COPY.COL_BADGE,
        cellClassName: "py-2.5",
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
        cellClassName: "py-2.5 text-xs font-semibold tabular-nums whitespace-nowrap text-slate-700 dark:text-zinc-200",
        render: (item) => formatServicePrice(item.defaultPrice),
      },
      {
        key: "status",
        header: SERVICES_COPY.COL_STATUS,
        cellClassName: "py-2.5",
        render: (item) => (
          <button
            type="button"
            disabled={!canManageServices}
            onClick={() => handleToggleActive(item)}
            className="cursor-pointer disabled:cursor-default"
          >
            <GlobalBadge
              size="xs"
              variant={item.isActive ? "success" : "neutral"}
              className="border-0"
              text={item.isActive ? "Active" : "Inactive"}
            />
          </button>
        ),
      },
      ...(canManageServices
        ? [
            {
              key: "actions",
              header: SERVICES_COPY.COL_ACTIONS,
              align: "right" as const,
              cellClassName: "py-2.5",
              render: (item: ServiceCatalogItem) => (
                <div className="inline-flex items-center gap-1 whitespace-nowrap">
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
                  {!item.isSystem && (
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
    [canManageServices, deletingId, handleDelete, handleToggleActive, openEdit]
  );

  return (
    <>
      <GlobalTable
        data={services}
        columns={columns}
        getRowKey={(item) => item.id}
        isLoading={isLoading}
        loadingRows={5}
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
            {canManageServices && (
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
              {canManageServices && (
                <div className="flex items-center gap-1">
                  <GlobalButton
                    variant="outline"
                    size="icon"
                    className="h-7 w-7 rounded-sm border-0 bg-primary/10 text-primary"
                    leftIcon={<Pencil className="size-3.5" />}
                    aria-label="Edit service"
                    action={() => openEdit(item)}
                  />
                  {!item.isSystem && (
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
          action: canManageServices ? (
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
