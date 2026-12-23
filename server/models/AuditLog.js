import mongoose from "mongoose";
import { AUDIT_ACTIONS } from "../utils/constants.js";

// APPEND-ONLY BY DESIGN:
// No update or delete endpoint or service exists anywhere for AuditLog.
// Every moderation action and CLI role change leaves an immutable trail.
const auditLogSchema = new mongoose.Schema(
  {
    // Null when the change came from a CLI script (e.g. scripts/makeAdmin.js).
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    action: {
      type: String,
      enum: AUDIT_ACTIONS,
      required: true,
    },
    targetType: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "",
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    ip: {
      type: String,
      maxlength: 64,
      default: "",
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ actor: 1, createdAt: -1 });
auditLogSchema.index({ action: 1, createdAt: -1 });

const AuditLog = mongoose.model("AuditLog", auditLogSchema);

export default AuditLog;
