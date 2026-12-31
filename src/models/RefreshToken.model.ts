import mongoose, { Document, Schema } from "mongoose";

export interface IRefreshToken extends Document {
  userId: string;
  tokenHash: string;
  familyId: string;
  deviceName: string;
  lastActiveAt: Date;
  expiresAt: Date;
  revokedAt?: Date | null;
  replacedByHash?: string | null;
  userAgent?: string;
  ipAddress?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RefreshTokenSchema = new Schema<IRefreshToken>(
  {
    userId: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true, index: true },
    familyId: { type: String, required: true, index: true },
    deviceName: { type: String, default: "Unknown Device" },
    lastActiveAt: { type: Date, default: () => new Date() },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    revokedAt: { type: Date, default: null },
    replacedByHash: { type: String, default: null },
    userAgent: { type: String, default: "" },
    ipAddress: { type: String, default: "" },
  },
  { timestamps: true }
);

RefreshTokenSchema.index({ userId: 1, revokedAt: 1, expiresAt: 1 });

export const RefreshTokenModel =
  mongoose.models.RefreshToken ||
  mongoose.model<IRefreshToken>("RefreshToken", RefreshTokenSchema);
