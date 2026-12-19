export interface Organisation {
  id: string;
  ownerId?: string;
  name: string;
  slug: string;
  logo: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  isDefault?: boolean;
  role?: "Admin" | "Member";
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrganisationInput {
  ownerId?: string;
  name: string;
  logo?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
}

export interface UpdateOrganisationInput {
  name?: string;
  logo?: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
}
