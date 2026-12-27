import mongoose, { Schema, Document, Model } from "mongoose";

export type EmployeeAvailabilityState = "ONLINE" | "BUSY" | "OFFLINE";

export interface IEmployeeDistributionConfigDocument extends Document {
  organisationId: string;
  memberId: string;
  allowedSourceIds: string[];
  maxActiveLeads: number;
  autoDistributionEnabled: boolean;
  availabilityStatus: EmployeeAvailabilityState;
  lastHeartbeatAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const EmployeeDistributionConfigSchema =
  new Schema<IEmployeeDistributionConfigDocument>(
    {
      organisationId: { type: String, required: true, index: true },
      memberId: { type: String, required: true, index: true },
      allowedSourceIds: { type: [String], default: [] },
      maxActiveLeads: { type: Number, default: 1, min: 1, max: 50 },
      autoDistributionEnabled: { type: Boolean, default: true },
      availabilityStatus: {
        type: String,
        enum: ["ONLINE", "BUSY", "OFFLINE"],
        default: "OFFLINE",
        index: true,
      },
      lastHeartbeatAt: { type: Date },
    },
    { timestamps: true }
  );

EmployeeDistributionConfigSchema.index(
  { organisationId: 1, memberId: 1 },
  { unique: true }
);

if (mongoose.models && mongoose.models.EmployeeDistributionConfig) {
  delete (mongoose.models as Record<string, unknown>)
    .EmployeeDistributionConfig;
}

export const EmployeeDistributionConfigModel: Model<IEmployeeDistributionConfigDocument> =
  (mongoose.models
    .EmployeeDistributionConfig as Model<IEmployeeDistributionConfigDocument>) ||
  mongoose.model<IEmployeeDistributionConfigDocument>(
    "EmployeeDistributionConfig",
    EmployeeDistributionConfigSchema
  );
