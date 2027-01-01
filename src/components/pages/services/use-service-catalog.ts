"use client";

import { useCallback, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { SERVICES_CONFIG } from "@/constants/lead.constants";
import type { ServiceCatalogItem } from "./services.types";
import { ServicesCatalogService } from "@/services/services-catalog.service";
import { SERVICE_COLOR_CLASS_MAP, SERVICES_CACHE, SERVICES_QUERY_KEYS } from "./services.constants";

export interface ResolvedServiceMeta {
  key: string;
  label: string;
  shortLabel: string;
  badgeClass: string;
  defaultPrice: number;
}

function humanizeKey(key: string): string {
  return key
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function useServiceCatalog(organisationId?: string) {
  const { data: services = [], isLoading } = useQuery<ServiceCatalogItem[]>({
    queryKey: SERVICES_QUERY_KEYS.byOrg(organisationId),
    enabled: Boolean(organisationId),
    staleTime: SERVICES_CACHE.STALE_TIME_MS,
    queryFn: () => ServicesCatalogService.listServices(organisationId!),
  });

  const activeServices = useMemo(
    () => services.filter((s) => s.isActive),
    [services]
  );

  const byKey = useMemo(() => {
    const map = new Map<string, ServiceCatalogItem>();
    for (const s of services) {
      map.set(s.key, s);
    }
    return map;
  }, [services]);

  const getServiceMeta = useCallback(
    (key: string): ResolvedServiceMeta => {
      const fromCatalog = byKey.get(key);
      if (fromCatalog) {
        return {
          key,
          label: fromCatalog.label,
          shortLabel: fromCatalog.shortLabel || fromCatalog.label,
          badgeClass:
            SERVICE_COLOR_CLASS_MAP[fromCatalog.colorKey] ||
            SERVICE_COLOR_CLASS_MAP.sky,
          defaultPrice: fromCatalog.defaultPrice || 0,
        };
      }

      const legacy = SERVICES_CONFIG[key as keyof typeof SERVICES_CONFIG];
      if (legacy) {
        return {
          key,
          label: legacy.label,
          shortLabel: legacy.short,
          badgeClass: legacy.color,
          defaultPrice: 0,
        };
      }

      const fallbackLabel = humanizeKey(key);
      return {
        key,
        label: fallbackLabel,
        shortLabel: fallbackLabel.slice(0, 18),
        badgeClass: SERVICE_COLOR_CLASS_MAP.slate,
        defaultPrice: 0,
      };
    },
    [byKey]
  );

  return {
    services,
    activeServices,
    isLoading,
    getServiceMeta,
  };
}
