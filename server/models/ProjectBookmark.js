import mongoose from "mongoose";

// Dedicated bookmark collection for Projects (separate from Showcase Bookmark model)
// so Phase 11 showcase bookmarks keep working untouched.
const projectBookmarkSchema = new mongoose.Schema(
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
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Enforces one bookmark per user per project at the database level.
projectBookmarkSchema.index({ project: 1, user: 1 }, { unique: true });
projectBookmarkSchema.index({ user: 1, _id: -1 });
projectBookmarkSchema.index({ project: 1 });

const ProjectBookmark = mongoose.model("ProjectBookmark", projectBookmarkSchema);

export default ProjectBookmark;
