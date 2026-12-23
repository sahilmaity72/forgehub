import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { createProject } from "../services/projectService";
import ProjectForm from "../components/projects/ProjectForm";

const INITIAL_VALUES = {
  name: "",
  shortDescription: "",
  description: "",
  goals: "",
  expectedOutcomes: "",
  category: "web",
  difficulty: "intermediate",
  status: "recruiting",
  visibility: "public",
  isPublished: true,
  maxTeamSize: 4,
  openPositions: [],
  requiredSkills: [],
  technologies: [],
  githubRepo: "",
  liveLink: "",
};

function CreateProject() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState("");

  async function handleSubmit(payload) {
    setSubmitting(true);
    setServerError("");
    try {
      const created = await createProject(payload);
      toast.success("Project created");
      navigate(`/projects/${created._id}`, { replace: true });
    } catch (err) {
      const message =
        err.normalized?.message ||
        err.response?.data?.message ||
        "Could not create project.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          New project
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          Start something{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            new
          </span>
        </h1>
        <p className="text-sm text-velvet-muted">
          Share your idea, required skills, and team size so builders can find
          you.
        </p>
      </header>

      <ProjectForm
        initialValues={INITIAL_VALUES}
        submitLabel="Create project"
        submitting={submitting}
        serverError={serverError}
        onSubmit={handleSubmit}
        onCancel={() => navigate("/projects")}
      />
    </main>
  );
}

export default CreateProject;
