import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Trash2, X } from "lucide-react";
import {
  TASK_COLUMNS,
  TASK_PRIORITIES,
  toDateInputValue,
} from "../../utils/taskUtils";
import ConfirmDialog from "../projects/ConfirmDialog";

const inputClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60";

function buildInitial(task) {
  return {
    title: task?.title || "",
    description: task?.description || "",
    status: task?.status || "todo",
    priority: task?.priority || "medium",
    assignee: task?.assignee?._id || "",
    dueDate: toDateInputValue(task?.dueDate),
  };
}

function TaskDialog({
  open,
  task = null,
  members = [],
  canDelete = false,
  onSave,
  onDelete,
  onClose,
}) {
  const isEdit = Boolean(task?._id);
  const [form, setForm] = useState(() => buildInitial(task));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open || confirmDeleteOpen) return;
    const previouslyFocused = document.activeElement;
    function handleKeyDown(event) {
      if (event.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, [open, confirmDeleteOpen, saving, onClose]);

  if (!open) return null;

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (serverError) setServerError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    const title = form.title.trim();
    if (title.length < 1 || title.length > 100) {
      nextErrors.title = "Title is required (max 100 characters)";
    }
    if (form.description.trim().length > 1000) {
      nextErrors.description = "Description must be at most 1000 characters";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    setServerError("");
    const result = await onSave({
      title,
      description: form.description.trim(),
      status: form.status,
      priority: form.priority,
      assignee: form.assignee || null,
      dueDate: form.dueDate || null,
    });
    setSaving(false);

    if (result?.error) {
      setServerError(result.error);
    }
  }

  async function handleConfirmDelete() {
    if (!onDelete || !task) return;
    setDeleting(true);
    await onDelete(task._id);
    setDeleting(false);
    setConfirmDeleteOpen(false);
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-velvet-bg/75 backdrop-blur-sm overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-dialog-title"
        onClick={() => {
          if (!saving) onClose();
        }}
      >
        <form
          onSubmit={handleSubmit}
          noValidate
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg rounded-3xl border border-velvet-line/20 bg-velvet-card p-6 sm:p-7 shadow-2xl shadow-black/60 space-y-4 my-8"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="task-dialog-title" className="text-xl font-medium text-velvet-ink">
              {isEdit ? "Edit task" : "New task"}
            </h2>
            <div className="flex items-center gap-2">
              {/* UI convenience only: server enforces 403 unless owner or creator. */}
              {isEdit && canDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="inline-flex items-center gap-1 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-3 py-1 text-xs font-medium text-velvet-rose transition-colors"
                >
                  <Trash2 className="w-3 h-3" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                disabled={saving}
                aria-label="Close dialog"
                className="rounded-full p-1.5 text-velvet-muted hover:text-velvet-ink hover:bg-velvet-elevated disabled:opacity-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {serverError && (
            <div
              role="alert"
              aria-live="polite"
              className="flex items-start gap-2 rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 px-3.5 py-2.5 text-xs text-velvet-rose"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="task-title" className="block text-xs font-medium text-velvet-body">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              autoFocus
              value={form.title}
              onChange={(e) => setField("title", e.target.value)}
              placeholder="Implement drag-and-drop move endpoint"
              aria-invalid={Boolean(errors.title)}
              className={inputClass}
            />
            {errors.title && (
              <p aria-live="polite" className="text-xs text-velvet-rose">
                {errors.title}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="task-desc" className="font-medium text-velvet-body">
                Description
              </label>
              <span className="font-mono text-velvet-subtle">
                {form.description.length} / 1000
              </span>
            </div>
            <textarea
              id="task-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setField("description", e.target.value)}
              placeholder="Notes, acceptance criteria, or links..."
              className={`${inputClass} resize-y`}
            />
            {errors.description && (
              <p aria-live="polite" className="text-xs text-velvet-rose">
                {errors.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="task-status" className="block text-xs font-medium text-velvet-body">
                Status
              </label>
              <select
                id="task-status"
                value={form.status}
                onChange={(e) => setField("status", e.target.value)}
                className={inputClass}
              >
                {TASK_COLUMNS.map((col) => (
                  <option key={col.key} value={col.key}>
                    {col.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="task-priority" className="block text-xs font-medium text-velvet-body">
                Priority
              </label>
              <select
                id="task-priority"
                value={form.priority}
                onChange={(e) => setField("priority", e.target.value)}
                className={inputClass}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="task-assignee" className="block text-xs font-medium text-velvet-body">
                Assignee
              </label>
              <select
                id="task-assignee"
                value={form.assignee}
                onChange={(e) => setField("assignee", e.target.value)}
                className={inputClass}
              >
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member._id} value={member._id}>
                    {member.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="task-due" className="block text-xs font-medium text-velvet-body">
                Due date (UTC)
              </label>
              <input
                id="task-due"
                type="date"
                value={form.dueDate}
                onChange={(e) => setField("dueDate", e.target.value)}
                className={`${inputClass} font-mono text-xs`}
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2 text-xs font-medium text-velvet-body disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-6 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-60"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{saving ? "Saving..." : isEdit ? "Save task" : "Create task"}</span>
            </button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete this task?"
        description={`"${task?.title}" will be permanently removed from this board.`}
        confirmLabel={deleting ? "Deleting..." : "Delete task"}
        busy={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </>
  );
}

export default TaskDialog;
