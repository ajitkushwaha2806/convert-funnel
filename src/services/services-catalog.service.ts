import { apiDelete, apiGet, apiPatch, apiPost } from "@/lib/api-client";
import { SERVICES_ENDPOINTS } from "@/components/pages/services/services.constants";
import type { CreateServiceInput, ServiceCatalogItem, UpdateServiceInput } from "@/components/pages/services/services.types";

export const ServicesCatalogService = {
  async listServices(organisationId: string): Promise<ServiceCatalogItem[]> {
    const data = await apiGet<{ services?: ServiceCatalogItem[] }>(
      SERVICES_ENDPOINTS.LIST,
      { params: { organisationId } }
    );
    return Array.isArray(data?.services) ? data.services : [];
  },

  async createService(payload: CreateServiceInput): Promise<ServiceCatalogItem> {
    const data = await apiPost<{ service: ServiceCatalogItem }>(
      SERVICES_ENDPOINTS.LIST,
      payload
    );
    return data.service;
  },

  async updateService(payload: UpdateServiceInput): Promise<ServiceCatalogItem> {
    const { id, ...body } = payload;
    const data = await apiPatch<{ service: ServiceCatalogItem }>(
      SERVICES_ENDPOINTS.byId(id),
      body
    );
    return data.service;
  },

  async deleteService(id: string): Promise<void> {
    await apiDelete(SERVICES_ENDPOINTS.byId(id));
  },
};
