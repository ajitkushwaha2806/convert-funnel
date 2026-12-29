import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeadGodownDocument extends Document {
  organisationId: string;
  name: string;
  description: string;
  priority: number;
  notConnectedCooldownMinutes: number;
  maxNotConnectedAttempts: number;
  followUpRetentionMinutes: number;
  sourceOrder: string[];
  isActive: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const LeadGodownSchema = new Schema<ILeadGodownDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    priority: { type: Number, default: 1, min: 1 },
    notConnectedCooldownMinutes: { type: Number, default: 180, min: 0 },
    maxNotConnectedAttempts: { type: Number, default: 0, min: 0 },
    followUpRetentionMinutes: { type: Number, default: 0, min: 0 },
    sourceOrder: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    createdBy: { type: String, default: "" },
  },
  { timestamps: true }
);

LeadGodownSchema.index({ organisationId: 1, name: 1 }, { unique: true });

if (mongoose.models && mongoose.models.LeadGodown) {
  delete (mongoose.models as Record<string, unknown>).LeadGodown;
}

export const LeadGodownModel: Model<ILeadGodownDocument> =
  (mongoose.models.LeadGodown as Model<ILeadGodownDocument>) ||
  mongoose.model<ILeadGodownDocument>("LeadGodown", LeadGodownSchema);
