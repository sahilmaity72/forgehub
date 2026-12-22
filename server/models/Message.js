import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    // Client-generated UUID so retries or double-emits never create duplicate rows.
    clientId: {
      type: String,
      required: true,
      trim: true,
      minlength: 8,
      maxlength: 64,
    },
  },
  {
    timestamps: true,
  }
);

// Fast reverse-chronological history pagination inside one project.
messageSchema.index({ project: 1, _id: -1 });

// Database-level idempotency: same sender + same clientId in a project = ONE row.
messageSchema.index(
  { project: 1, sender: 1, clientId: 1 },
  { unique: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
