import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Save } from "lucide-react";
import toast from "react-hot-toast";
import {
  deleteOwnerShowcase,
  getOwnerShowcase,
  publishShowcase,
  saveOwnerShowcase,
  unpublishShowcase,
} from "../../services/showcaseService";
import ConfirmDialog from "../projects/ConfirmDialog";
import PublishChecklist from "./PublishChecklist";
import ScreenshotManager from "./ScreenshotManager";

function makeFormFromShowcase(data, project) {
  return {
    title: data?.exists ? data.title || "" : project?.name || "",
    tagline: data?.exists ? data.tagline || "" : "",
    description: data?.exists ? data.description || "" : "",
    techStack: data?.exists
      ? (data.techStack || []).join(", ")
      : (project?.technologies || []).slice(0, 15).join(", "),
    liveLink: data?.exists ? data.liveLink || "" : project?.liveLink || "",
  };
}

function ShowcaseEditor({ project }) {
  const projectId = project._id;
  const [showcase, setShowcase] = useState(null);
  const [form, setForm] = useState(() => makeFormFromShowcase(null, project));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getOwnerShowcase(projectId, { signal: controller.signal })
      .then((data) => {
        setShowcase(data);
        if (data?.exists) {
          setForm(makeFormFromShowcase(data, null));
        }
        setError("");
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load showcase draft.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [projectId]);

  const isHidden = showcase?.status === "hidden";

  async function handleSaveDraft(event) {
    event.preventDefault();
    setBusyAction("save");
    try {
      const payload = {
        title: form.title.trim(),
        tagline: form.tagline.trim(),
        description: form.description.trim(),
        techStack: form.techStack
          .split(",")
          .map((item) => item.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 15),
        liveLink: form.liveLink.trim(),
      };
      const updated = await saveOwnerShowcase(projectId, payload);
      setShowcase(updated);
      setForm(makeFormFromShowcase(updated, project));
      toast.success("Showcase draft saved");
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not save showcase draft."
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handlePublish() {
    setBusyAction("publish");
    try {
      const updated = await publishShowcase(projectId);
      setShowcase(updated);
      toast.success("Showcase published!");
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not publish showcase."
      );
    } finally {
      setBusyAction("");
    }
  }

  async function handleUnpublish() {
    setBusyAction("unpublish");
    try {
      const updated = await unpublishShowcase(projectId);
      setShowcase(updated);
      toast.success("Showcase moved back to draft");
    } catch (err) {
      toast.error(err.normalized?.message || "Could not unpublish showcase.");
    } finally {
      setBusyAction("");
    }
  }

  async function handleConfirmDelete() {
    setBusyAction("delete");
    try {
      await deleteOwnerShowcase(projectId);
      const fresh = await getOwnerShowcase(projectId);
      setShowcase(fresh);
      setForm(makeFormFromShowcase(fresh, project));
      setDeleteOpen(false);
      toast.success("Showcase deleted");
    } catch (err) {
      toast.error(err.normalized?.message || "Could not delete showcase.");
    } finally {
      setBusyAction("");
    }
  }

  if (loading) {
    return (
      <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/60 p-6 flex items-center gap-2 text-xs text-velvet-muted">
        <Loader2 className="w-4 h-4 animate-spin text-velvet-lavender" aria-hidden="true" />
        <span>Loading showcase settings...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-5 flex items-center gap-2 text-xs text-velvet-rose"
      >
        <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 sm:p-8 space-y-8">
      <PublishChecklist
        showcase={showcase}
        busyAction={busyAction}
        onPublish={handlePublish}
        onUnpublish={handleUnpublish}
        onDelete={() => setDeleteOpen(true)}
      />

      <form onSubmit={handleSaveDraft} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="showcase-title"
              className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
            >
              Title
            </label>
            <input
              id="showcase-title"
              type="text"
              required
              minLength={3}
              maxLength={80}
              disabled={isHidden}
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-sm text-velvet-ink focus:outline-none focus:border-velvet-lavender"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="showcase-live"
              className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
            >
              Live demo URL (optional)
            </label>
            <input
              id="showcase-live"
              type="url"
              disabled={isHidden}
              placeholder="https://your-app.example.com"
              value={form.liveLink}
              onChange={(e) => setForm((f) => ({ ...f, liveLink: e.target.value }))}
              className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="showcase-tagline"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Tagline ({form.tagline.length} / 120)
          </label>
          <input
            id="showcase-tagline"
            type="text"
            required
            minLength={10}
            maxLength={120}
            disabled={isHidden}
            placeholder="One crisp sentence explaining what your team built"
            value={form.tagline}
            onChange={(e) => setForm((f) => ({ ...f, tagline: e.target.value }))}
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="showcase-description"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Description ({form.description.length} / 3000)
          </label>
          <textarea
            id="showcase-description"
            required
            minLength={50}
            maxLength={3000}
            rows={5}
            disabled={isHidden}
            placeholder="Share the problem you solved, key features, and what your team learned..."
            value={form.description}
            onChange={(e) =>
              setForm((f) => ({ ...f, description: e.target.value }))
            }
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="showcase-tech"
            className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
          >
            Tech stack (comma-separated, up to 15)
          </label>
          <input
            id="showcase-tech"
            type="text"
            disabled={isHidden}
            placeholder="react, node, mongodb, tailwind"
            value={form.techStack}
            onChange={(e) => setForm((f) => ({ ...f, techStack: e.target.value }))}
            className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 font-mono text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
          />
        </div>

        {!isHidden && (
          <div className="pt-1">
            <button
              type="submit"
              disabled={Boolean(busyAction)}
              className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50 transition-colors"
            >
              {busyAction === "save" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{showcase?.exists ? "Save changes" : "Save draft"}</span>
            </button>
          </div>
        )}
      </form>

      <div className="border-t border-velvet-line/12 pt-6">
        <ScreenshotManager
          projectId={projectId}
          screenshots={showcase?.screenshots || []}
          disabled={isHidden}
          onUpdate={(updated) => setShowcase(updated)}
        />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        title="Delete this showcase?"
        description="This permanently removes the public showcase, its screenshots, likes, and bookmarks. Your project itself will stay safe."
        confirmLabel={busyAction === "delete" ? "Deleting..." : "Delete showcase"}
        busy={busyAction === "delete"}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}

export default ShowcaseEditor;
