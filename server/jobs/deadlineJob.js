import Task from "../models/Task.js";
import Project from "../models/Project.js";
import { notify as defaultNotify } from "../services/notificationService.js";
import { classifyDeadline, deadlineWindow } from "../utils/deadlineRules.js";
import { dedupeKeys } from "../utils/dedupeKeys.js";

const SCAN_LIMIT = 500;

/*
 * LIMITS NOTE:
 * - This setInterval job runs only while the Node process is awake. Free hosts
 *   that sleep after inactivity may miss scans; a production fix is an external
 *   scheduler (e.g. cron/Cloud Scheduler) hitting a secured endpoint.
 * - Running two server instances is safe ONLY because of the unique partial
 *   index on (recipient, dedupeKey) in Notification, making duplicate scans harmless.
 */

export async function runDeadlineScan(
  now = Date.now(),
  {
    findTasks = defaultFindTasks,
    findProjectNames = defaultFindProjectNames,
    notifyFn = defaultNotify,
  } = {}
) {
  const { overdueFrom, dueSoonUntil } = deadlineWindow(now);
  const tasks = await findTasks({ overdueFrom, dueSoonUntil });
  if (tasks.length === 0) return { scanned: 0, created: 0 };

  const projectIds = Array.from(new Set(tasks.map((t) => String(t.project))));
  const nameMap = await findProjectNames(projectIds);

  let created = 0;
  for (const task of tasks) {
    const kind = classifyDeadline(task, now);
    if (!kind) continue;

    const dueIso = new Date(task.dueDate).toISOString().slice(0, 10);
    const type = kind === "overdue" ? "task:overdue" : "task:due-soon";
    const key =
      kind === "overdue"
        ? dedupeKeys.overdue(task._id)
        : dedupeKeys.dueSoon(task._id, dueIso);

    const res = await notifyFn({
      recipients: [task.assignee],
      type,
      projectId: task.project,
      dedupeKey: key,
      ctx: {
        projectId: String(task.project),
        projectName: nameMap.get(String(task.project)) || "your project",
        taskId: String(task._id),
        taskTitle: task.title,
        dueDate: dueIso,
      },
    });
    created += res?.created || 0;
  }

  return { scanned: tasks.length, created };
}

async function defaultFindTasks({ overdueFrom, dueSoonUntil }) {
  return Task.find({
    assignee: { $ne: null },
    status: { $ne: "completed" },
    dueDate: { $gte: overdueFrom, $lt: dueSoonUntil },
  })
    .select("_id project title assignee status dueDate")
    .limit(SCAN_LIMIT)
    .lean();
}

async function defaultFindProjectNames(projectIds) {
  const projects = await Project.find({ _id: { $in: projectIds } })
    .select("_id name")
    .lean();
  return new Map(projects.map((p) => [String(p._id), p.name]));
}

export function startDeadlineJob({ intervalMs = 15 * 60 * 1000 } = {}) {
  if (process.env.NODE_ENV === "test" || process.env.DISABLE_JOBS === "true") {
    return null;
  }

  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await runDeadlineScan();
    } catch (err) {
      console.error("Deadline job error:", err?.message || "error");
    } finally {
      running = false;
    }
  }

  const initialTimer = setTimeout(tick, 30_000);
  initialTimer.unref?.();

  const intervalTimer = setInterval(tick, intervalMs);
  intervalTimer.unref?.();

  return { initialTimer, intervalTimer };
}
