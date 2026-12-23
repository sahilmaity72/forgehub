import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertCircle, Loader2, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getMyProfile, updateMyProfile } from "../services/userService";
import {
  GITHUB_USERNAME_REGEX,
  isValidHttpUrl,
} from "../utils/profileUtils";
import AvatarUpload from "../components/profile/AvatarUpload";
import SkillTagInput from "../components/profile/SkillTagInput";
import LinkGithubForm from "../components/github/LinkGithubForm";
import ExtendedProfileSections from "../components/profile/ExtendedProfileSections";

const MAX_PROJECTS = 10;

const inputClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60";

const sectionClass =
  "rounded-2xl bg-velvet-card/70 border border-velvet-line/14 backdrop-blur-md p-5 sm:p-7 space-y-5";

function toFormState(user) {
  return {
    name: user?.name || "",
    bio: user?.bio || "",
    skills: Array.isArray(user?.skills) ? user.skills : [],
    interests: Array.isArray(user?.interests) ? user.interests : [],
    experienceLevel: user?.experienceLevel || "beginner",
    availability: user?.availability || "available",
    githubUsername: user?.githubUsername || "",
    previousProjects: Array.isArray(user?.previousProjects)
      ? user.previousProjects.map((p) => ({
          title: p.title || "",
          description: p.description || "",
          link: p.link || "",
        }))
      : [],
  };
}

function validateForm(form) {
  const errors = {};
  const trimmedName = form.name.trim();
  if (trimmedName.length < 2 || trimmedName.length > 60) {
    errors.name = "Name must be between 2 and 60 characters";
  }

  if (form.bio.trim().length > 500) {
    errors.bio = "Bio must be at most 500 characters";
  }

  const gh = form.githubUsername.trim();
  if (gh && !GITHUB_USERNAME_REGEX.test(gh)) {
    errors.githubUsername =
      "Use 1-39 letters, digits, or single hyphens (no leading/trailing hyphen)";
  }

  const projectErrors = [];
  form.previousProjects.forEach((project, idx) => {
    const itemErr = {};
    const title = project.title.trim();
    if (!title || title.length > 80) {
      itemErr.title = "Title is required (max 80 characters)";
    }
    if (project.description.trim().length > 300) {
      itemErr.description = "Description must be at most 300 characters";
    }
    const link = project.link.trim();
    if (link && !isValidHttpUrl(link)) {
      itemErr.link = "Link must be a valid http(s) URL";
    }
    if (Object.keys(itemErr).length > 0) projectErrors[idx] = itemErr;
  });

  if (projectErrors.length > 0) errors.previousProjects = projectErrors;
  return errors;
}

