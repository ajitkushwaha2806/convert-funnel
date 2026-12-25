import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrganisationDocument extends Document {
  ownerId?: string;
  name: string;
  slug: string;
  logo: string;
  email?: string;
  phone?: string;
  website?: string;
  address?: string;
  isDefault: boolean;
  autoTriggerPaymentLinkOnDiscussion?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const OrganisationSchema = new Schema<IOrganisationDocument>(
  {
    ownerId: { type: String, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    logo: { type: String, default: "/logo.png", trim: true },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true },
    website: { type: String, trim: true },
    address: { type: String, trim: true },
    isDefault: { type: Boolean, default: false },
    autoTriggerPaymentLinkOnDiscussion: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development" && mongoose.models.Organisation) {
  delete mongoose.models.Organisation;
}

export const OrganisationModel: Model<IOrganisationDocument> =
  mongoose.models.Organisation ||
  mongoose.model<IOrganisationDocument>("Organisation", OrganisationSchema);
