import Task from "../models/Task.js";
import Project from "../models/Project.js";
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
import { emitToProject } from "../services/realtime.js";
import { EVENTS } from "../sockets/events.js";
import { notifyAsync } from "../services/notificationService.js";
import { dedupeKeys, toHourBucket } from "../utils/dedupeKeys.js";

const MAX_TASKS_PER_PROJECT = 300;

export const createTask = async (req, res, next) => {
  try {
    const { updates, error } = validateTaskInput(req.body ?? {});
    if (error) return res.status(400).json({ message: error });

    if (updates.assignee) {
      // Check against fresh DB state so a concurrently removed member cannot be assigned.
      const stillMember =
        isProjectMember(req.project, updates.assignee) &&
        (await Project.exists({
          _id: req.project._id,
          $or: [{ owner: updates.assignee }, { members: updates.assignee }],
        }));
      if (!stillMember) {
        return res
          .status(400)
          .json({ message: "Assignee must be a current project member" });
      }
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

    if (updates.assignee) {
      notifyAsync({
        recipients: [updates.assignee],
        type: "task:assigned",
        actorId: req.user._id,
        projectId: req.project._id,
        dedupeKey: dedupeKeys.assigned(task._id, updates.assignee, toHourBucket()),
        ctx: {
          actorName: req.user.name,
          projectId: String(req.project._id),
          projectName: req.project.name,
          taskId: String(task._id),
          taskTitle: task.title,
        },
      });
    }
    emitToProject(req.project._id, EVENTS.TASKS_CHANGED, {
      projectId: String(req.project._id),
      actorId: String(req.user._id),
    });
    return res.status(201).json(task);
  } catch (error) {
    return next(error);
  }
};

export const listTasks = async (req, res, next) => {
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
      .sort({ position: 1, _id: 1 })
      .populate("assignee", "name avatar")
      .populate("createdBy", "name")
      .lean();

    // Sort by canonical column order (todo -> in-progress -> completed), then position.
    const tasks = docs
      .sort((a, b) => {
        const colDiff = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
        if (colDiff !== 0) return colDiff;
        const posDiff = a.position - b.position;
        return posDiff !== 0 ? posDiff : String(a._id).localeCompare(String(b._id));
      })
      .map(withOverdue);

    return res.status(200).json({ tasks });
  } catch (error) {
    return next(error);
  }
};

export const getTaskStats = async (req, res, next) => {
  try {
    const stats = await computeTaskStats(req.project._id);
    return res.status(200).json(stats);
  } catch (error) {
    return next(error);
  }
};

export const updateTask = async (req, res, next) => {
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

    if (updates.assignee) {
      // Check against fresh DB state so a concurrently removed member cannot be assigned.
      const stillMember =
        isProjectMember(req.project, updates.assignee) &&
        (await Project.exists({
          _id: req.project._id,
          $or: [{ owner: updates.assignee }, { members: updates.assignee }],
        }));
      if (!stillMember) {
        return res
          .status(400)
          .json({ message: "Assignee must be a current project member" });
      }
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
      notifyAsync({
        recipients: [updates.assignee],
        type: "task:assigned",
        actorId: req.user._id,
        projectId: req.project._id,
        dedupeKey: dedupeKeys.assigned(task._id, updates.assignee, toHourBucket()),
        ctx: {
          actorName: req.user.name,
          projectId: String(req.project._id),
          projectName: req.project.name,
          taskId: String(task._id),
          taskTitle: task.title,
        },
      });
    }

    emitToProject(req.project._id, EVENTS.TASKS_CHANGED, {
      projectId: String(req.project._id),
      actorId: String(req.user._id),
    });

    return res.status(200).json(task);
  } catch (error) {
    return next(error);
  }
};

export const moveTask = async (req, res, next) => {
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

    emitToProject(req.project._id, EVENTS.TASKS_CHANGED, {
      projectId: String(req.project._id),
      actorId: String(req.user._id),
    });

    return res.status(200).json({ task, columnOrder });
  } catch (error) {
    return next(error);
  }
};

export const deleteTask = async (req, res, next) => {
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
    emitToProject(req.project._id, EVENTS.TASKS_CHANGED, {
      projectId: String(req.project._id),
      actorId: String(req.user._id),
    });
    return res.status(200).json({ message: "Task deleted" });
  } catch (error) {
    return next(error);
  }
};

export const getMyTasks = async (req, res, next) => {
  try {
    // Deadline reminders are handled asynchronously by jobs/deadlineJob.js.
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
    return next(error);
  }
};
