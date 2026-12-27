import mongoose, { Schema, Document, Model } from "mongoose";

export interface IDistributionCursorDocument extends Document {
  organisationId: string;
  scopeKey: string;
  lastEmployeeId: string;
  lastTeamId: string;
  updatedAt: Date;
}

const DistributionCursorSchema = new Schema<IDistributionCursorDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    scopeKey: { type: String, required: true },
    lastEmployeeId: { type: String, default: "" },
    lastTeamId: { type: String, default: "" },
  },
  { timestamps: true }
);

DistributionCursorSchema.index(
  { organisationId: 1, scopeKey: 1 },
  { unique: true }
);

if (mongoose.models && mongoose.models.DistributionCursor) {
  delete (mongoose.models as Record<string, unknown>).DistributionCursor;
}

export const DistributionCursorModel: Model<IDistributionCursorDocument> =
  (mongoose.models
    .DistributionCursor as Model<IDistributionCursorDocument>) ||
  mongoose.model<IDistributionCursorDocument>(
    "DistributionCursor",
    DistributionCursorSchema
  );
