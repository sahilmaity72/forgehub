import mongoose from "mongoose";
import { NOTIFICATION_TYPES } from "../utils/notificationTypes.js";
import { isSafeInternalLink } from "../utils/notificationBuilders.js";

const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1000;

const notificationSchema = new mongoose.Schema(
  {
    recipient: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: NOTIFICATION_TYPES,
      required: true,
    },
    title: {
      type: String,
      required: true,
      maxlength: 120,
    },
    body: {
      type: String,
      maxlength: 300,
      default: "",
    },
    link: {
      type: String,
      required: true,
      maxlength: 300,
      validate: {
        validator: isSafeInternalLink,
        message: "link must be a safe internal path",
      },
    },
    actor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    readAt: {
      type: Date,
      default: null,
    },
    // Undefined (NOT null) by default so documents without a dedupeKey are skipped
    // by the partial unique index below.
    dedupeKey: {
      type: String,
      default: undefined,
    },
    expiresAt: {
      type: Date,
      required: true,
      default: () => new Date(Date.now() + NINETY_DAYS_MS),
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, _id: -1 });
notificationSchema.index({ recipient: 1, readAt: 1 });
notificationSchema.index({ recipient: 1, project: 1 });

// Partial unique index using { dedupeKey: { $type: "string" } }:
// Using `$type: "string"` instead of `{ readAt: null }` ensures that once a
// deadline or request notification is marked READ, a re-run of the job still
// won't create a duplicate. Meanwhile, notifications without a dedupeKey (or
// cleared chat:unread rows whose dedupeKey is $unset on read) are excluded.
notificationSchema.index(
  { recipient: 1, dedupeKey: 1 },
  {
    unique: true,
    partialFilterExpression: { dedupeKey: { $type: "string" } },
  }
);

// MongoDB's TTL monitor sweeps roughly once per minute, so application code
// never trusts deletion timing for correctness.
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const Notification = mongoose.model("Notification", notificationSchema);

export default Notification;
