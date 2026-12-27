import mongoose, { Schema, Document, Model } from "mongoose";

export interface IUserDocument extends Document {
  name: string;
  email: string;
  avatar?: string;
  passwordHash: string;
  isVerified: boolean;
  autoAcceptCall?: boolean;
  preferredSimSlot?: number;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUserDocument>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    avatar: { type: String, trim: true, default: "" },
    passwordHash: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
    autoAcceptCall: { type: Boolean, default: false },
    preferredSimSlot: { type: Number, default: -1 },
  },
  {
    timestamps: true,
  }
);

if (process.env.NODE_ENV === "development" && mongoose.models.User) {
  delete mongoose.models.User;
}

export const UserModel: Model<IUserDocument> =
  mongoose.models.User || mongoose.model<IUserDocument>("User", UserSchema);
