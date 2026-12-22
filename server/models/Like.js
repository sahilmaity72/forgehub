import mongoose from "mongoose";

const likeSchema = new mongoose.Schema(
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

likeSchema.index({ showcase: 1, user: 1 }, { unique: true });
likeSchema.index({ user: 1, _id: -1 });

const Like = mongoose.model("Like", likeSchema);

export default Like;
