import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  FolderX,
  GitBranch,
  Inbox,
  Loader2,
  MoreHorizontal,
  Pencil,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import {
  deleteProject,
  getProject,
  publishProject,
  unpublishProject,
} from "../services/projectService";
import { listProjectRequests } from "../services/requestService";
import {
  disconnectProjectRepo,
  getProjectGithub,
} from "../services/githubService";
import { extractGithubError } from "../utils/githubUtils";
import { getInitials, isValidHttpUrl } from "../utils/profileUtils";
import { formatCategory } from "../utils/projectUtils";
import StatusPill from "../components/projects/StatusPill";
import ProjectBookmarkButton from "../components/projects/ProjectBookmarkButton";
import SkillBadgeList from "../components/profile/SkillBadgeList";
import ConfirmDialog from "../components/projects/ConfirmDialog";
import MatchBreakdown from "../components/matching/MatchBreakdown";
import RecommendedDevelopers from "../components/matching/RecommendedDevelopers";
import JoinButton from "../components/collaboration/JoinButton";
import RoleBadge from "../components/collaboration/RoleBadge";
import ProjectRepoCard from "../components/github/ProjectRepoCard";
import ConnectRepoDialog from "../components/github/ConnectRepoDialog";
import ShowcaseEditor from "../components/showcase/ShowcaseEditor";
import ReportButton from "../components/moderation/ReportButton";

