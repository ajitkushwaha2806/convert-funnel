import mongoose, { Schema, Document, Model } from "mongoose";
import {
  AssignedRep,
  LeadHistoryItem,
  LeadSource,
  LeadStatus,
  PaymentStatus,
  ServiceType,
} from "@/components/pages/leads/leads.types";

export interface ISalePaymentEntry {
  id: string;
  amount: number;
  paidAt: Date;
  note?: string;
}

export interface ISaleServiceItem {
  service: ServiceType;
  qty: number;
  completedQty: number;
}

export interface ILeadSaleCard {
  id: string;
  title: string;
  services: ServiceType[];
  completedServices?: ServiceType[];
  serviceItems?: ISaleServiceItem[];
  dealAmount: number;
  receivedAmount: number;
  pendingAmount: number;
  paymentStatus: PaymentStatus;
  customerStatus?: "active" | "completed" | "inactive" | "not_responding" | "dropped_off";
  customerStatusNote?: string;
  convertedAt?: Date;
  paymentDueDate?: Date;
  workDone: boolean;
  payments?: ISalePaymentEntry[];
}

export interface ILeadDocument extends Document {
  organisationId?: string;
  name: string;
  restaurantName: string;
  company?: string;
  email: string;
  phone: string;
  city: string;
  services: ServiceType[];
  status: LeadStatus;
  source: LeadSource;
  sourceId?: string;
  sourceCode?: string;
  assignedTeamId?: string;
  distributionState?: "waiting" | "assigned" | "processing" | "held" | "closed";
  returnedCount?: number;
  lastReturnedAt?: Date;
  lastReturnedById?: string;
  cooldownUntil?: Date;
  adSource?: string;
  sourceAccount?: string;
  zomatoUrl?: string;
  dealAmount: number;
  collectNowAmount?: number;
  paymentLinkId?: string;
  paymentLinkUrl?: string;
  paymentLinkStatus?: "created" | "partially_paid" | "paid" | "expired" | "cancelled" | "failed";
  paymentLinkAmount?: number;
  paymentLinkSentAt?: Date;
  paymentLinkSentBy?: { id?: string; name?: string; email?: string };
  paymentLinkAccountLabel?: string;
  receivedAmount: number;
  pendingAmount: number;
  paymentDueDate?: Date;
  paymentStatus: PaymentStatus;
  workDone: boolean;
  workDoneAt?: Date;
  completedServices?: ServiceType[];
  customerStatus?: "active" | "completed" | "inactive" | "not_responding" | "dropped_off";
  customerStatusNote?: string;
  convertedAt?: Date;
  sales?: ILeadSaleCard[];
  notInterestedReason?: string;
  notInterestedNotes?: string;
  customerBudget?: number;
  serviceCharge?: number;
  trustIssueReason?: string;
  trustIssueNotes?: string;
  notes?: string;
  score: number;
  assignedTo: AssignedRep;
  assignedAt?: Date;
  history: LeadHistoryItem[];
  createdAt: Date;
  updatedAt: Date;
}

const HistoryItemSchema = new Schema(
  {
    action: {
      type: String,
      required: true,
      enum: [
        "created",
        "status_change",
        "converted",
        "re_converted",
        "payment_received",
        "services_updated",
        "not_interested",
        "not_connected",
        "work_done",
        "assigned",
        "unassigned",
        "returned_to_godown",
        "note_added",
      ],
      default: "status_change",
    },
    fromStatus: { type: String },
    toStatus: { type: String },
    dealAmount: { type: Number },
    receivedAmount: { type: Number },
    pendingAmount: { type: Number },
    paymentDueDate: { type: Date },
    paymentStatus: { type: String },
    services: [{ type: String }],
    customerBudget: { type: Number },
    serviceCharge: { type: Number },
    trustIssueReason: { type: String },
    trustIssueNotes: { type: String },
    notes: { type: String },
    reason: { type: String },
    recordingUrl: { type: String },
    callDurationSec: { type: Number },
    ringingDurationSec: { type: Number },
    callOutcome: { type: String },
    changedBy: { type: String, default: "Staff" },
    changedById: { type: String },
    changedByEmail: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: true }
);