function EditProfile() {
  const navigate = useNavigate();
  const { user, updateUser } = useAuth();

  const [form, setForm] = useState(null);
  const [initialSnapshot, setInitialSnapshot] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let isActive = true;
    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const data = await getMyProfile();
        if (isActive) {
          const initial = toFormState(data);
          setForm(initial);
          setInitialSnapshot(JSON.stringify(initial));
          updateUser(data);
        }
      } catch (err) {
        if (isActive) {
          setLoadError(
            err.normalized?.message ||
              err.response?.data?.message ||
              "Could not load your profile."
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
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const isDirty = useMemo(() => {
    if (!form || !initialSnapshot) return false;
    return JSON.stringify(form) !== initialSnapshot;
  }, [form, initialSnapshot]);

  useEffect(() => {
    if (!isDirty) return;
    function handleBeforeUnload(event) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  function setField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
    if (serverError) setServerError("");
  }

  function updateProjectRow(index, field, value) {
    setForm((prev) => {
      const next = prev.previousProjects.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      );
      return { ...prev, previousProjects: next };
    });
    if (errors.previousProjects?.[index]?.[field]) {
      setErrors((prev) => {
        const nextList = [...(prev.previousProjects || [])];
        nextList[index] = { ...nextList[index], [field]: undefined };
        return { ...prev, previousProjects: nextList };
      });
    }
  }

  function addProjectRow() {
    if (form.previousProjects.length >= MAX_PROJECTS) return;
    setField("previousProjects", [
      ...form.previousProjects,
      { title: "", description: "", link: "" },
    ]);
  }

  function removeProjectRow(index) {
    setField(
      "previousProjects",
      form.previousProjects.filter((_, i) => i !== index)
    );
    if (errors.previousProjects) {
      setErrors((prev) => ({ ...prev, previousProjects: undefined }));
    }
  }

  function handleCancel() {
    if (
      isDirty &&
      !window.confirm("You have unsaved changes. Leave without saving?")
    ) {
      return;
    }
    navigate("/profile");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError("");

    const validationErrors = validateForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setServerError("Please fix the highlighted fields before saving.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        bio: form.bio.trim(),
        skills: form.skills,
        interests: form.interests,
        experienceLevel: form.experienceLevel,
        availability: form.availability,
        githubUsername: form.githubUsername.trim(),
        previousProjects: form.previousProjects.map((p) => ({
          title: p.title.trim(),
          description: p.description.trim(),
          link: p.link.trim(),
        })),
      };

      const updated = await updateMyProfile(payload);
      updateUser(updated);
      setInitialSnapshot(JSON.stringify(toFormState(updated)));
      toast.success("Profile updated");
      navigate("/profile", { replace: true });
    } catch (err) {
      const message =
        err.normalized?.message ||
        err.response?.data?.message ||
        "Could not save profile changes.";
      setServerError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
        <p className="text-sm">Loading editor...</p>
      </div>
    );
  }

  if (loadError || !form) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center">
        <div
          role="alert"
          className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{loadError}</p>
        </div>
      </div>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Profile settings
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          Edit your{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            profile
          </span>
        </h1>
      </header>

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

      <section id="avatar" className={sectionClass}>
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Avatar
        </h2>
        <AvatarUpload user={user} onUpdated={(updated) => updateUser(updated)} />
      </section>

      <section className={sectionClass}>
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Link GitHub account
        </h2>
        <LinkGithubForm
          user={user}
          onUpdated={(updated) => {
            updateUser(updated);
            setForm((prev) =>
              prev ? { ...prev, githubUsername: updated.githubUsername || "" } : prev
            );
          }}
        />
      </section>

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <section id="basic" className={sectionClass}>
          <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Basics
          </h2>

          <div className="space-y-1.5">
            <label htmlFor="profile-name" className="block text-sm font-medium text-velvet-body">
              Display name
            </label>
            <input
              id="profile-name"
              type="text"
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
              aria-invalid={Boolean(errors.name)}
              className={inputClass}
            />
            {errors.name && (
              <p aria-live="polite" className="text-xs text-velvet-rose">
                {errors.name}
              </p>
            )}
          </div>

          <div id="about" className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="profile-bio" className="block text-sm font-medium text-velvet-body">
                Bio
              </label>
              <span className="font-mono text-xs text-velvet-subtle">
                {form.bio.length} / 500
              </span>
            </div>
            <textarea
              id="profile-bio"
              rows={4}
              value={form.bio}
              onChange={(e) => setField("bio", e.target.value)}
              placeholder="Share what you're learning, building, and looking for in a team."
              aria-invalid={Boolean(errors.bio)}
              className={`${inputClass} resize-y`}
            />
            {errors.bio && (
              <p aria-live="polite" className="text-xs text-velvet-rose">
                {errors.bio}
              </p>
            )}
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Skills &amp; interests
          </h2>
          <SkillTagInput
            id="profile-skills"
            label="Skills"
            tags={form.skills}
            onChange={(next) => setField("skills", next)}
            placeholder="react, node.js, python..."
          />
          <SkillTagInput
            id="profile-interests"
            label="Interests"
            tags={form.interests}
            onChange={(next) => setField("interests", next)}
            placeholder="open source, devtools, ai..."
          />
        </section>

        <section className={sectionClass}>
          <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Experience &amp; availability
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="profile-level" className="block text-sm font-medium text-velvet-body">
                Experience level
              </label>
              <select
                id="profile-level"
                value={form.experienceLevel}
                onChange={(e) => setField("experienceLevel", e.target.value)}
                className={inputClass}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="profile-availability" className="block text-sm font-medium text-velvet-body">
                Availability
              </label>
              <select
                id="profile-availability"
                value={form.availability}
                onChange={(e) => setField("availability", e.target.value)}
                className={inputClass}
              >
                <option value="available">Available</option>
                <option value="limited">Limited</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>
          </div>
        </section>

        <section className={sectionClass}>
          <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            GitHub
          </h2>
          <div className="space-y-1.5">
            <label htmlFor="profile-github" className="block text-sm font-medium text-velvet-body">
              GitHub username
            </label>
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-sm text-velvet-faint"
              >
                @
              </span>
              <input
                id="profile-github"
                type="text"
                value={form.githubUsername}
                onChange={(e) => setField("githubUsername", e.target.value)}
                placeholder="octocat"
                aria-invalid={Boolean(errors.githubUsername)}
                className={`${inputClass} pl-8 font-mono`}
              />
            </div>
            {errors.githubUsername && (
              <p aria-live="polite" className="text-xs text-velvet-rose">
                {errors.githubUsername}
              </p>
            )}
            <p className="text-[11px] text-velvet-faint">
              Changing this username manually clears the &ldquo;Linked on ForgeHub&rdquo; badge until you check and link it again.
            </p>
          </div>
        </section>

        <section id="projects" className={sectionClass}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
              Previous projects ({form.previousProjects.length} / {MAX_PROJECTS})
            </h2>
            <button
              type="button"
              onClick={addProjectRow}
              disabled={form.previousProjects.length >= MAX_PROJECTS}
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-bg px-3.5 py-1.5 text-xs font-medium text-velvet-ink disabled:opacity-50 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add project</span>
            </button>
          </div>

          {form.previousProjects.length === 0 ? (
            <p className="text-sm text-velvet-faint">
              No projects added yet. Add a build to show teammates what you've
              worked on.
            </p>
          ) : (
            <div className="space-y-4">
              {form.previousProjects.map((project, index) => {
                const rowErr = errors.previousProjects?.[index] || {};
                return (
                  <div
                    key={index}
                    className="rounded-xl border border-velvet-line/14 bg-velvet-surface/70 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-velvet-rose">
                        Project {String(index + 1).padStart(2, "0")}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeProjectRow(index)}
                        aria-label={`Remove project ${index + 1}`}
                        className="inline-flex items-center gap-1 text-xs text-velvet-muted hover:text-velvet-rose transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`project-title-${index}`}
                        className="block text-xs font-medium text-velvet-body"
                      >
                        Title
                      </label>
                      <input
                        id={`project-title-${index}`}
                        type="text"
                        value={project.title}
                        onChange={(e) =>
                          updateProjectRow(index, "title", e.target.value)
                        }
                        placeholder="PulseBoard Studio"
                        className={inputClass}
                      />
                      {rowErr.title && (
                        <p className="text-xs text-velvet-rose">
                          {rowErr.title}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`project-desc-${index}`}
                        className="block text-xs font-medium text-velvet-body"
                      >
                        Description
                      </label>
                      <textarea
                        id={`project-desc-${index}`}
                        rows={2}
                        value={project.description}
                        onChange={(e) =>
                          updateProjectRow(index, "description", e.target.value)
                        }
                        placeholder="What it does and your role on the team."
                        className={`${inputClass} resize-y`}
                      />
                      {rowErr.description && (
                        <p className="text-xs text-velvet-rose">
                          {rowErr.description}
                        </p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor={`project-link-${index}`}
                        className="block text-xs font-medium text-velvet-body"
                      >
                        Link (optional)
                      </label>
                      <input
                        id={`project-link-${index}`}
                        type="url"
                        value={project.link}
                        onChange={(e) =>
                          updateProjectRow(index, "link", e.target.value)
                        }
                        placeholder="https://github.com/..."
                        className={`${inputClass} font-mono text-xs`}
                      />
                      {rowErr.link && (
                        <p className="text-xs text-velvet-rose">
                          {rowErr.link}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={handleCancel}
            disabled={saving}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-card px-6 py-2.5 text-sm font-medium text-velvet-body disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-7 py-2.5 text-sm font-semibold text-velvet-lavender-ink disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-velvet-glow/20 transition-all"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>{saving ? "Saving..." : "Save changes"}</span>
          </button>
        </div>
      </form>

      <div className="pt-4 border-t border-velvet-line/12 space-y-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Extended profile
          </p>
          <p className="text-xs text-velvet-muted">
            Banner, links, LeetCode, structured skills, collaboration preferences, and privacy settings. Saved separately below.
          </p>
        </div>
        <ExtendedProfileSections />
      </div>
    </main>
  );
}

export default EditProfile;
