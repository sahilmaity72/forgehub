import mongoose from "mongoose";

const previousProjectSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
    link: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    password: {
      type: String,
      required: true,
      minlength: 6,
      select: false,
    },

    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },

    status: {
      type: String,
      enum: ["active", "suspended"],
      default: "active",
    },

    suspendedReason: {
      type: String,
      trim: true,
      maxlength: 200,
      default: "",
    },

    suspendedAt: {
      type: Date,
      default: null,
    },

    suspendedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    lastActiveAt: {
      type: Date,
      default: null,
    },

    bio: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },

    avatar: {
      type: String,
      default: "",
    },

    // Lowercased so Phase 5 skill/interest matching compares consistently.
    skills: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },

    interests: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },

    experienceLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },

    availability: {
      type: String,
      enum: ["available", "limited", "unavailable"],
      default: "available",
    },

    githubUsername: {
      type: String,
      trim: true,
      default: "",
    },

    // Timestamp when ForgeHub confirmed this GitHub username exists (does NOT prove ownership).
    githubLinkedAt: {
      type: Date,
      default: null,
    },

    notificationPrefs: {
      requests: { type: Boolean, default: true },
      team: { type: Boolean, default: true },
      tasks: { type: Boolean, default: true },
      deadlines: { type: Boolean, default: true },
      chat: { type: Boolean, default: true },
    },

    previousProjects: {
      type: [previousProjectSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

userSchema.index({ role: 1, status: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ lastActiveAt: -1 });

const User = mongoose.model("User", userSchema);

export default User;
