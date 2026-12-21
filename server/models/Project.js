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

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 80,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 2000,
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

// Text index powers safe keyword search on name and description.
projectSchema.index({ name: "text", description: "text" });
projectSchema.index({ status: 1 });
projectSchema.index({ category: 1 });
projectSchema.index({ difficulty: 1 });
projectSchema.index({ owner: 1 });
projectSchema.index({ requiredSkills: 1 });

const Project = mongoose.model("Project", projectSchema);

export default Project;
