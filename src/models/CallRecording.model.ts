import mongoose, { Schema, Document, Model } from "mongoose";

export interface ICallRecordingDocument extends Document {
  leadId: string;
  organisationId?: string;
  mimeType: string;
  size: number;
  durationSec?: number;
  data: Buffer;
  uploadedBy?: string;
  createdAt: Date;
}

const CallRecordingSchema = new Schema<ICallRecordingDocument>(
  {
    leadId: { type: String, required: true, index: true },
    organisationId: { type: String, index: true },
    mimeType: { type: String, required: true, default: "audio/webm" },
    size: { type: Number, required: true },
    durationSec: { type: Number },
    data: { type: Buffer, required: true },
    uploadedBy: { type: String },
  },
  { timestamps: true }
);

if (process.env.NODE_ENV === "development" && mongoose.models.CallRecording) {
  delete mongoose.models.CallRecording;
}

export const CallRecordingModel: Model<ICallRecordingDocument> =
  mongoose.models.CallRecording ||
  mongoose.model<ICallRecordingDocument>("CallRecording", CallRecordingSchema);
