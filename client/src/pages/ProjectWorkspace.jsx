import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Loader2, ShieldAlert, Users } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getProject } from "../services/projectService";
import {
  getTeam,
  removeMember,
  updateMemberRole,
} from "../services/teamService";
import TeamMemberCard from "../components/collaboration/TeamMemberCard";
import ConfirmDialog from "../components/projects/ConfirmDialog";

function ProjectWorkspace() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusCode, setStatusCode] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [targetMember, setTargetMember] = useState(null);

  useEffect(() => {
    let isActive = true;
    Promise.all([getProject(id), getTeam(id)])
      .then(([projData, teamData]) => {
        if (!isActive) return;
        setProject(projData);
        setMembers(teamData.members || []);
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
        setMembers((prev) =>
          prev.filter((m) => String(m._id) !== String(targetMember._id))
        );
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not update team.");
      setTargetMember(null);
    } finally {
      setBusyId(null);
    }
  }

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

  const viewerIsOwner = Boolean(project.viewer?.isOwner);
  const isRemovingSelf =
    targetMember && String(targetMember._id) === String(user?._id);

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 space-y-8">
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
          aria-selected="true"
          className="rounded-full bg-velvet-lavender px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink"
        >
          Overview
        </button>
        <button
          type="button"
          role="tab"
          aria-selected="false"
          disabled
          className="rounded-full border border-velvet-line/14 bg-velvet-surface px-4 py-1.5 text-xs text-velvet-faint cursor-not-allowed"
        >
          Tasks (coming soon)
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
