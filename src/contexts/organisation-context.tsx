"use client";

import { apiGet } from "@/lib/api-client";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { CreateOrganisationInput, Organisation, UpdateOrganisationInput } from "@/components/generic/organisation/organisation.types";

interface OrganisationContextValue {
  organisations: Organisation[];
  activeOrg: Organisation | null;
  activeOrgId: string | undefined;
  isLoading: boolean;
  switchOrganisation: (id: string) => void;
  createOrganisation: (input: CreateOrganisationInput) => Promise<Organisation>;
  updateOrganisation: (id: string, input: UpdateOrganisationInput) => Promise<Organisation>;
  deleteOrganisation: (id: string) => Promise<void>;
  refreshOrganisations: () => Promise<void>;
}

const OrganisationContext = createContext<OrganisationContextValue | undefined>(undefined);

const STORAGE_KEY = "leadio_active_org_id";

export function OrganisationProvider({ children }: { children: React.ReactNode }) {
  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [activeOrgId, setActiveOrgId] = useState<string | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  const refreshOrganisations = useCallback(async () => {
    try {
      const data = await apiGet<{ organisations?: Organisation[] }>("/api/organisations");
      const list: Organisation[] = data.organisations || [];
      setOrganisations(list);

      if (list.length > 0) {
        const savedId =
          typeof window !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
        const matched = savedId && list.find((o) => o.id === savedId);
        const nextId = matched ? matched.id : list[0].id;
        setActiveOrgId(nextId);
        if (typeof window !== "undefined") {
          localStorage.setItem(STORAGE_KEY, nextId);
        }
      }
    } catch (err) {
      console.error("Failed to fetch organisations:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshOrganisations();
  }, [refreshOrganisations]);

  const switchOrganisation = useCallback((id: string) => {
    setActiveOrgId(id);
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, id);
    }
  }, []);

  const createOrganisation = useCallback(
    async (input: CreateOrganisationInput): Promise<Organisation> => {
      const res = await fetch("/api/organisations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to create organisation");
      }
      const created: Organisation = await res.json();
      setOrganisations((prev) => [...prev, created]);
      switchOrganisation(created.id);
      return created;
    },
    [switchOrganisation]
  );

  const updateOrganisation = useCallback(
    async (id: string, input: UpdateOrganisationInput): Promise<Organisation> => {
      const res = await fetch(`/api/organisations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to update organisation");
      }
      const updated: Organisation = await res.json();
      setOrganisations((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, ...updated, role: updated.role || o.role } : o
        )
      );
      return updated;
    },
    []
  );

  const deleteOrganisation = useCallback(
    async (id: string): Promise<void> => {
      const res = await fetch(`/api/organisations/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to delete organisation");
      }
      setOrganisations((prev) => {
        const remaining = prev.filter((o) => o.id !== id);
        if (activeOrgId === id && remaining.length > 0) {
          switchOrganisation(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeOrgId, switchOrganisation]
  );

  const activeOrg = organisations.find((o) => o.id === activeOrgId) || organisations[0] || null;

  return (
    <OrganisationContext.Provider
      value={{
        organisations,
        activeOrg,
        activeOrgId: activeOrg?.id,
        isLoading,
        switchOrganisation,
        createOrganisation,
        updateOrganisation,
        deleteOrganisation,
        refreshOrganisations,
      }}
    >
      {children}
    </OrganisationContext.Provider>
  );
}

export function useOrganisation() {
  const ctx = useContext(OrganisationContext);
  if (!ctx) {
    throw new Error("useOrganisation must be used within an OrganisationProvider");
  }
  return ctx;
}
