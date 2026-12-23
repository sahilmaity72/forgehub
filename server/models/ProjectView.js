import mongoose from "mongoose";

// Deduplicated daily view log: at most one counted view per user per UTC day
// per project, preventing refresh spam from inflating trending rankings.
const projectViewSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // YYYY-MM-DD in UTC
    dayKey: {
      type: String,
      required: true,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

projectViewSchema.index({ project: 1, user: 1, dayKey: 1 }, { unique: true });
projectViewSchema.index({ project: 1, createdAt: -1 });
// Automatically purge view records older than 30 days.
projectViewSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

const ProjectView = mongoose.model("ProjectView", projectViewSchema);

export default ProjectView;
