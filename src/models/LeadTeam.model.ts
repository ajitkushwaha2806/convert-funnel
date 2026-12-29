import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILeadTeamDocument extends Document {
  organisationId: string;
  name: string;
  description: string;
  teamLeaderId?: string;
  memberIds: string[];
  maxActiveLeads: number;
  allocationMode: "round_robin" | "weighted";
  priority: number;
  godownOrder: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const LeadTeamSchema = new Schema<ILeadTeamDocument>(
  {
    organisationId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: "" },
    teamLeaderId: { type: String, default: "" },
    memberIds: { type: [String], default: [], index: true },
    maxActiveLeads: { type: Number, default: 20, min: 1 },
    allocationMode: {
      type: String,
      enum: ["round_robin", "weighted"],
      default: "round_robin",
    },
    priority: { type: Number, default: 1, min: 1 },
    godownOrder: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

LeadTeamSchema.index({ organisationId: 1, name: 1 }, { unique: true });

if (mongoose.models && mongoose.models.LeadTeam) {
  delete (mongoose.models as Record<string, unknown>).LeadTeam;
}

export const LeadTeamModel: Model<ILeadTeamDocument> =
  (mongoose.models.LeadTeam as Model<ILeadTeamDocument>) ||
  mongoose.model<ILeadTeamDocument>("LeadTeam", LeadTeamSchema);
