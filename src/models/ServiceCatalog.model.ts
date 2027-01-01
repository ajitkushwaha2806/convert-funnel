import mongoose, { Document, Model, Schema } from "mongoose";

export type ServiceColorKey =
  | "sky"
  | "orange"
  | "rose"
  | "amber"
  | "indigo"
  | "emerald"
  | "violet"
  | "slate";

export interface IServiceCatalogDocument extends Document {
  organisationId: string;
  key: string;
  label: string;
  shortLabel: string;
  colorKey: ServiceColorKey;
  defaultPrice: number;
  isActive: boolean;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceCatalogSchema = new Schema<IServiceCatalogDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    key: { type: String, required: true, trim: true, lowercase: true },
    label: { type: String, required: true, trim: true },
    shortLabel: { type: String, required: true, trim: true },
    colorKey: {
      type: String,
      enum: ["sky", "orange", "rose", "amber", "indigo", "emerald", "violet", "slate"],
      default: "sky",
    },
    defaultPrice: { type: Number, default: 0, min: 0 },
    isActive: { type: Boolean, default: true },
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ServiceCatalogSchema.index({ organisationId: 1, key: 1 }, { unique: true });

if (process.env.NODE_ENV === "development" && mongoose.models.ServiceCatalog) {
  delete mongoose.models.ServiceCatalog;
}

export const ServiceCatalogModel: Model<IServiceCatalogDocument> =
  mongoose.models.ServiceCatalog ||
  mongoose.model<IServiceCatalogDocument>("ServiceCatalog", ServiceCatalogSchema);