function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusCode, setStatusCode] = useState(null);
  const [error, setError] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [ghData, setGhData] = useState(null);
  const [ghLoading, setGhLoading] = useState(false);
  const [ghError, setGhError] = useState(null);
  const [ghReloadKey, setGhReloadKey] = useState(0);
  const [connectOpen, setConnectOpen] = useState(false);
  const [disconnectingRepo, setDisconnectingRepo] = useState(false);
  const [togglingPublish, setTogglingPublish] = useState(false);
  const [ownerMenuOpen, setOwnerMenuOpen] = useState(false);
  const ownerMenuRef = useRef(null);

  useEffect(() => {
    if (!ownerMenuOpen) return undefined;
    function handleClick(event) {
      if (ownerMenuRef.current && !ownerMenuRef.current.contains(event.target)) {
        setOwnerMenuOpen(false);
      }
    }
    function handleKey(event) {
      if (event.key === "Escape") setOwnerMenuOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [ownerMenuOpen]);

  async function handleTogglePublish() {
    if (!project) return;
    setTogglingPublish(true);
    try {
      const updated =
        project.isPublished === false
          ? await publishProject(id)
          : await unpublishProject(id);
      setProject((prev) => ({ ...prev, isPublished: updated.isPublished }));
      toast.success(
        updated.isPublished ? "Project published" : "Project moved to drafts"
      );
    } catch (err) {
      toast.error(err.normalized?.message || "Could not update publish status.");
    } finally {
      setTogglingPublish(false);
    }
  }

  useEffect(() => {
    let isActive = true;
    async function load() {
      setLoading(true);
      setError("");
      setStatusCode(null);
      try {
        const data = await getProject(id);
        if (!isActive) return;
        setProject(data);
        if (data.viewer?.isOwner) {
          listProjectRequests(id, { status: "pending", limit: 1 })
            .then((reqData) => {
              if (isActive) setPendingCount(reqData.total || 0);
            })
            .catch(() => {});
        }
      } catch (err) {
        if (!isActive) return;
        setStatusCode(err.response?.status || null);
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load project."
        );
      } finally {
        if (isActive) setLoading(false);
      }
    }
    load();
    return () => {
      isActive = false;
    };
  }, [id]);

  // Fetch GitHub repo details separately so a GitHub outage never blocks the project page.
  useEffect(() => {
    if (!project?.githubRepo) return undefined;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setGhLoading(true);
        setGhError(null);
      }
    });

    getProjectGithub(id, { signal: controller.signal })
      .then((data) => setGhData(data))
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setGhError(extractGithubError(err, "Could not load repository stats."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setGhLoading(false);
      });

    return () => controller.abort();
  }, [id, project?.githubRepo, ghReloadKey]);

  async function handleDisconnectRepo() {
    setDisconnectingRepo(true);
    try {
      const updated = await disconnectProjectRepo(id);
      setProject((prev) => ({
        ...prev,
        githubRepo: updated.githubRepo || "",
        githubRepoVerifiedAt: null,
      }));
      setGhData(null);
      toast.success("Repository disconnected");
    } catch (err) {
      toast.error(extractGithubError(err, "Could not disconnect repository.").message);
    } finally {
      setDisconnectingRepo(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteProject(id);
      toast.success("Project deleted");
      navigate("/my-projects", { replace: true });
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not delete project."
      );
      setConfirmOpen(false);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
        <p className="text-sm">Loading project...</p>
      </div>
    );
  }

  if (statusCode === 400 || statusCode === 404) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <FolderX className="w-10 h-10 text-velvet-subtle mx-auto" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          Project not found
        </h1>
        <p className="text-sm text-velvet-muted">
          This project link may be invalid or the project was deleted.
        </p>
        <Link
          to="/projects"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
        >
          Back to Projects
        </Link>
      </main>
    );
  }

  if (statusCode === 403) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-velvet-rose mx-auto" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          Access denied
        </h1>
        <p className="text-sm text-velvet-muted">
          You don't have permission to view this project.
        </p>
        <Link
          to="/projects"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
        >
          Back to Projects
        </Link>
      </main>
    );
  }

  if (error || !project) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center">
        <div
          role="alert"
          className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{error}</p>
        </div>
      </main>
    );
  }

  // UI convenience only: hides Edit/Delete from non-owners.
  // Real security is enforced on the server (403 if project.owner !== req.user._id),
  // because anyone can inspect frontend code or call the API directly with curl/Postman.
  const isOwner = Boolean(
    user?._id &&
      project.owner?._id &&
      String(user._id) === String(project.owner._id)
  );
  const isMember = Boolean(project.viewer?.isMember || isOwner);
  const memberCount = project.memberCount ?? project.members?.length ?? 0;
  const safeRepo =
    project.githubRepo && isValidHttpUrl(project.githubRepo)
      ? project.githubRepo
      : null;
  const safeLive =
    project.liveLink && isValidHttpUrl(project.liveLink)
      ? project.liveLink
      : null;

  return (
    <main className="max-w-6xl mx-auto px-5 py-10 space-y-8">
      <Link
        to="/projects"
        className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>All projects</span>
      </Link>

      <header className="rounded-3xl border border-velvet-line/16 bg-velvet-card/75 backdrop-blur-xl p-6 sm:p-9 space-y-6 shadow-2xl shadow-black/40">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <StatusPill status={project.status} />
            {project.isPublished === false && (
              <span className="rounded-md border border-velvet-rose/30 bg-velvet-rose/10 px-2.5 py-0.5 font-mono text-[11px] text-velvet-rose">
                Draft
              </span>
            )}
            {project.visibility === "private" && (
              <span className="rounded-md border border-velvet-line/20 bg-velvet-surface px-2.5 py-0.5 font-mono text-[11px] text-velvet-subtle">
                Private
              </span>
            )}
            <span className="rounded-md border border-velvet-line/16 bg-velvet-surface px-2.5 py-0.5 font-mono text-[11px] text-velvet-subtle">
              {formatCategory(project.category)}
            </span>
            <span className="rounded-md border border-velvet-line/16 bg-velvet-surface px-2.5 py-0.5 font-mono text-[11px] text-velvet-subtle capitalize">
              {project.difficulty}
            </span>
          </div>

          {isOwner && (
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/projects/${project._id}/requests`}
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-4 py-1.5 text-xs font-medium text-velvet-rose transition-colors"
              >
                <Inbox className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Requests</span>
                {pendingCount > 0 && (
                  <span className="rounded-full bg-velvet-rose px-1.5 py-0.5 font-mono text-[10px] font-semibold text-velvet-bg leading-none">
                    {pendingCount}
                  </span>
                )}
              </Link>
              <Link
                to={`/projects/${project._id}/workspace`}
                className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink transition-colors"
              >
                Workspace
              </Link>

              <div className="relative" ref={ownerMenuRef}>
                <button
                  type="button"
                  onClick={() => setOwnerMenuOpen((open) => !open)}
                  aria-label="More project actions"
                  aria-expanded={ownerMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center justify-center rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-bg p-2 text-velvet-body hover:text-velvet-ink transition-colors"
                >
                  <MoreHorizontal className="w-4 h-4" aria-hidden="true" />
                </button>
                {ownerMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-44 rounded-2xl border border-velvet-line/16 bg-velvet-card/95 backdrop-blur-xl p-1.5 shadow-2xl shadow-black/50 z-20"
                  >
                    <Link
                      role="menuitem"
                      to={`/projects/${project._id}/edit`}
                      onClick={() => setOwnerMenuOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
                      <span>Edit project</span>
                    </Link>
                    <button
                      role="menuitem"
                      type="button"
                      disabled={togglingPublish}
                      onClick={() => {
                        setOwnerMenuOpen(false);
                        handleTogglePublish();
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink disabled:opacity-50 transition-colors"
                    >
                      <span>{project.isPublished === false ? "Publish project" : "Move to draft"}</span>
                    </button>
                    <div className="my-1 h-px bg-velvet-line/12" />
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setOwnerMenuOpen(false);
                        setConfirmOpen(true);
                      }}
                      className="w-full flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-velvet-rose hover:bg-velvet-rose/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete project</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-3">
          <h1 className="font-serif italic text-4xl sm:text-5xl font-normal text-velvet-ink wrap-break-word">
            {project.name}
          </h1>
          <p className="text-sm sm:text-base leading-relaxed text-velvet-body whitespace-pre-line wrap-break-word">
            {project.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <ProjectBookmarkButton
            projectId={project._id}
            bookmarked={Boolean(project.isBookmarked)}
            bookmarkCount={project.bookmarkCount || 0}
            showCount
            onChange={(next) =>
              setProject((prev) => ({
                ...prev,
                isBookmarked: next.bookmarked,
                bookmarkCount: next.bookmarkCount,
              }))
            }
          />
          {!isOwner && (
            <>
              <JoinButton
                project={project}
                onViewerChange={(nextViewer) =>
                  setProject((prev) => ({ ...prev, viewer: nextViewer }))
                }
              />
              <ReportButton
                targetType="project"
                targetId={project._id}
                targetLabel={project.name}
                isOwn={isOwner}
              />
            </>
          )}
          {safeRepo && (
            <a
              href={safeRepo}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-surface hover:bg-velvet-elevated px-4 py-2 font-mono text-xs text-velvet-ink transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
              <span>GitHub repo</span>
              <ExternalLink className="w-3 h-3 text-velvet-subtle" aria-hidden="true" />
            </a>
          )}
          {safeLive && (
            <a
              href={safeLive}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 font-mono text-xs font-semibold text-velvet-lavender-ink transition-colors"
            >
              <span>Live demo</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
          )}
          {project.showcaseSlug && (
            <Link
              to={`/showcase/${encodeURIComponent(project.showcaseSlug)}`}
              className="inline-flex items-center gap-2 rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 hover:bg-velvet-lavender/20 px-4 py-2 font-mono text-xs text-velvet-lavender transition-colors"
            >
              <span>View public showcase</span>
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </Link>
          )}
        </div>
      </header>

      <MatchBreakdown compatibility={project.compatibility} match={project.match} />

      {(project.goals || project.expectedOutcomes || project.openPositions?.length > 0) && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {project.goals && (
            <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-2">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Goals</h2>
              <p className="text-sm leading-relaxed text-velvet-body whitespace-pre-line">{project.goals}</p>
            </div>
          )}
          {project.expectedOutcomes && (
            <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-2">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Expected outcomes</h2>
              <p className="text-sm leading-relaxed text-velvet-body whitespace-pre-line">{project.expectedOutcomes}</p>
            </div>
          )}
          {project.openPositions?.length > 0 && (
            <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-2 md:col-span-2">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Open positions</h2>
              <div className="flex flex-wrap gap-2">
                {project.openPositions.map((pos) => (
                  <span
                    key={pos.role}
                    className="inline-flex items-center gap-1.5 rounded-full border border-velvet-lavender/30 bg-velvet-lavender/10 px-3 py-1 font-mono text-xs text-velvet-lavender capitalize"
                  >
                    <span>{pos.role}</span>
                    {pos.count > 1 && <span className="text-velvet-subtle">×{pos.count}</span>}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {isMember && <RecommendedDevelopers projectId={project._id} />}

      <section aria-labelledby="repository-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="repository-heading"
            className="font-mono text-xs uppercase tracking-widest text-velvet-subtle"
          >
            Repository
          </h2>
          {/* UI convenience only: real ownership is enforced on the server (403). */}
          {isOwner && !project.githubRepo && (
            <button
              type="button"
              onClick={() => setConnectOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 hover:bg-velvet-lavender/20 px-4 py-1.5 text-xs font-medium text-velvet-lavender transition-colors"
            >
              <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Connect GitHub repository</span>
            </button>
          )}
        </div>

        {!project.githubRepo ? (
          <div className="rounded-2xl border border-velvet-line/14 bg-velvet-card/55 p-6 text-xs text-velvet-muted">
            No GitHub repository connected yet.
          </div>
        ) : ghLoading ? (
          <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/60 p-6 flex items-center gap-2 text-xs text-velvet-muted">
            <Loader2 className="w-4 h-4 animate-spin text-velvet-lavender" aria-hidden="true" />
            <span>Loading repository stats...</span>
          </div>
        ) : ghData?.connected ? (
          <ProjectRepoCard
            repo={ghData.repo}
            languages={ghData.languages}
            verified={Boolean(ghData.verified)}
            meta={ghData.meta}
            error={ghError}
            isOwner={isOwner}
            disconnecting={disconnectingRepo}
            onDisconnect={handleDisconnectRepo}
            onRetry={() => setGhReloadKey((k) => k + 1)}
          />
        ) : ghError ? (
          <div role="alert" className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-5 flex flex-wrap items-center justify-between gap-3 text-xs text-velvet-rose">
            <span>{ghError.message}</span>
            <button
              type="button"
              onClick={() => setGhReloadKey((k) => k + 1)}
              className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-3.5 py-1.5 text-xs font-semibold text-velvet-lavender-ink"
            >
              Retry
            </button>
          </div>
        ) : null}
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-7 space-y-8">
          <SkillBadgeList
            title="Required skills"
            items={project.requiredSkills}
            emptyText="No specific skills listed yet."
          />
          <SkillBadgeList
            title="Technologies"
            items={project.technologies}
            emptyText="No technologies listed yet."
            accent="rose"
          />
        </div>

        <aside className="md:col-span-5 space-y-6">
          {project.owner && (
            <section className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
                Project owner
              </h2>
              <Link
                to={`/developers/${project.owner._id}`}
                className="flex items-center gap-3 rounded-xl p-2 -m-2 hover:bg-velvet-elevated/80 transition-colors"
              >
                <span className="w-10 h-10 rounded-full overflow-hidden border border-velvet-line/30 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
                  {project.owner.avatar ? (
                    <img
                      src={project.owner.avatar}
                      alt=""
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-mono text-xs font-semibold text-velvet-lavender">
                      {getInitials(project.owner.name)}
                    </span>
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-velvet-ink truncate">
                    {project.owner.name}
                  </p>
                  <p className="font-mono text-[11px] text-velvet-subtle">
                    View public profile →
                  </p>
                </div>
              </Link>
            </section>
          )}

          <section className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
                  Team members
                </h2>
                <span className="inline-flex items-center gap-1 font-mono text-xs text-velvet-lavender">
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />
                  {memberCount} / {project.maxTeamSize}
                </span>
              </div>
              {isOwner && (
                <Link
                  to={`/projects/${project._id}/workspace`}
                  className="font-mono text-[11px] text-velvet-lavender hover:text-velvet-ink transition-colors"
                >
                  Manage team →
                </Link>
              )}
            </div>

            <ul className="divide-y divide-velvet-line/10">
              {(project.members || []).map((member) => {
                const roleEntry = (project.memberRoles || []).find(
                  (entry) => String(entry.user) === String(member._id)
                );
                return (
                  <li key={member._id} className="py-3 first:pt-0 last:pb-0">
                    <Link
                      to={`/developers/${member._id}`}
                      className="flex items-center justify-between gap-3 rounded-xl p-1.5 -m-1.5 hover:bg-velvet-elevated/70 transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-9 h-9 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/12 flex items-center justify-center shrink-0">
                          {member.avatar ? (
                            <img
                              src={member.avatar}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="font-mono text-[11px] font-semibold text-velvet-lavender">
                              {getInitials(member.name)}
                            </span>
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-velvet-ink truncate">
                            {member.name}
                          </p>
                          {member.skills?.length > 0 && (
                            <p className="font-mono text-[11px] text-velvet-subtle truncate">
                              {member.skills.slice(0, 3).join(" · ")}
                            </p>
                          )}
                        </div>
                      </div>
                      <RoleBadge role={roleEntry?.role || "other"} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </aside>
      </div>

      {/* UI convenience only: owner-only editing/publishing is enforced on the server (403). */}
      {isOwner && (
        <section aria-labelledby="showcase-heading" className="space-y-4">
          <h2
            id="showcase-heading"
            className="font-mono text-xs uppercase tracking-widest text-velvet-subtle"
          >
            Public showcase
          </h2>
          <ShowcaseEditor project={project} />
        </section>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Delete this project?"
        description={`"${project.name}" will be permanently removed. This action cannot be undone.`}
        confirmLabel={deleting ? "Deleting..." : "Delete project"}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConnectRepoDialog
        open={connectOpen}
        projectId={project._id}
        onConnected={(updated) => {
          setProject((prev) => ({
            ...prev,
            githubRepo: updated.githubRepo,
            githubRepoVerifiedAt: updated.githubRepoVerifiedAt,
          }));
          setGhReloadKey((k) => k + 1);
        }}
        onClose={() => setConnectOpen(false)}
      />
    </main>
  );
}

export default ProjectDetail;
