import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrganizationInviteDocument extends Document {
  organisationId: string;
  email: string;
  role: "Admin" | "Member";
  token: string;
  status: "Pending" | "Accepted" | "Revoked";
  invitedByName: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationInviteSchema = new Schema<IOrganizationInviteDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    role: { type: String, enum: ["Admin", "Member"], default: "Member" },
    token: { type: String, required: true, unique: true },
    status: { type: String, enum: ["Pending", "Accepted", "Revoked"], default: "Pending" },
    invitedByName: { type: String, default: "Admin" },
    expiresAt: { type: Date, required: true },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development" && mongoose.models.OrganizationInvite) {
  delete mongoose.models.OrganizationInvite;
}

export const OrganizationInviteModel: Model<IOrganizationInviteDocument> =
  mongoose.models.OrganizationInvite ||
  mongoose.model<IOrganizationInviteDocument>("OrganizationInvite", OrganizationInviteSchema);