const SalePaymentEntrySchema = new Schema(
  {
    id: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
    paidAt: { type: Date, required: true },
    note: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const SaleServiceItemSchema = new Schema(
  {
    service: { type: String, required: true, trim: true },
    qty: { type: Number, default: 1, min: 1 },
    completedQty: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const SaleCardSchema = new Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    services: { type: [String], default: [] },
    completedServices: { type: [String], default: [] },
    serviceItems: { type: [SaleServiceItemSchema], default: [] },
    dealAmount: { type: Number, default: 0, min: 0 },
    receivedAmount: { type: Number, default: 0, min: 0 },
    pendingAmount: { type: Number, default: 0, min: 0 },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "partial", "paid"],
      default: "unpaid",
    },
    customerStatus: {
      type: String,
      enum: ["active", "completed", "inactive", "not_responding", "dropped_off"],
      default: "active",
    },
    customerStatusNote: { type: String, trim: true, default: "" },
    convertedAt: { type: Date },
    paymentDueDate: { type: Date },
    workDone: { type: Boolean, default: false },
    payments: { type: [SalePaymentEntrySchema], default: [] },
  },
  { _id: false }
);

const LeadSchema = new Schema<ILeadDocument>(
  {
    organisationId: { type: String, index: true },
    name: { type: String, required: true, trim: true },
    restaurantName: { type: String, required: true, trim: true, index: true },
    company: { type: String, trim: true },
    email: { type: String, trim: true, lowercase: true, default: "" },
    phone: { type: String, required: true, trim: true, index: true },
    city: { type: String, required: true, trim: true },
    services: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: [
        "new",
        "not_connected",
        "call_again",
        "in_discussion",
        "converted",
        "not_interested",
        "invalid_number",
      ],
      default: "new",
      index: true,
    },
    source: {
      type: String,
      trim: true,
      lowercase: true,
      default: "whatsapp",
    },
    sourceId: { type: String, trim: true, default: "" },
    sourceCode: { type: String, trim: true, lowercase: true, default: "" },
    assignedTeamId: { type: String, trim: true, default: "" },
    distributionState: {
      type: String,
      enum: ["waiting", "assigned", "processing", "held", "closed"],
      default: "waiting",
      index: true,
    },
    returnedCount: { type: Number, default: 0, min: 0 },
    lastReturnedAt: { type: Date },
    lastReturnedById: { type: String, default: "" },
    cooldownUntil: { type: Date, index: true },
    adSource: { type: String, trim: true, default: "" },
    sourceAccount: { type: String, trim: true, default: "" },
    zomatoUrl: { type: String, trim: true, default: "" },
    dealAmount: { type: Number, default: 0, min: 0 },
    collectNowAmount: { type: Number, default: 0, min: 0 },
    paymentLinkId: { type: String, trim: true, default: "" },
    paymentLinkUrl: { type: String, trim: true, default: "" },
    paymentLinkStatus: {
      type: String,
      enum: ["created", "partially_paid", "paid", "expired", "cancelled", "failed"],
    },
    paymentLinkAmount: { type: Number, default: 0, min: 0 },
    paymentLinkSentAt: { type: Date },
    paymentLinkSentBy: {
      id: { type: String, default: "" },
      name: { type: String, default: "" },
      email: { type: String, default: "" },
    },
    paymentLinkAccountLabel: { type: String, trim: true, default: "" },
    receivedAmount: { type: Number, default: 0, min: 0 },
    pendingAmount: { type: Number, default: 0, min: 0 },
    paymentDueDate: { type: Date },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "partial", "paid"],
      default: "unpaid",
    },
    workDone: { type: Boolean, default: false },
    workDoneAt: { type: Date },
    completedServices: { type: [String], default: [] },
    customerStatus: {
      type: String,
      enum: ["active", "completed", "inactive", "not_responding", "dropped_off"],
      default: "active",
    },
    customerStatusNote: { type: String, trim: true, default: "" },
    convertedAt: { type: Date },
    sales: { type: [SaleCardSchema], default: [] },
    notInterestedReason: { type: String },
    notInterestedNotes: { type: String },
    customerBudget: { type: Number, default: 0 },
    serviceCharge: { type: Number, default: 0 },
    trustIssueReason: { type: String },
    trustIssueNotes: { type: String },
    notes: { type: String },
    score: { type: Number, default: 50 },
    assignedTo: {
      id: { type: String, default: "" },
      name: { type: String, default: "Unassigned" },
      email: { type: String, default: "" },
      initials: { type: String, default: "" },
    },
    assignedAt: { type: Date },
    history: [HistoryItemSchema],
  },
  {
    timestamps: true,
  }
);

// Indexes for high-performance searching and filtering
LeadSchema.index({ restaurantName: "text", name: "text", city: "text", phone: "text" });

// Ensure fresh model is compiled if schema or enums change during development
if (mongoose.models && mongoose.models.Lead) {
  delete (mongoose.models as Record<string, unknown>).Lead;
}

export const LeadModel: Model<ILeadDocument> =
  (mongoose.models.Lead as Model<ILeadDocument>) ||
  mongoose.model<ILeadDocument>("Lead", LeadSchema);

