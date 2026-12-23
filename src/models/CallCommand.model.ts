import mongoose, { Schema, Document, Model } from "mongoose";

export type CallCommandStatus = "pending" | "dialing" | "completed" | "cancelled";
export type CallCommandOutcome =
  | "ringing_no_answer"
  | "busy"
  | "answered"
  | "unknown";

export interface ICallCommandDocument extends Document {
  userEmail: string;
  organisationId?: string;
  leadId: string;
  phone: string;
  restaurantName?: string;
  status: CallCommandStatus;
  outcome?: CallCommandOutcome;
  durationSec?: number;
  ringingDurationSec?: number;
  recordingUrl?: string;
  createdAt: Date;
  updatedAt: Date;
}

const CallCommandSchema = new Schema<ICallCommandDocument>(
  {
    userEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    organisationId: { type: String },
    leadId: { type: String, required: true },
    phone: { type: String, required: true },
    restaurantName: { type: String },
    status: {
      type: String,
      enum: ["pending", "dialing", "completed", "cancelled"],
      default: "pending",
      index: true,
    },
    outcome: {
      type: String,
      enum: ["ringing_no_answer", "busy", "answered", "unknown"],
    },
    durationSec: { type: Number },
    ringingDurationSec: { type: Number },
    recordingUrl: { type: String },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV === "development" && mongoose.models.CallCommand) {
  delete mongoose.models.CallCommand;
}

export const CallCommandModel: Model<ICallCommandDocument> =
  mongoose.models.CallCommand ||
  mongoose.model<ICallCommandDocument>("CallCommand", CallCommandSchema);
