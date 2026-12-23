import mongoose from "mongoose";

const CATEGORIES = [
  "web",
  "mobile",
  "ai-ml",
  "game",
  "data",
  "devtools",
  "iot",
  "other",
];
const DIFFICULTIES = ["beginner", "intermediate", "advanced"];
const STATUSES = ["recruiting", "in-progress", "completed"];

export const TEAM_ROLES = [
  "frontend",
  "backend",
  "fullstack",
  "ui-ux",
  "ml",
  "devops",
  "mobile",
  "qa",
  "other",
];

const memberRoleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: TEAM_ROLES,
      default: "other",
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    hideFromShowcase: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false }
);

const openPositionSchema = new mongoose.Schema(
  {
    role: {
      type: String,
      enum: TEAM_ROLES,
      required: true,
    },
    count: {
      type: Number,
      default: 1,
      min: 1,
      max: 20,
      validate: {
        validator: Number.isInteger,
        message: "position count must be an integer",
      },
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 80,
    },
    // Optional sparse unique slug so legacy projects without slugs keep working.
    slug: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 160,
      default: "",
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 2000,
    },
    goals: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    expectedOutcomes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    openPositions: {
      type: [openPositionSchema],
      default: [],
    },
    // Legacy documents lacking these fields are treated as published & public
    // via query filters ({ isPublished: { $ne: false }, visibility: { $ne: "private" } }).
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
    isPublished: {
      type: Boolean,
      default: true,
    },
    bookmarkCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    viewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    lastActivityAt: {
      type: Date,
      default: Date.now,
    },
    category: {
      type: String,
      required: true,
      enum: CATEGORIES,
    },
    // Lowercased so Phase 5 skill matching compares consistently.
    requiredSkills: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },
    technologies: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },
    difficulty: {
      type: String,
      required: true,
      enum: DIFFICULTIES,
    },
    maxTeamSize: {
      type: Number,
      required: true,
      min: 2,
      max: 20,
      validate: {
        validator: Number.isInteger,
        message: "maxTeamSize must be an integer",
      },
    },
    status: {
      type: String,
      enum: STATUSES,
      default: "recruiting",
    },
    githubRepo: {
      type: String,
      trim: true,
      default: "",
    },
    githubRepoVerifiedAt: {
      type: Date,
      default: null,
    },
    liveLink: {
      type: String,
      trim: true,
      default: "",
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    members: {
      type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
      default: [],
    },
    // INVARIANT: every user ID in `members` has exactly one matching entry in
    // `memberRoles` (and vice versa). Only services/teamService.js (plus initial
    // project creation and the backfill migration) may change either array so
    // the two lists can never drift apart.
    memberRoles: {
      type: [memberRoleSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual field: computed on the fly, never stored out of sync in MongoDB.
projectSchema.virtual("memberCount").get(function () {
  return Array.isArray(this.members) ? this.members.length : 0;
});

projectSchema.virtual("availablePositions").get(function () {
  const count = Array.isArray(this.members) ? this.members.length : 0;
  return Math.max(0, (this.maxTeamSize || 0) - count);
});

// Keep existing text index definition unchanged to avoid IndexOptionsConflict
// on existing Atlas collections. Partial keyword search uses escaped regex.
projectSchema.index({ name: "text", description: "text" });
// Compound index also serves status-only queries via its left prefix.
projectSchema.index({ isPublished: 1, visibility: 1, status: 1, createdAt: -1 });
projectSchema.index({ status: 1, createdAt: -1 });
projectSchema.index({ bookmarkCount: -1, createdAt: -1 });
projectSchema.index({ lastActivityAt: -1 });
projectSchema.index({ category: 1 });
projectSchema.index({ difficulty: 1 });
projectSchema.index({ owner: 1 });
projectSchema.index({ members: 1 });
projectSchema.index({ requiredSkills: 1 });
projectSchema.index({ technologies: 1 });

const Project = mongoose.model("Project", projectSchema);

export default Project;
