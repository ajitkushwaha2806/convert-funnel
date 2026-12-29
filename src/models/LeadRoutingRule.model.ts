import mongoose, { Schema, Document, Model } from "mongoose";

export type RoutingMode = "primary" | "priority" | "weighted";

export interface ILeadRoutingRuleDocument extends Document {
  organisationId: string;
  godownId: string;
  sourceId?: string;
  teamId: string;
  mode: RoutingMode;
  priority: number;
  weight: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LeadRoutingRuleSchema = new Schema<ILeadRoutingRuleDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    godownId: { type: String, default: "", index: true },
    sourceId: { type: String, default: "", index: true },
    teamId: { type: String, required: true, index: true },
    mode: {
      type: String,
      enum: ["primary", "priority", "weighted"],
      default: "priority",
    },
    priority: { type: Number, default: 1, min: 1 },
    weight: { type: Number, default: 100, min: 1, max: 100 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

LeadRoutingRuleSchema.index(
  { organisationId: 1, godownId: 1, teamId: 1 },
  {
    unique: true,
    partialFilterExpression: { godownId: { $type: "string", $gt: "" } },
  }
);

if (mongoose.models && mongoose.models.LeadRoutingRule) {
  delete (mongoose.models as Record<string, unknown>).LeadRoutingRule;
}

export const LeadRoutingRuleModel: Model<ILeadRoutingRuleDocument> =
  (mongoose.models.LeadRoutingRule as Model<ILeadRoutingRuleDocument>) ||
  mongoose.model<ILeadRoutingRuleDocument>(
    "LeadRoutingRule",
    LeadRoutingRuleSchema
  );
