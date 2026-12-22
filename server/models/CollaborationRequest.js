import mongoose from "mongoose";
import { TEAM_ROLES } from "./Project.js";

const REQUEST_STATUSES = ["pending", "accepted", "rejected", "withdrawn"];

const collaborationRequestSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    message: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    preferredRole: {
      type: String,
      enum: TEAM_ROLES,
      default: "other",
    },
    status: {
      type: String,
      enum: REQUEST_STATUSES,
      default: "pending",
    },
    decidedAt: {
      type: Date,
    },
    decisionNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Database-level guard: at most ONE pending request per (project, applicant).
// Rejected or withdrawn requests do NOT block a later re-application.
collaborationRequestSchema.index(
  { project: 1, applicant: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  }
);

collaborationRequestSchema.index({ project: 1, status: 1, createdAt: -1 });
// Supports latest-request lookups and 3-request cap counts per (project, applicant).
collaborationRequestSchema.index({ project: 1, applicant: 1, createdAt: -1 });
collaborationRequestSchema.index({ applicant: 1, createdAt: -1 });

const CollaborationRequest = mongoose.model(
  "CollaborationRequest",
  collaborationRequestSchema
);

export default CollaborationRequest;
