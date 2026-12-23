import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckSquare,
  Compass,
  FolderGit2,
  Inbox,
  Plus,
  Sparkles,
  User,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getMyProjects, getRecommended } from "../services/projectService";
import { getPendingCount } from "../services/requestService";
import { getMyTasks } from "../services/taskService";
import { computeProfileCompleteness } from "../utils/profileUtils";
import StatusPill from "../components/projects/StatusPill";
import ProjectCard from "../components/projects/ProjectCard";
import ProfileNudge from "../components/matching/ProfileNudge";
import DueDateChip from "../components/tasks/DueDateChip";

function RecommendedSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-3xl border border-velvet-line/12 bg-velvet-card/55 p-6 space-y-4"
    >
      <div className="flex justify-between">
        <div className="h-5 w-20 rounded-full bg-velvet-elevated" />
        <div className="h-5 w-14 rounded-full bg-velvet-elevated" />
      </div>
      <div className="h-5 w-3/4 rounded-md bg-velvet-elevated" />
      <div className="h-3.5 w-full rounded bg-velvet-elevated/80" />
      <div className="h-3.5 w-2/3 rounded bg-velvet-elevated/80" />
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const { percent, missing } = computeProfileCompleteness(user);
  const hasNoSkills = !user?.skills?.length;

  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [projectsError, setProjectsError] = useState("");
  const [projectsReloadKey, setProjectsReloadKey] = useState(0);

  const [recommended, setRecommended] = useState([]);
  const [recLoading, setRecLoading] = useState(!hasNoSkills);
  const [recError, setRecError] = useState("");
  const [recReloadKey, setRecReloadKey] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [myTasks, setMyTasks] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(true);
  const [tasksError, setTasksError] = useState("");
  const [tasksReloadKey, setTasksReloadKey] = useState(0);

  useEffect(() => {
    let isActive = true;
    getMyTasks()
      .then((data) => {
        if (isActive) {
          setMyTasks(data.tasks || []);
          setTasksError("");
        }
      })
      .catch((err) => {
        if (isActive) {
          setTasksError(
            err.normalized?.message || "Could not load your tasks."
          );
        }
      })
      .finally(() => {
        if (isActive) setTasksLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [tasksReloadKey]);

  useEffect(() => {
    let isActive = true;
    getPendingCount()
      .then((data) => {
        if (isActive) setPendingCount(data.count || 0);
      })
      .catch(() => {});
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    let isActive = true;
    getMyProjects()
      .then((data) => {
        if (isActive) {
          setProjects(data.projects || []);
          setProjectsError("");
        }
      })
      .catch((err) => {
        if (isActive) {
          setProjectsError(
            err.normalized?.message || "Could not load your projects."
          );
        }
      })
      .finally(() => {
        if (isActive) setProjectsLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [projectsReloadKey]);

  useEffect(() => {
    if (hasNoSkills) return;

    let isActive = true;
    getRecommended(6)
      .then((data) => {
        if (isActive) {
          setRecommended(data.projects || []);
          setRecError("");
        }
      })
      .catch((err) => {
        if (isActive) {
          setRecError(
            err.normalized?.message ||
              err.response?.data?.message ||
              "Could not load recommendations."
          );
        }
      })
      .finally(() => {
        if (isActive) setRecLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [hasNoSkills, recReloadKey]);

  // Derive display values during render instead of resetting state inside useEffect.
  const visibleRecommended = hasNoSkills ? [] : recommended;
  const showRecLoading = !hasNoSkills && recLoading;

  const recentProjects = projects.slice(0, 4);
  const ownedProjectWithLink = projects.find((p) => p.myRole === "owner");

  return (
    <div className="relative min-h-[calc(100vh-4rem)] overflow-hidden">
      <div
        aria-hidden="true"
        className="velvet-mesh pointer-events-none absolute inset-0 opacity-50"
      />
      <div className="relative max-w-7xl mx-auto px-5 py-10 space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5 pb-6 border-b border-velvet-line/12">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-velvet-lavender/12 border border-velvet-line/25 flex items-center justify-center shrink-0 overflow-hidden">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={`${user.name}'s avatar`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-5 h-5 text-velvet-lavender" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <p className="font-mono text-[11px] uppercase tracking-widest text-velvet-subtle">
                Workspace
              </p>
              <h1 className="text-2xl sm:text-3xl font-medium tracking-tight text-velvet-ink truncate">
                Welcome back,{" "}
                <span className="font-serif italic font-normal text-velvet-lavender">
                  {user?.name}
                </span>
              </h1>
              <p className="font-mono text-[11px] text-velvet-muted">
                {projectsLoading ? "..." : `${projects.length} team${projects.length === 1 ? "" : "s"}`}
                {" · "}
                {tasksLoading ? "..." : `${myTasks.length} open task${myTasks.length === 1 ? "" : "s"}`}
                {pendingCount > 0 && (
                  <span className="text-velvet-rose"> · {pendingCount} pending</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-card/70 hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body hover:text-velvet-ink transition-colors"
            >
              <Compass className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
              <span>Explore</span>
            </Link>
            <Link
              to="/profile"
              className="rounded-full border border-velvet-line/20 bg-velvet-card/70 hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body hover:text-velvet-ink transition-colors"
            >
              Profile
            </Link>
            <Link
              to="/projects/new"
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>New project</span>
            </Link>
          </div>
        </header>

        {percent < 100 && (
          <section className="rounded-2xl bg-velvet-card/70 backdrop-blur-md border border-velvet-line/14 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.04)] px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono text-xs font-semibold tabular-nums text-velvet-lavender">
                  {percent}%
                </span>
                <div
                  role="progressbar"
                  aria-label="Profile completion"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="w-24 sm:w-28 h-1.5 rounded-full bg-velvet-bg/90 overflow-hidden"
                >
                  <div
                    className="h-full rounded-full bg-linear-to-r from-velvet-lavender to-velvet-rose transition-all duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
              <p className="text-xs text-velvet-muted truncate">
                Profile incomplete — add{" "}
                <span className="text-velvet-body">
                  {missing
                    .slice(0, 2)
                    .map((m) => m.label.toLowerCase())
                    .join(", ")}
                  {missing.length > 2 ? ` +${missing.length - 2} more` : ""}
                </span>{" "}
                for sharper matches.
              </p>
            </div>

            <Link
              to="/profile/edit"
              className="group inline-flex items-center gap-1.5 text-xs font-semibold text-velvet-lavender hover:text-velvet-ink shrink-0 transition-colors"
            >
              <span>Complete profile</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          </section>
        )}

        {pendingCount > 0 && ownedProjectWithLink && (
          <section className="rounded-3xl border border-velvet-rose/30 bg-velvet-rose/8 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="w-10 h-10 rounded-xl bg-velvet-rose/15 border border-velvet-rose/30 flex items-center justify-center shrink-0">
                <Inbox className="w-4 h-4 text-velvet-rose" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-medium text-velvet-ink">
                  {pendingCount} pending join request
                  {pendingCount === 1 ? "" : "s"}
                </h2>
                <p className="text-xs text-velvet-muted">
                  Review applicants waiting to join your project team.
                </p>
              </div>
            </div>
            <Link
              to={`/projects/${ownedProjectWithLink._id}/requests`}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-rose/20 hover:bg-velvet-rose/30 border border-velvet-rose/35 px-4 py-2 text-xs font-semibold text-velvet-rose transition-colors"
            >
              <span>Review requests</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </section>
        )}

        {/* Recommended for you */}
        <section
          aria-labelledby="recommended-heading"
          className="space-y-4 pt-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Sparkles
                className="w-4 h-4 text-velvet-rose"
                aria-hidden="true"
              />
              <h2
                id="recommended-heading"
                className="text-base font-medium text-velvet-ink"
              >
                Recommended for you
              </h2>
            </div>

            {!hasNoSkills && (
              <Link
                to="/projects?sort=match"
                className="text-xs text-velvet-muted hover:text-velvet-ink transition-colors"
              >
                See all matches →
              </Link>
            )}
          </div>

          {hasNoSkills ? (
            <ProfileNudge />
          ) : recError ? (
            <div
              role="alert"
              className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 text-center space-y-3"
            >
              <AlertCircle className="w-5 h-5 text-velvet-rose mx-auto" />
              <p className="text-xs text-velvet-rose">{recError}</p>
              <button
                type="button"
                onClick={() => {
                  setRecLoading(true);
                  setRecError("");
                  setRecReloadKey((k) => k + 1);
                }}
                className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink transition-colors"
              >
                Try again
              </button>
            </div>
          ) : showRecLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {Array.from({ length: 3 }).map((_, idx) => (
                <RecommendedSkeleton key={idx} />
              ))}
            </div>
          ) : visibleRecommended.length === 0 ? (
            <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/60 p-8 text-center space-y-3">
              <p className="text-sm text-velvet-muted">
                No recommendations yet. Complete your profile to get matches.
              </p>
              <Link
                to="/profile/edit"
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-bg px-4 py-1.5 text-xs font-medium text-velvet-ink transition-colors"
              >
                <span>Complete profile</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {visibleRecommended.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          aria-labelledby="my-tasks-heading"
          className="lg:col-span-5 rounded-3xl bg-velvet-card/70 backdrop-blur-xl border border-velvet-line/16 p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <CheckSquare
              className="w-4 h-4 text-velvet-lavender"
              aria-hidden="true"
            />
            <h2
              id="my-tasks-heading"
              className="text-base font-medium text-velvet-ink"
            >
              My tasks
            </h2>
          </div>

          {tasksLoading ? (
            <p className="text-xs text-velvet-muted">Loading tasks...</p>
          ) : tasksError ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-velvet-rose">{tasksError}</span>
              <button
                type="button"
                onClick={() => {
                  setTasksLoading(true);
                  setTasksError("");
                  setTasksReloadKey((k) => k + 1);
                }}
                className="text-velvet-lavender hover:text-velvet-ink underline underline-offset-4"
              >
                Retry
              </button>
            </div>
          ) : myTasks.length === 0 ? (
            <p className="text-sm text-velvet-muted">
              No open tasks assigned to you right now.
            </p>
          ) : (
            <ul className="divide-y divide-velvet-line/10 border-t border-velvet-line/10">
              {myTasks.slice(0, 6).map((task) => (
                <li key={task._id}>
                  <Link
                    to={`/projects/${task.project?._id}/workspace?tab=tasks`}
                    className="py-3 flex flex-wrap items-center justify-between gap-3 hover:text-velvet-lavender transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-velvet-ink truncate">
                        {task.title}
                      </p>
                      <p className="font-mono text-[11px] text-velvet-subtle truncate">
                        {task.project?.name || "Project"}
                      </p>
                    </div>
                    <DueDateChip dueDate={task.dueDate} status={task.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-7 rounded-3xl bg-velvet-card/70 backdrop-blur-xl border border-velvet-line/16 p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <FolderGit2
                className="w-4 h-4 text-velvet-lavender"
                aria-hidden="true"
              />
              <h2 className="text-base font-medium text-velvet-ink">
                Your teams &amp; projects
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              {projects.length > 0 && (
                <Link
                  to="/my-projects"
                  className="text-xs text-velvet-muted hover:text-velvet-ink transition-colors"
                >
                  View all
                </Link>
              )}
              <Link
                to="/projects/new"
                className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create project</span>
              </Link>
            </div>
          </div>

          {projectsLoading ? (
            <p className="text-xs text-velvet-muted">Loading projects...</p>
          ) : projectsError ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-xs">
              <span className="text-velvet-rose">{projectsError}</span>
              <button
                type="button"
                onClick={() => {
                  setProjectsLoading(true);
                  setProjectsError("");
                  setProjectsReloadKey((k) => k + 1);
                }}
                className="text-velvet-lavender hover:text-velvet-ink underline underline-offset-4"
              >
                Retry
              </button>
            </div>
          ) : recentProjects.length === 0 ? (
            <p className="text-sm text-velvet-muted">
              You haven't created or joined any projects yet. Start one or{" "}
              <Link
                to="/projects"
                className="text-velvet-lavender hover:text-velvet-ink underline underline-offset-4"
              >
                explore open teams
              </Link>
              .
            </p>
          ) : (
            <ul className="divide-y divide-velvet-line/10 border-t border-velvet-line/10">
              {recentProjects.map((project) => (
                <li
                  key={project._id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <Link
                    to={`/projects/${project._id}`}
                    className="min-w-0 flex-1 hover:text-velvet-lavender transition-colors"
                  >
                    <p className="text-sm font-medium text-velvet-ink truncate">
                      {project.name}
                    </p>
                    <p className="font-mono text-[11px] text-velvet-subtle capitalize">
                      {project.myRole} · {project.memberCount} /{" "}
                      {project.maxTeamSize} members
                    </p>
                  </Link>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <Link
                      to={`/projects/${project._id}/workspace`}
                      className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-3 py-1 text-[11px] font-medium text-velvet-lavender transition-colors"
                    >
                      Workspace
                    </Link>
                    <StatusPill status={project.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
