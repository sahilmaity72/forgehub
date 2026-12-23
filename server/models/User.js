import mongoose from "mongoose";
import { PROJECT_CATEGORIES } from "../utils/constants.js";
import {
  REMOTE_PREFERENCES,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from "../utils/accountValidators.js";

const skillDetailSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, lowercase: true, maxlength: 30 },
    category: { type: String, enum: SKILL_CATEGORIES, default: "other" },
    level: { type: String, enum: SKILL_LEVELS, default: "intermediate" },
    years: { type: Number, min: 0, max: 50, default: null },
  },
  { _id: false }
);

const privacySchema = new mongoose.Schema(
  {
    showLocation: { type: Boolean, default: true },
    showSocials: { type: Boolean, default: true },
    showProjects: { type: Boolean, default: true },
    showGithub: { type: Boolean, default: true },
    isDiscoverable: { type: Boolean, default: true },
  },
  { _id: false }
);

// Explicit opt-in collaboration preferences: default false so ForgeHub never
// assumes a developer is open to collaboration just because an account exists.
const collabPreferencesSchema = new mongoose.Schema(
  {
    openToCollab: { type: Boolean, default: false },
    lookingForTeammates: { type: Boolean, default: false },
    shortTerm: { type: Boolean, default: false },
    longTerm: { type: Boolean, default: false },
    openSource: { type: Boolean, default: false },
  },
  { _id: false }
);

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

    // Optional & sparse unique so existing users without a username keep working.
    username: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
    },

    emailVerified: {
      type: Boolean,
      default: false,
    },

    emailVerificationTokenHash: {
      type: String,
      select: false,
      default: undefined,
    },

    emailVerificationExpiresAt: {
      type: Date,
      select: false,
      default: undefined,
    },

    passwordResetTokenHash: {
      type: String,
      select: false,
      default: undefined,
    },

    passwordResetExpiresAt: {
      type: Date,
      select: false,
      default: undefined,
    },

    // Incrementing tokenVersion immediately invalidates all previously issued JWTs.
    tokenVersion: {
      type: Number,
      default: 0,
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

    banner: {
      type: String,
      default: "",
    },

    headline: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "",
    },

    location: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    portfolioUrl: {
      type: String,
      trim: true,
      default: "",
    },

    linkedinUrl: {
      type: String,
      trim: true,
      default: "",
    },

    leetcodeUsername: {
      type: String,
      trim: true,
      default: "",
    },

    currentRole: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },

    // Lowercased so Phase 5 skill/interest matching compares consistently.
    skills: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },

    skillDetails: {
      type: [skillDetailSchema],
      default: [],
    },

    preferredRoles: {
      type: [{ type: String, trim: true, lowercase: true }],
      default: [],
    },

    preferredCategories: {
      type: [{ type: String, enum: PROJECT_CATEGORIES }],
      default: [],
    },

    preferredTeamSize: {
      type: Number,
      min: 2,
      max: 20,
      default: null,
    },

    remotePreference: {
      type: String,
      enum: [...REMOTE_PREFERENCES, ""],
      default: "",
    },

    weeklyHours: {
      type: Number,
      min: 1,
      max: 80,
      default: null,
    },

    pinnedRepos: {
      type: [{ type: String, trim: true }],
      default: [],
    },

    privacy: {
      type: privacySchema,
      default: () => ({}),
    },

    collabPreferences: {
      type: collabPreferencesSchema,
      default: () => ({}),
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
userSchema.index({ status: 1, "privacy.isDiscoverable": 1, experienceLevel: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ lastActiveAt: -1 });

const User = mongoose.model("User", userSchema);

export default User;
