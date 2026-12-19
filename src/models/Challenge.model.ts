import mongoose, { Schema, Document, Model } from "mongoose";

export interface IChallengeDocument extends Document {
  organisationId?: string;
  title: string;
  target: number;
  startDate: Date;
  endDate: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ChallengeSchema = new Schema<IChallengeDocument>(
  {
    organisationId: { type: String, index: true },
    title: { type: String, required: true, trim: true },
    target: { type: Number, required: true, min: 1 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development" && mongoose.models.Challenge) {
  delete mongoose.models.Challenge;
}

export const ChallengeModel: Model<IChallengeDocument> =
  mongoose.models.Challenge ||
  mongoose.model<IChallengeDocument>("Challenge", ChallengeSchema);
