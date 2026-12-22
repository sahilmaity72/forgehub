import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, FolderGit2, Loader2, Plus } from "lucide-react";
import { getMyProjects } from "../services/projectService";
import ProjectCard from "../components/projects/ProjectCard";
import EmptyState from "../components/projects/EmptyState";

function MyProjects() {
  const [projects, setProjects] = useState([]);
  const [activeTab, setActiveTab] = useState("owner");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isActive = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await getMyProjects();
        if (isActive) setProjects(data.projects || []);
      } catch (err) {
        if (isActive) {
          setError(
            err.normalized?.message ||
              err.response?.data?.message ||
              "Could not load your projects."
          );
        }
      } finally {
        if (isActive) setLoading(false);
      }
    }
    load();
    return () => {
      isActive = false;
    };
  }, [reloadKey]);

  const owned = projects.filter((p) => p.myRole === "owner");
  const joined = projects.filter((p) => p.myRole === "member");
  const visible = activeTab === "owner" ? owned : joined;

  return (
    <main className="max-w-6xl mx-auto px-5 py-12 space-y-8">
      <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Workspace
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
            My{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              projects
            </span>
          </h1>
        </div>

        <Link
          to="/projects/new"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2.5 text-xs font-semibold text-velvet-lavender-ink shrink-0 shadow-lg shadow-velvet-glow/20 transition-all"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Create project</span>
        </Link>
      </header>

      <div
        role="tablist"
        aria-label="Project membership"
        className="inline-flex rounded-full border border-velvet-line/16 bg-velvet-card/70 p-1"
      >
        {[
          { key: "owner", label: "Owned", count: owned.length },
          { key: "member", label: "Joined", count: joined.length },
        ].map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender ${
                selected
                  ? "bg-velvet-lavender text-velvet-lavender-ink"
                  : "text-velvet-muted hover:text-velvet-ink"
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-velvet-muted">
          <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
          <p className="text-sm">Loading your projects...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
          >
            Try again
          </button>
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title={
            activeTab === "owner"
              ? "You haven't created any projects yet"
              : "You haven't joined any projects yet"
          }
          description={
            activeTab === "owner"
              ? "Launch an idea, list the skills you need, and start recruiting teammates."
              : "Browse open teams and find a project that matches your skills."
          }
          action={
            activeTab === "owner" ? (
              <Link
                to="/projects/new"
                className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Create project</span>
              </Link>
            ) : (
              <Link
                to="/projects"
                className="inline-block rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-card px-5 py-2 text-xs font-medium text-velvet-ink transition-colors"
              >
                Browse projects
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {visible.map((project) => (
            <ProjectCard key={project._id} project={project} />
          ))}
        </div>
      )}
    </main>
  );
}

export default MyProjects;
