import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeadSourceDocument extends Document {
  organisationId: string;
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  priority: number;
  notConnectedCooldownMinutes: number;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeadSourceSchema = new Schema<ILeadSourceDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, lowercase: true, trim: true },
    description: { type: String, trim: true, default: "" },
    isActive: { type: Boolean, default: true },
    priority: { type: Number, default: 1, min: 1 },
    notConnectedCooldownMinutes: { type: Number, default: 180, min: 0 },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);

LeadSourceSchema.index({ organisationId: 1, code: 1 }, { unique: true });

if (mongoose.models && mongoose.models.LeadSource) {
  delete (mongoose.models as Record<string, unknown>).LeadSource;
}

export const LeadSourceModel: Model<ILeadSourceDocument> =
  (mongoose.models.LeadSource as Model<ILeadSourceDocument>) ||
  mongoose.model<ILeadSourceDocument>("LeadSource", LeadSourceSchema);
