import mongoose, { Schema, Document, Model } from "mongoose";

export interface IOtpDocument extends Document {
  email: string;
  codeHash: string;
  purpose: "LOGIN" | "REGISTER" | "RESET_PASSWORD";
  used: boolean;
  attempts: number;
  expiresAt: Date;
  createdAt: Date;
}

const OtpSchema = new Schema<IOtpDocument>(
  {
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    codeHash: { type: String, required: true },
    purpose: {
      type: String,
      enum: ["LOGIN", "REGISTER", "RESET_PASSWORD"],
      required: true,
    },
    used: { type: Boolean, default: false },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development" && mongoose.models.Otp) {
  delete mongoose.models.Otp;
}

export const OtpModel: Model<IOtpDocument> =
  mongoose.models.Otp || mongoose.model<IOtpDocument>("Otp", OtpSchema);
