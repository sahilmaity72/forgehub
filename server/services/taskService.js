import Task from "../models/Task.js";
import { getTodayUtcMidnight, isTaskOverdue } from "../utils/constants.js";
import {
  POSITION_GAP,
  needsRebalance,
  positionForIndex,
  rebalancedPositions,
} from "../utils/taskPosition.js";

export function withOverdue(doc) {
  return {
    ...doc,
    isOverdue: isTaskOverdue(doc.dueDate, doc.status),
  };
}

export function isProjectMember(project, userId) {
  const idStr = String(userId);
  if (String(project.owner) === idStr) return true;
  return (project.members || []).some((m) => String(m) === idStr);
}

export async function nextColumnPosition(projectId, status) {
  const last = await Task.findOne({ project: projectId, status })
    .sort({ position: -1 })
    .select("position")
    .lean();
  return last ? last.position + POSITION_GAP : POSITION_GAP;
}

export async function computeTaskStats(projectId) {
  const todayUtc = getTodayUtcMidnight();

  const [facetResult] = await Task.aggregate([
    { $match: { project: projectId } },
    {
      $facet: {
        statusCounts: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        overdueCount: [
          {
            $match: {
              status: { $ne: "completed" },
              dueDate: { $ne: null, $lt: todayUtc },
            },
          },
          { $count: "count" },
        ],
        byAssignee: [
          {
            $match: {
              status: { $ne: "completed" },
              assignee: { $ne: null },
            },
          },
          { $group: { _id: "$assignee", open: { $sum: 1 } } },
          { $sort: { open: -1 } },
          {
            $lookup: {
              from: "users",
              localField: "_id",
              foreignField: "_id",
              as: "user",
              pipeline: [{ $project: { name: 1, avatar: 1 } }],
            },
          },
          { $unwind: "$user" },
          { $project: { _id: 0, user: 1, open: 1 } },
        ],
      },
    },
  ]);

  const counts = { todo: 0, "in-progress": 0, completed: 0 };
  for (const row of facetResult?.statusCounts || []) {
    if (row._id in counts) counts[row._id] = row.count;
  }

  return {
    todo: counts.todo,
    inProgress: counts["in-progress"],
    completed: counts.completed,
    total: counts.todo + counts["in-progress"] + counts.completed,
    overdue: facetResult?.overdueCount?.[0]?.count || 0,
    byAssignee: facetResult?.byAssignee || [],
  };
}

export async function moveTaskInColumn(task, targetStatus, targetIndex) {
  const siblings = await Task.find({
    project: task.project,
    status: targetStatus,
    _id: { $ne: task._id },
  })
    .sort({ position: 1 })
    .select("_id position")
    .lean();

  const siblingPositions = siblings.map((s) => s.position);
  const clamped = Math.max(0, Math.min(targetIndex, siblings.length));
  const newPosition = positionForIndex(siblingPositions, clamped);

  const ordered = [
    ...siblings.slice(0, clamped),
    task,
    ...siblings.slice(clamped),
  ];
  const candidatePositions = ordered.map((item) =>
    String(item._id) === String(task._id) ? newPosition : item.position
  );

  const wasCompleted = task.status === "completed";
  const nowCompleted = targetStatus === "completed";
  const completedAt =
    nowCompleted && !wasCompleted
      ? new Date()
      : !nowCompleted && wasCompleted
      ? null
      : task.completedAt;

  if (needsRebalance(candidatePositions)) {
    const freshPositions = rebalancedPositions(ordered.length);
    const ops = ordered.map((item, idx) => {
      const update = { position: freshPositions[idx] };
      if (String(item._id) === String(task._id)) {
        update.status = targetStatus;
        update.completedAt = completedAt;
      }
      return {
        updateOne: {
          filter: { _id: item._id, project: task.project },
          update: { $set: update },
        },
      };
    });
    await Task.bulkWrite(ops);
    task.position = freshPositions[clamped];
    task.status = targetStatus;
    task.completedAt = completedAt;
  } else {
    task.status = targetStatus;
    task.position = newPosition;
    task.completedAt = completedAt;
    await task.save();
  }

  return ordered.map((item) => item._id);
}
