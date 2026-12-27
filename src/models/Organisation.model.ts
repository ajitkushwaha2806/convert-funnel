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
  followUpMissedAction?: "wait_for_owner" | "return_to_godown";
  followUpGraceMinutes?: number;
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
    followUpMissedAction: {
      type: String,
      enum: ["wait_for_owner", "return_to_godown"],
      default: "wait_for_owner",
    },
    followUpGraceMinutes: { type: Number, default: 120, min: 0 },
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
