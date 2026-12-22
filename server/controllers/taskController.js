import Task from "../models/Task.js";
import {
  STATUS_ORDER,
  TASK_PRIORITIES,
  getTodayUtcMidnight,
} from "../utils/constants.js";
import {
  isValidObjectIdString,
  validateMoveInput,
  validateTaskInput,
} from "../utils/taskValidators.js";
import {
  computeTaskStats,
  isProjectMember,
  moveTaskInColumn,
  nextColumnPosition,
  withOverdue,
} from "../services/taskService.js";

const MAX_TASKS_PER_PROJECT = 300;

export const createTask = async (req, res) => {
  try {
    const { updates, error } = validateTaskInput(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    if (updates.assignee && !isProjectMember(req.project, updates.assignee)) {
      return res
        .status(400)
        .json({ message: "Assignee must be a current project member" });
    }

    const total = await Task.countDocuments({ project: req.project._id });
    if (total >= MAX_TASKS_PER_PROJECT) {
      return res
        .status(409)
        .json({ message: "Project has reached the maximum of 300 tasks" });
    }

    const status = updates.status || "todo";
    const position = await nextColumnPosition(req.project._id, status);

    const task = await Task.create({
      ...updates,
      status,
      project: req.project._id,
      createdBy: req.user._id,
      position,
      completedAt: status === "completed" ? new Date() : null,
    });

    await task.populate("assignee", "name avatar");
    await task.populate("createdBy", "name");

    // Phase 10: notify the assignee here
    return res.status(201).json(task);
  } catch (error) {
    console.error("Create task error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const listTasks = async (req, res) => {
  try {
    const filter = { project: req.project._id };

    if (typeof req.query.assignee === "string") {
      if (req.query.assignee === "me") {
        filter.assignee = req.user._id;
      } else if (isValidObjectIdString(req.query.assignee)) {
        filter.assignee = req.query.assignee;
      }
    }

    if (
      typeof req.query.priority === "string" &&
      TASK_PRIORITIES.includes(req.query.priority)
    ) {
      filter.priority = req.query.priority;
    }

    if (req.query.overdue === "true") {
      filter.status = { $ne: "completed" };
      filter.dueDate = { $ne: null, $lt: getTodayUtcMidnight() };
    }

    const docs = await Task.find(filter)
      .sort({ position: 1 })
      .populate("assignee", "name avatar")
      .populate("createdBy", "name")
      .lean();

    // Sort by canonical column order (todo -> in-progress -> completed), then position.
    const tasks = docs
      .sort((a, b) => {
        const colDiff = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
        return colDiff !== 0 ? colDiff : a.position - b.position;
      })
      .map(withOverdue);

    return res.status(200).json({ tasks });
  } catch (error) {
    console.error("List tasks error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getTaskStats = async (req, res) => {
  try {
    const stats = await computeTaskStats(req.project._id);
    return res.status(200).json(stats);
  } catch (error) {
    console.error("Get task stats error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const updateTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!isValidObjectIdString(taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    // Always scope lookup by BOTH _id and project to prevent IDOR across projects.
    // Returning 404 (not 403) avoids confirming whether the task exists elsewhere.
    const task = await Task.findOne({ _id: taskId, project: req.project._id });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const { updates, error } = validateTaskInput(req.body ?? {}, { isPartial: true });
    if (error) return res.status(400).json({ message: error });

    if (updates.assignee && !isProjectMember(req.project, updates.assignee)) {
      return res
        .status(400)
        .json({ message: "Assignee must be a current project member" });
    }

    const previousAssignee = task.assignee ? String(task.assignee) : null;
    const statusChanged = updates.status && updates.status !== task.status;

    if (statusChanged) {
      task.position = await nextColumnPosition(req.project._id, updates.status);
      if (updates.status === "completed") task.completedAt = new Date();
      else if (task.status === "completed") task.completedAt = null;
    }

    Object.assign(task, updates);
    await task.save();
    await task.populate("assignee", "name avatar");
    await task.populate("createdBy", "name");

    if (updates.assignee && String(updates.assignee) !== previousAssignee) {
      // Phase 10: notify the assignee here
    }

    return res.status(200).json(task);
  } catch (error) {
    console.error("Update task error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const moveTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!isValidObjectIdString(taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    // Filter by both task ID and project ID to prevent cross-project IDOR.
    const task = await Task.findOne({ _id: taskId, project: req.project._id });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const { updates, error } = validateMoveInput(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    const columnOrder = await moveTaskInColumn(task, updates.status, updates.index);
    await task.populate("assignee", "name avatar");
    await task.populate("createdBy", "name");

    return res.status(200).json({ task, columnOrder });
  } catch (error) {
    console.error("Move task error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const { taskId } = req.params;
    if (!isValidObjectIdString(taskId)) {
      return res.status(400).json({ message: "Invalid task ID" });
    }

    // Filter by both task ID and project ID to prevent cross-project IDOR.
    const task = await Task.findOne({ _id: taskId, project: req.project._id });
    if (!task) return res.status(404).json({ message: "Task not found" });

    const isOwner = req.project.owner.equals(req.user._id);
    const isCreator = task.createdBy.equals(req.user._id);
    if (!isOwner && !isCreator) {
      return res
        .status(403)
        .json({ message: "Only the project owner or task creator can delete this task" });
    }

    await task.deleteOne();
    return res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    console.error("Delete task error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};

export const getMyTasks = async (req, res) => {
  try {
    // Phase 10: deadline reminders
    const docs = await Task.aggregate([
      {
        $match: {
          assignee: req.user._id,
          status: { $ne: "completed" },
        },
      },
      {
        $addFields: {
          hasDueDate: { $cond: [{ $ne: ["$dueDate", null] }, 0, 1] },
          priorityRank: {
            $switch: {
              branches: [
                { case: { $eq: ["$priority", "high"] }, then: 0 },
                { case: { $eq: ["$priority", "medium"] }, then: 1 },
              ],
              default: 2,
            },
          },
        },
      },
      { $sort: { hasDueDate: 1, dueDate: 1, priorityRank: 1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: "projects",
          localField: "project",
          foreignField: "_id",
          as: "project",
          pipeline: [{ $project: { name: 1 } }],
        },
      },
      { $unwind: { path: "$project", preserveNullAndEmptyArrays: true } },
      { $project: { hasDueDate: 0, priorityRank: 0 } },
    ]);

    return res.status(200).json({ tasks: docs.map(withOverdue) });
  } catch (error) {
    console.error("Get my tasks error:", error.message);
    return res.status(500).json({ message: "Server error" });
  }
};
