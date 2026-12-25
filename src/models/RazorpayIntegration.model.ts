import mongoose, { Schema, Document, Model } from "mongoose";

export interface IRazorpayIntegrationDocument extends Document {
  organisationId: string;
  label: string;
  keyId: string;
  keySecretEncrypted: string;
  keySecretHash: string;
  keySecretMasked: string;
  webhookSecretEncrypted?: string;
  webhookSecretHash?: string;
  hasWebhookSecret: boolean;
  assignedMemberIds: string[];
  isActive: boolean;
  createdBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RazorpayIntegrationSchema = new Schema<IRazorpayIntegrationDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    label: { type: String, required: true, trim: true },
    keyId: { type: String, required: true, trim: true },
    keySecretEncrypted: { type: String, required: true },
    keySecretHash: { type: String, required: true },
    keySecretMasked: { type: String, required: true },
    webhookSecretEncrypted: { type: String, default: "" },
    webhookSecretHash: { type: String, default: "" },
    hasWebhookSecret: { type: Boolean, default: false },
    assignedMemberIds: { type: [String], default: [], index: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: String, default: "" },
  },
  {
    timestamps: true,
  }
);

if (mongoose.models && mongoose.models.RazorpayIntegration) {
  delete (mongoose.models as Record<string, unknown>).RazorpayIntegration;
}

export const RazorpayIntegrationModel: Model<IRazorpayIntegrationDocument> =
  (mongoose.models.RazorpayIntegration as Model<IRazorpayIntegrationDocument>) ||
  mongoose.model<IRazorpayIntegrationDocument>(
    "RazorpayIntegration",
    RazorpayIntegrationSchema
  );
