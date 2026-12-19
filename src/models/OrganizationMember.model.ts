import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOrganizationMemberDocument extends Document {
  organisationId: string;
  userId?: string;
  name: string;
  email: string;
  role: "Admin" | "Member";
  status: "Active" | "Inactive";
  avatar?: string;
  joinedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrganizationMemberSchema = new Schema<IOrganizationMemberDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    userId: { type: String },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    role: { type: String, enum: ["Admin", "Member"], default: "Member" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    avatar: { type: String, trim: true, default: "" },
    joinedAt: { type: Date, default: Date.now },
  },
  {
    timestamps: true,
  }
);

OrganizationMemberSchema.index({ organisationId: 1, email: 1 }, { unique: true });

if (process.env.NODE_ENV === "development" && mongoose.models.OrganizationMember) {
  delete mongoose.models.OrganizationMember;
}

export const OrganizationMemberModel: Model<IOrganizationMemberDocument> =
  mongoose.models.OrganizationMember ||
  mongoose.model<IOrganizationMemberDocument>("OrganizationMember", OrganizationMemberSchema);
