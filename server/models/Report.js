import mongoose from "mongoose";
import {
  MODERATION_ACTIONS,
  REPORT_REASONS,
  REPORT_RESOLUTIONS,
  REPORT_STATUSES,
  REPORT_TARGET_TYPES,
} from "../utils/constants.js";

const reportSnapshotSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, maxlength: 120, default: "" },
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    slug: { type: String, trim: true, default: "" },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    targetType: {
      type: String,
      enum: REPORT_TARGET_TYPES,
      required: true,
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    // Captured at report time so moderators still see context if the target is edited or deleted.
    snapshot: {
      type: reportSnapshotSchema,
      default: () => ({}),
    },
    reason: {
      type: String,
      enum: REPORT_REASONS,
      required: true,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    status: {
      type: String,
      enum: REPORT_STATUSES,
      default: "open",
    },
    resolution: {
      type: String,
      enum: REPORT_RESOLUTIONS,
      default: null,
    },
    actionTaken: {
      type: String,
      enum: MODERATION_ACTIONS,
      default: null,
    },
    resolutionNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

reportSchema.index({ status: 1, createdAt: -1 });
reportSchema.index({ targetType: 1, targetId: 1, status: 1 });

// Partial unique index enforces at most ONE open report per person per target.
// Application code ALSO catches duplicate-key error 11000 so two simultaneous
// double-clicks return a clean 409 message instead of a 500 server error.
reportSchema.index(
  { reporter: 1, targetType: 1, targetId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "open" },
  }
);

const Report = mongoose.model("Report", reportSchema);

export default Report;
