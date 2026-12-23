import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, FolderX, Loader2, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getProject, updateProject } from "../services/projectService";
import ProjectForm from "../components/projects/ProjectForm";

function EditProject() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [statusCode, setStatusCode] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    let isActive = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      setStatusCode(null);
      try {
        const data = await getProject(id);
        if (isActive) setProject(data);
      } catch (err) {
        if (!isActive) return;
        setStatusCode(err.response?.status || null);
        setLoadError(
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

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError("");
    try {
      const updated = await updateProject(id, payload);
      toast.success("Project updated");
      navigate(`/projects/${updated._id}`, { replace: true });
    } catch (err) {
      const message =
        err.normalized?.message ||
        err.response?.data?.message ||
        "Could not update project.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
        <p className="text-sm">Loading project editor...</p>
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
        <Link
          to="/projects"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Back to Projects
        </Link>
      </main>
    );
  }

  if (loadError || !project) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center">
        <div
          role="alert"
          className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{loadError}</p>
        </div>
      </main>
    );
  }

  // UI check only: the backend enforces 403 for non-owners on PATCH /api/projects/:id.
  const isOwner = Boolean(
    user?._id &&
      project.owner?._id &&
      String(user._id) === String(project.owner._id)
  );

  if (!isOwner) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-velvet-rose mx-auto" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          Only the owner can edit
        </h1>
        <p className="text-sm text-velvet-muted">
          You don't have permission to modify "{project.name}".
        </p>
        <Link
          to={`/projects/${project._id}`}
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Back to project
        </Link>
      </main>
    );
  }

  const initialValues = {
    name: project.name || "",
    shortDescription: project.shortDescription || "",
    description: project.description || "",
    goals: project.goals || "",
    expectedOutcomes: project.expectedOutcomes || "",
    category: project.category || "web",
    difficulty: project.difficulty || "intermediate",
    status: project.status || "recruiting",
    visibility: project.visibility || "public",
    isPublished: project.isPublished ?? true,
    maxTeamSize: project.maxTeamSize || 4,
    openPositions: Array.isArray(project.openPositions) ? project.openPositions : [],
    requiredSkills: project.requiredSkills || [],
    technologies: project.technologies || [],
    githubRepo: project.githubRepo || "",
    liveLink: project.liveLink || "",
  };

  return (
    <main className="max-w-3xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Project settings
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          Edit{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            {project.name}
          </span>
        </h1>
      </header>

      <ProjectForm
        initialValues={initialValues}
        currentMemberCount={project.memberCount ?? project.members?.length ?? 1}
        submitLabel="Save changes"
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleSubmit}
        onCancel={() => navigate(`/projects/${project._id}`)}
      />
    </main>
  );
}

export default EditProject;
