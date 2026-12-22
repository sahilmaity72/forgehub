import mongoose from "mongoose";

const githubCacheSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    kind: {
      type: String,
      required: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    etag: {
      type: String,
      default: null,
    },
    status: {
      type: Number,
      enum: [200, 404],
      required: true,
    },
    fetchedAt: {
      type: Date,
      required: true,
    },
    freshUntil: {
      type: Date,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: false,
  }
);

// MongoDB TTL index: automatically deletes a document once `expiresAt` passes
// (expireAfterSeconds: 0 means "expire at the exact timestamp stored in the field").
// Because MongoDB's background sweep runs roughly once per minute, our code STILL
// checks `freshUntil` and `expiresAt` explicitly instead of trusting deletion timing.
githubCacheSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

const GithubCache = mongoose.model("GithubCache", githubCacheSchema);

export default GithubCache;
