import mongoose from "mongoose";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  isTaskOverdue,
} from "../utils/constants.js";

const taskSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 100,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    status: {
      type: String,
      enum: TASK_STATUSES,
      default: "todo",
    },
    priority: {
      type: String,
      enum: TASK_PRIORITIES,
      default: "medium",
    },
    assignee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Date-only value stored as UTC midnight so timezones never shift the day.
    dueDate: {
      type: Date,
      default: null,
    },
    position: {
      type: Number,
      required: true,
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

taskSchema.virtual("isOverdue").get(function () {
  return isTaskOverdue(this.dueDate, this.status);
});

taskSchema.index({ project: 1, status: 1, position: 1 });
taskSchema.index({ project: 1, assignee: 1 });
taskSchema.index({ assignee: 1, status: 1, dueDate: 1 });

const Task = mongoose.model("Task", taskSchema);

export default Task;
