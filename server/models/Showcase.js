import mongoose from "mongoose";
import { PROJECT_CATEGORIES, SHOWCASE_STATUSES } from "../utils/constants.js";
import { isValidSlug } from "../utils/slug.js";

const screenshotSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, required: true },
  width: { type: Number, default: null },
  height: { type: Number, default: null },
  alt: { type: String, trim: true, maxlength: 150, default: "" },
  caption: { type: String, trim: true, maxlength: 200, default: "" },
});

const showcaseSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      unique: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Immutable after creation so shared public URLs never break when a title is edited.
    slug: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      validate: {
        validator: isValidSlug,
        message: "Invalid showcase slug",
      },
    },
    title: { type: String, trim: true, maxlength: 80, default: "" },
    tagline: { type: String, trim: true, maxlength: 120, default: "" },
    description: { type: String, trim: true, maxlength: 3000, default: "" },
    category: { type: String, enum: PROJECT_CATEGORIES, default: "other" },
    techStack: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },
    liveLink: { type: String, trim: true, default: "" },
    screenshots: {
      type: [screenshotSchema],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 6,
        message: "A showcase can have at most 6 screenshots",
      },
    },
    status: {
      type: String,
      enum: SHOWCASE_STATUSES,
      default: "draft",
    },
    publishedAt: { type: Date, default: null },
    likeCount: { type: Number, default: 0, min: 0 },
    // Phase 12: admin hides or features a showcase here.
    featured: { type: Boolean, default: false },
    hiddenReason: { type: String, maxlength: 200, default: "" },
    hiddenBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    hiddenAt: { type: Date, default: null },
    statusBeforeHide: {
      type: String,
      enum: ["draft", "published"],
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

showcaseSchema.index({ status: 1, publishedAt: -1 });
showcaseSchema.index({ status: 1, likeCount: -1, _id: -1 });
showcaseSchema.index({ status: 1, category: 1, publishedAt: -1 });
showcaseSchema.index({ status: 1, featured: 1, publishedAt: -1 });
showcaseSchema.index({ title: "text", tagline: "text", techStack: "text" });

const Showcase = mongoose.model("Showcase", showcaseSchema);

export default Showcase;
