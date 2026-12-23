import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import {
  OPEN_POSITION_ROLES,
  PROJECT_CATEGORIES,
  PROJECT_DIFFICULTIES,
  PROJECT_STATUSES,
  validateProjectForm,
} from "../../utils/projectUtils";
import SkillTagInput from "../profile/SkillTagInput";

const inputClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60";

const sectionClass =
  "rounded-2xl bg-velvet-card/70 border border-velvet-line/14 backdrop-blur-md p-5 sm:p-7 space-y-5";

function ProjectForm({
  initialValues,
  currentMemberCount = 1,
  submitLabel = "Create project",
  submitting = false,
  serverError = "",
  onSubmit,
  onCancel,
}) {
  const [form, setForm] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [initialSnapshot] = useState(() => JSON.stringify(initialValues));

  const isDirty = useMemo(
    () => JSON.stringify(form) !== initialSnapshot,
    [form, initialSnapshot]
  );

  useEffect(() => {
    if (!isDirty || submitting) return;
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, submitting]);

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  }

  function handleCancel() {
    if (
      isDirty &&
      !window.confirm("You have unsaved changes. Leave without saving?")
    ) {
      return;
    }
    onCancel();
  }

  function handleSubmit(event) {
    event.preventDefault();
    const validationErrors = validateProjectForm(form, currentMemberCount);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      name: form.name.trim(),
      shortDescription: (form.shortDescription || "").trim(),
      description: form.description.trim(),
      goals: (form.goals || "").trim(),
      expectedOutcomes: (form.expectedOutcomes || "").trim(),
      category: form.category,
      difficulty: form.difficulty,
      status: form.status,
      visibility: form.visibility || "public",
      isPublished: form.isPublished ?? true,
      maxTeamSize: Number(form.maxTeamSize),
      openPositions: Array.isArray(form.openPositions) ? form.openPositions : [],
      requiredSkills: form.requiredSkills,
      technologies: form.technologies,
      githubRepo: form.githubRepo.trim(),
      liveLink: form.liveLink.trim(),
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {serverError && (
        <div
          role="alert"
          aria-live="polite"
          className="flex items-start gap-2 rounded-xl border border-velvet-rose/35 bg-velvet-rose/10 px-4 py-3 text-sm text-velvet-rose"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <section className={sectionClass}>
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Basics
        </h2>

        <div className="space-y-1.5">
          <label htmlFor="proj-name" className="block text-sm font-medium text-velvet-body">
            Project name
          </label>
          <input
            id="proj-name"
            type="text"
            value={form.name}
            onChange={(e) => setField("name", e.target.value)}
            placeholder="PulseBoard API Monitor"
            aria-invalid={Boolean(errors.name)}
            className={inputClass}
          />
          {errors.name && (
            <p aria-live="polite" className="text-xs text-velvet-rose">
              {errors.name}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="proj-short-desc" className="block text-sm font-medium text-velvet-body">
              Short summary <span className="text-velvet-faint font-normal">(optional)</span>
            </label>
            <span className="font-mono text-xs text-velvet-subtle">
              {(form.shortDescription || "").length} / 160
            </span>
          </div>
          <input
            id="proj-short-desc"
            type="text"
            maxLength={160}
            value={form.shortDescription || ""}
            onChange={(e) => setField("shortDescription", e.target.value)}
            placeholder="One-line summary shown on project cards"
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="proj-description" className="block text-sm font-medium text-velvet-body">
              Description
            </label>
            <span className="font-mono text-xs text-velvet-subtle">
              {form.description.length} / 2000
            </span>
          </div>
          <textarea
            id="proj-description"
            rows={5}
            value={form.description}
            onChange={(e) => setField("description", e.target.value)}
            placeholder="Describe what you're building, goals, and who would be a great fit."
            aria-invalid={Boolean(errors.description)}
            className={`${inputClass} resize-y`}
          />
          {errors.description && (
            <p aria-live="polite" className="text-xs text-velvet-rose">
              {errors.description}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="proj-category" className="block text-sm font-medium text-velvet-body">
              Category
            </label>
            <select
              id="proj-category"
              value={form.category}
              onChange={(e) => setField("category", e.target.value)}
              className={inputClass}
            >
              {PROJECT_CATEGORIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-difficulty" className="block text-sm font-medium text-velvet-body">
              Difficulty
            </label>
            <select
              id="proj-difficulty"
              value={form.difficulty}
              onChange={(e) => setField("difficulty", e.target.value)}
              className={inputClass}
            >
              {PROJECT_DIFFICULTIES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="proj-goals" className="block text-sm font-medium text-velvet-body">
              Project goals <span className="text-velvet-faint font-normal">(optional)</span>
            </label>
            <textarea
              id="proj-goals"
              rows={3}
              maxLength={1000}
              value={form.goals || ""}
              onChange={(e) => setField("goals", e.target.value)}
              placeholder="What problem does this solve?"
              className={`${inputClass} resize-y`}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="proj-outcomes" className="block text-sm font-medium text-velvet-body">
              Expected outcomes <span className="text-velvet-faint font-normal">(optional)</span>
            </label>
            <textarea
              id="proj-outcomes"
              rows={3}
              maxLength={1000}
              value={form.expectedOutcomes || ""}
              onChange={(e) => setField("expectedOutcomes", e.target.value)}
              placeholder="Demo app, published package, hackathon submission..."
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Skills &amp; technologies
        </h2>
        <SkillTagInput
          id="proj-skills"
          label="Required skills"
          tags={form.requiredSkills}
          onChange={(next) => setField("requiredSkills", next)}
          placeholder="react, api design, testing..."
        />
        <SkillTagInput
          id="proj-tech"
          label="Technologies"
          tags={form.technologies}
          onChange={(next) => setField("technologies", next)}
          placeholder="express, mongodb, tailwindcss..."
        />
      </section>

      <section className={sectionClass}>
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Team &amp; status
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-1.5">
            <label htmlFor="proj-size" className="block text-sm font-medium text-velvet-body">
              Max team size
            </label>
            <input
              id="proj-size"
              type="number"
              min={Math.max(2, currentMemberCount)}
              max={20}
              value={form.maxTeamSize}
              onChange={(e) => setField("maxTeamSize", e.target.value)}
              aria-invalid={Boolean(errors.maxTeamSize)}
              className={`${inputClass} font-mono`}
            />
            {errors.maxTeamSize && (
              <p aria-live="polite" className="text-xs text-velvet-rose">
                {errors.maxTeamSize}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="proj-status" className="block text-sm font-medium text-velvet-body">
              Status
            </label>
            <select
              id="proj-status"
              value={form.status}
              onChange={(e) => setField("status", e.target.value)}
              className={inputClass}
            >
              {PROJECT_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="proj-visibility" className="block text-sm font-medium text-velvet-body">
              Visibility
            </label>
            <select
              id="proj-visibility"
              value={form.visibility || "public"}
              onChange={(e) => setField("visibility", e.target.value)}
              className={inputClass}
            >
              <option value="public">Public (discoverable when published)</option>
              <option value="private">Private (owner &amp; members only)</option>
            </select>
          </div>

          <div className="space-y-1.5 flex items-end">
            <label className="inline-flex items-center gap-2.5 text-sm text-velvet-body cursor-pointer select-none pb-2.5">
              <input
                type="checkbox"
                checked={form.isPublished ?? true}
                onChange={(e) => setField("isPublished", e.target.checked)}
                className="w-4 h-4 rounded border-velvet-line/30 bg-velvet-bg accent-velvet-lavender"
              />
              <span>Publish immediately (uncheck to save as draft)</span>
            </label>
          </div>
        </div>

        <div className="space-y-2 pt-2 border-t border-velvet-line/10">
          <p className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
            Open team positions (optional)
          </p>
          <div className="flex flex-wrap gap-2">
            {OPEN_POSITION_ROLES.map((pos) => {
              const existing = (form.openPositions || []).find((p) => p.role === pos.value);
              const active = Boolean(existing);
              return (
                <button
                  key={pos.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    const current = form.openPositions || [];
                    const next = active
                      ? current.filter((p) => p.role !== pos.value)
                      : [...current, { role: pos.value, count: 1 }];
                    setField("openPositions", next);
                  }}
                  className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                    active
                      ? "border-velvet-lavender/45 bg-velvet-lavender/15 text-velvet-lavender"
                      : "border-velvet-line/16 bg-velvet-surface text-velvet-muted"
                  }`}
                >
                  {pos.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className={sectionClass}>
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Links (optional)
        </h2>
        <div className="space-y-1.5">
          <label htmlFor="proj-github" className="block text-sm font-medium text-velvet-body">
            GitHub repository
          </label>
          <input
            id="proj-github"
            type="url"
            value={form.githubRepo}
            onChange={(e) => setField("githubRepo", e.target.value)}
            placeholder="https://github.com/owner/repo"
            aria-invalid={Boolean(errors.githubRepo)}
            className={`${inputClass} font-mono text-xs`}
          />
          {errors.githubRepo && (
            <p aria-live="polite" className="text-xs text-velvet-rose">
              {errors.githubRepo}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="proj-live" className="block text-sm font-medium text-velvet-body">
            Live link
          </label>
          <input
            id="proj-live"
            type="url"
            value={form.liveLink}
            onChange={(e) => setField("liveLink", e.target.value)}
            placeholder="https://myproject.example.com"
            aria-invalid={Boolean(errors.liveLink)}
            className={`${inputClass} font-mono text-xs`}
          />
          {errors.liveLink && (
            <p aria-live="polite" className="text-xs text-velvet-rose">
              {errors.liveLink}
            </p>
          )}
        </div>
      </section>

      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-2">
        <button
          type="button"
          onClick={handleCancel}
          disabled={submitting}
          className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-card px-6 py-2.5 text-sm font-medium text-velvet-body disabled:opacity-50 transition-colors"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-7 py-2.5 text-sm font-semibold text-velvet-lavender-ink disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-velvet-glow/20 transition-all"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>{submitting ? "Saving..." : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}

export default ProjectForm;
