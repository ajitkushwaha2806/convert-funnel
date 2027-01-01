import type { ServiceColorKey } from "./services.constants";

export interface ServiceCatalogItem {
  id: string;
  organisationId: string;
  key: string;
  label: string;
  shortLabel: string;
  colorKey: ServiceColorKey;
  defaultPrice: number;
  isActive: boolean;
  isSystem: boolean;
  createdAt: string;
}

export interface CreateServiceInput {
  organisationId: string;
  label: string;
  shortLabel: string;
  colorKey: ServiceColorKey;
  defaultPrice: number;
  isActive: boolean;
}

export interface UpdateServiceInput {
  id: string;
  label?: string;
  shortLabel?: string;
  colorKey?: ServiceColorKey;
  defaultPrice?: number;
  isActive?: boolean;
}

export interface ServicesToastMessage {
  type: "success" | "error";
  text: string;
}

export interface ServiceEditorSheetProps {
  open: boolean;
  service: ServiceCatalogItem | null;
  organisationId?: string;
  isSaving: boolean;
  onClose: () => void;
  onCreate: (payload: CreateServiceInput) => void;
  onUpdate: (payload: UpdateServiceInput) => void;
}
