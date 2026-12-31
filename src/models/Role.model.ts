import mongoose, { Document, Model, Schema } from "mongoose";

export interface IRoleDocument extends Document {
  organisationId: string;
  key: string;
  name: string;
  description: string;
  permissions: string[];
  baseAccess: "Admin" | "Member";
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RoleSchema = new Schema<IRoleDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    key: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    permissions: { type: [String], default: [] },
    baseAccess: {
      type: String,
      enum: ["Admin", "Member"],
      default: "Member",
    },
    isSystem: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

RoleSchema.index({ organisationId: 1, key: 1 }, { unique: true });

if (process.env.NODE_ENV === "development" && mongoose.models.Role) {
  delete mongoose.models.Role;
}

export const RoleModel: Model<IRoleDocument> =
  mongoose.models.Role || mongoose.model<IRoleDocument>("Role", RoleSchema);
