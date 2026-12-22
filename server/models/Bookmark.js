import mongoose from "mongoose";

const bookmarkSchema = new mongoose.Schema(
  {
    showcase: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Showcase",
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

bookmarkSchema.index({ showcase: 1, user: 1 }, { unique: true });
bookmarkSchema.index({ user: 1, _id: -1 });

const Bookmark = mongoose.model("Bookmark", bookmarkSchema);

export default Bookmark;
