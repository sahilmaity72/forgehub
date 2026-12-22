import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  CheckSquare,
  Loader2,
  Plus,
  ShieldAlert,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getProject } from "../services/projectService";
import { getTeam, removeMember, updateMemberRole } from "../services/teamService";
import {
  createTask,
  deleteTask,
  getTaskStats,
  listTasks,
  moveTask,
  updateTask,
} from "../services/taskService";
import { getInitials } from "../utils/profileUtils";
import { TASK_COLUMNS } from "../utils/taskUtils";
import TeamMemberCard from "../components/collaboration/TeamMemberCard";
import ConfirmDialog from "../components/projects/ConfirmDialog";
import EmptyState from "../components/projects/EmptyState";
import KanbanBoard from "../components/tasks/KanbanBoard";
import TaskDialog from "../components/tasks/TaskDialog";
import TaskFilters from "../components/tasks/TaskFilters";
import BoardSkeleton from "../components/tasks/BoardSkeleton";

function ProjectWorkspace() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  const activeTab = searchParams.get("tab") === "tasks" ? "tasks" : "overview";

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusCode, setStatusCode] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [targetMember, setTargetMember] = useState(null);

  const [tasks, setTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [tasksReloadKey, setTasksReloadKey] = useState(0);
  const [filters, setFilters] = useState({ assignee: "", priority: "", overdue: false });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogTask, setDialogTask] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const moveCounterRef = useRef(0);

  useEffect(() => {
    let isActive = true;
    Promise.all([getProject(id), getTeam(id), getTaskStats(id)])
      .then(([projData, teamData, statsData]) => {
        if (!isActive) return;
        setProject(projData);
        setMembers(teamData.members || []);
        setStats(statsData);
        setStatusCode(null);
        setError("");
      })
      .catch((err) => {
        if (!isActive) return;
        setStatusCode(err.response?.status || null);
        setError(err.response?.data?.message || "Could not load workspace.");
      })
      .finally(() => {
        if (isActive) setLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [id]);

  useEffect(() => {
    if (statusCode === 403 || activeTab !== "tasks") return;
    let isActive = true;
    const params = {};
    if (filters.assignee) params.assignee = filters.assignee;
    if (filters.priority) params.priority = filters.priority;
    if (filters.overdue) params.overdue = "true";

    listTasks(id, params)
      .then((data) => {
        if (!isActive) return;
        setTasks(data.tasks || []);
        setTasksError("");
      })
      .catch((err) => {
        if (!isActive) return;
        setTasksError(err.response?.data?.message || "Could not load tasks.");
      })
      .finally(() => {
        if (isActive) setTasksLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [id, activeTab, filters, tasksReloadKey, statusCode]);

  function refreshStats() {
    getTaskStats(id)
      .then((data) => setStats(data))
      .catch(() => {});
  }

  function switchTab(tab) {
    const next = new URLSearchParams(searchParams);
    if (tab === "tasks") {
      next.set("tab", "tasks");
      setTasksLoading(true);
    } else {
      next.delete("tab");
      refreshStats();
    }
    setSearchParams(next, { replace: true });
  }

  async function handleRoleChange(userId, nextRole) {
    setBusyId(userId);
    try {
      await updateMemberRole(id, userId, nextRole);
      setMembers((prev) =>
        prev.map((m) => (String(m._id) === String(userId) ? { ...m, role: nextRole } : m))
      );
      toast.success("Role updated");
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update role.");
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function confirmRemove() {
    if (!targetMember) return;
    const isSelf = String(targetMember._id) === String(user?._id);
    setBusyId(targetMember._id);
    try {
      await removeMember(id, targetMember._id);
      toast.success(isSelf ? "You left the team" : `${targetMember.name} removed`);
      setTargetMember(null);
      if (isSelf) {
        navigate("/my-projects", { replace: true });
      } else {
        setMembers((prev) => prev.filter((m) => String(m._id) !== String(targetMember._id)));
        refreshStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update team.");
      setTargetMember(null);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveTask(payload) {
    try {
      if (dialogTask?._id) {
        const updated = await updateTask(id, dialogTask._id, payload);
        setTasks((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
        toast.success("Task updated");
      } else {
        const created = await createTask(id, payload);
        setTasks((prev) => [...prev, created]);
        toast.success("Task created");
      }
      setDialogOpen(false);
      setDialogTask(null);
      refreshStats();
      return { ok: true };
    } catch (err) {
      const msg = err.response?.data?.message || "Could not save task.";
      toast.error(msg);
      return { error: msg };
    }
  }

  async function handleDeleteTask(taskId) {
    try {
      await deleteTask(id, taskId);
      setTasks((prev) => prev.filter((t) => t._id !== taskId));
      setDialogOpen(false);
      setDialogTask(null);
      toast.success("Task deleted");
      refreshStats();
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not delete task.");
    }
  }

  async function handleMoveTask(taskId, targetStatus, targetIndex) {
    const previousTasks = tasks;
    const moved = tasks.find((t) => t._id === taskId);
    if (!moved) return;

    // Build optimistic column ordering immediately so the card snaps without lag.
    const nextGroups = {};
    for (const col of TASK_COLUMNS) {
      nextGroups[col.key] = tasks.filter(
        (t) => t.status === col.key && t._id !== taskId
      );
    }
    const clampedIdx = Math.max(0, Math.min(targetIndex, nextGroups[targetStatus].length));
    nextGroups[targetStatus].splice(clampedIdx, 0, { ...moved, status: targetStatus });
    const optimistic = TASK_COLUMNS.flatMap((col) => nextGroups[col.key]);

    setTasks(optimistic);
    const reqId = ++moveCounterRef.current;

    try {
      const data = await moveTask(id, taskId, { status: targetStatus, index: clampedIdx });
      // Ignore stale responses if a newer drag started before this request returned.
      if (reqId !== moveCounterRef.current) return;
      setTasks((prev) => prev.map((t) => (t._id === data.task._id ? data.task : t)));
      setAnnouncement(`Moved ${moved.title} to ${targetStatus}.`);
      refreshStats();
    } catch (err) {
      if (reqId !== moveCounterRef.current) return;
      setTasks(previousTasks);
      const msg = err.response?.data?.message || "Could not move task.";
      setAnnouncement(msg);
      toast.error(msg);
    }
  }

  const viewerIsOwner = Boolean(project?.viewer?.isOwner);
  const canDeleteSelected = useMemo(() => {
    if (!dialogTask || !user) return false;
    const creatorId = dialogTask.createdBy?._id || dialogTask.createdBy;
    return viewerIsOwner || String(creatorId) === String(user._id);
  }, [dialogTask, user, viewerIsOwner]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
        <p className="text-sm">Loading workspace...</p>
      </div>
    );
  }

  if (statusCode === 403) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-velvet-rose mx-auto" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          You need to be on this team
        </h1>
        <p className="text-sm text-velvet-muted">
          Only accepted members and the project owner can access this workspace.
        </p>
        <Link
          to={`/projects/${id}`}
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          View project page
        </Link>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center">
        <div role="alert" className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3">
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{error}</p>
        </div>
      </main>
    );
  }

  const isRemovingSelf = targetMember && String(targetMember._id) === String(user?._id);
  const openCount = (stats?.todo ?? 0) + (stats?.inProgress ?? 0);

  return (
    <main className="max-w-6xl mx-auto px-5 py-12 space-y-8">
      <div aria-live="polite" className="sr-only">{announcement}</div>

      <Link
        to={`/projects/${id}`}
        className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to project</span>
      </Link>

      <header className="rounded-3xl border border-velvet-line/16 bg-velvet-card/75 backdrop-blur-xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Team workspace
          </p>
          <h1 className="font-serif italic text-3xl sm:text-4xl font-normal text-velvet-ink">
            {project.name}
          </h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-surface px-4 py-1.5 font-mono text-xs text-velvet-lavender">
          <Users className="w-3.5 h-3.5" aria-hidden="true" />
          {members.length} / {project.maxTeamSize} members
        </span>
      </header>

      <div
        role="tablist"
        aria-label="Workspace sections"
        className="flex flex-wrap gap-2 border-b border-velvet-line/12 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "overview"}
          onClick={() => switchTab("overview")}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
            activeTab === "overview"
              ? "bg-velvet-lavender text-velvet-lavender-ink font-semibold"
              : "border border-velvet-line/16 bg-velvet-surface text-velvet-muted hover:text-velvet-ink"
          }`}
        >
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "tasks"}
          onClick={() => switchTab("tasks")}
          className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors ${
            activeTab === "tasks"
              ? "bg-velvet-lavender text-velvet-lavender-ink font-semibold"
              : "border border-velvet-line/16 bg-velvet-surface text-velvet-muted hover:text-velvet-ink"
          }`}
        >
          Tasks
        </button>
        <button
          type="button"
          role="tab"
          aria-selected="false"
          disabled
          className="rounded-full border border-velvet-line/14 bg-velvet-surface px-4 py-1.5 text-xs text-velvet-faint cursor-not-allowed"
        >
          Chat (coming soon)
        </button>
      </div>

      {activeTab === "overview" ? (
        <div className="space-y-8">
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-px rounded-2xl overflow-hidden bg-velvet-line/12 border border-velvet-line/12">
            {[
              { label: "Total tasks", value: stats?.total ?? 0, tone: "text-velvet-ink" },
              { label: "Open", value: openCount, tone: "text-velvet-lavender" },
              { label: "Completed", value: stats?.completed ?? 0, tone: "text-velvet-body" },
              { label: "Overdue", value: stats?.overdue ?? 0, tone: "text-velvet-rose" },
            ].map((item) => (
              <div key={item.label} className="bg-velvet-surface/90 p-5">
                <p className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                  {item.label}
                </p>
                <p className={`mt-2 font-mono text-2xl font-semibold ${item.tone}`}>
                  {item.value}
                </p>
              </div>
            ))}
          </section>

          {stats?.byAssignee?.length > 0 && (
            <section className="rounded-3xl border border-velvet-line/14 bg-velvet-card/65 p-6 space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
                Open tasks per member
              </h2>
              <ul className="divide-y divide-velvet-line/10">
                {stats.byAssignee.map((entry) => (
                  <li key={entry.user._id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-8 h-8 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
                        {entry.user.avatar ? (
                          <img src={entry.user.avatar} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <span className="font-mono text-[10px] font-semibold text-velvet-lavender">
                            {getInitials(entry.user.name)}
                          </span>
                        )}
                      </span>
                      <span className="text-sm text-velvet-ink truncate">{entry.user.name}</span>
                    </div>
                    <span className="font-mono text-xs text-velvet-lavender">{entry.open} open</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-4">
            <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
              Team roster
            </h2>
            <div className="space-y-3">
              {members.map((member) => (
                <TeamMemberCard
                  key={member._id}
                  member={member}
                  currentUserId={user?._id}
                  viewerIsOwner={viewerIsOwner}
                  onRoleChange={handleRoleChange}
                  onRemove={(m) => setTargetMember(m)}
                  busy={busyId === member._id}
                />
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <TaskFilters
              filters={filters}
              members={members}
              onChange={(key, value) => {
                setTasksLoading(true);
                setFilters((prev) => ({ ...prev, [key]: value }));
              }}
            />
            <button
              type="button"
              onClick={() => {
                setDialogTask(null);
                setDialogOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink shrink-0 shadow-lg shadow-velvet-glow/20 transition-all"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New task</span>
            </button>
          </div>

          {tasksError ? (
            <div role="alert" className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3">
              <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
              <p className="text-sm text-velvet-rose">{tasksError}</p>
              <button
                type="button"
                onClick={() => {
                  setTasksLoading(true);
                  setTasksError("");
                  setTasksReloadKey((k) => k + 1);
                }}
                className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
              >
                Try again
              </button>
            </div>
          ) : tasksLoading ? (
            <BoardSkeleton />
          ) : tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks yet. Create the first one."
              description="Organize your sprint across To Do, In Progress, and Completed columns."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setDialogTask(null);
                    setDialogOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>New task</span>
                </button>
              }
            />
          ) : (
            <KanbanBoard
              tasks={tasks}
              onMove={handleMoveTask}
              onEdit={(task) => {
                setDialogTask(task);
                setDialogOpen(true);
              }}
            />
          )}
        </div>
      )}

      {dialogOpen && (
        <TaskDialog
          key={dialogTask?._id || "new"}
          open={dialogOpen}
          task={dialogTask}
          members={members}
          canDelete={canDeleteSelected}
          onSave={handleSaveTask}
          onDelete={handleDeleteTask}
          onClose={() => {
            setDialogOpen(false);
            setDialogTask(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(targetMember)}
        title={isRemovingSelf ? "Leave this team?" : "Remove team member?"}
        description={
          isRemovingSelf
            ? `You'll lose access to the "${project.name}" workspace.`
            : `"${targetMember?.name}" will be removed from "${project.name}".`
        }
        confirmLabel={isRemovingSelf ? "Leave team" : "Remove member"}
        busy={Boolean(targetMember && busyId === targetMember._id)}
        onConfirm={confirmRemove}
        onCancel={() => setTargetMember(null)}
      />
    </main>
  );
}

export default ProjectWorkspace;
