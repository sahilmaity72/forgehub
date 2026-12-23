import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { updateMyProfile } from "../../services/userService";
import { PROJECT_CATEGORIES } from "../../utils/projectUtils";
import BannerUpload from "./BannerUpload";
import StructuredSkillsEditor from "./StructuredSkillsEditor";
import PrivacyToggles from "./PrivacyToggles";

const inputClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender";

function ExtendedProfileSections() {
  const { user, updateUser } = useAuth();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    headline: user?.headline || "",
    location: user?.location || "",
    currentRole: user?.currentRole || "",
    portfolioUrl: user?.portfolioUrl || "",
    linkedinUrl: user?.linkedinUrl || "",
    leetcodeUsername: user?.leetcodeUsername || "",
    pinnedRepos: (user?.pinnedRepos || []).join(", "),
    skillDetails: Array.isArray(user?.skillDetails) ? user.skillDetails : [],
    preferredRoles: (user?.preferredRoles || []).join(", "),
    preferredCategories: Array.isArray(user?.preferredCategories) ? user.preferredCategories : [],
    preferredTeamSize: user?.preferredTeamSize ?? "",
    remotePreference: user?.remotePreference || "",
    weeklyHours: user?.weeklyHours ?? "",
    privacy: {
      showLocation: user?.privacy?.showLocation ?? true,
      showSocials: user?.privacy?.showSocials ?? true,
      showProjects: user?.privacy?.showProjects ?? true,
      showGithub: user?.privacy?.showGithub ?? true,
      isDiscoverable: user?.privacy?.isDiscoverable ?? true,
    },
    collabPreferences: {
      openToCollab: Boolean(user?.collabPreferences?.openToCollab),
      lookingForTeammates: Boolean(user?.collabPreferences?.lookingForTeammates),
      shortTerm: Boolean(user?.collabPreferences?.shortTerm),
      longTerm: Boolean(user?.collabPreferences?.longTerm),
      openSource: Boolean(user?.collabPreferences?.openSource),
    },
  });

  function toggleCategory(cat) {
    setForm((prev) => {
      const has = prev.preferredCategories.includes(cat);
      return {
        ...prev,
        preferredCategories: has
          ? prev.preferredCategories.filter((c) => c !== cat)
          : [...prev.preferredCategories, cat],
      };
    });
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        headline: form.headline.trim(),
        location: form.location.trim(),
        currentRole: form.currentRole.trim(),
        portfolioUrl: form.portfolioUrl.trim(),
        linkedinUrl: form.linkedinUrl.trim(),
        leetcodeUsername: form.leetcodeUsername.trim(),
        pinnedRepos: form.pinnedRepos
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4),
        skillDetails: form.skillDetails,
        preferredRoles: form.preferredRoles
          .split(",")
          .map((s) => s.trim().toLowerCase())
          .filter(Boolean)
          .slice(0, 20),
        preferredCategories: form.preferredCategories,
        preferredTeamSize: form.preferredTeamSize === "" ? null : Number(form.preferredTeamSize),
        remotePreference: form.remotePreference,
        weeklyHours: form.weeklyHours === "" ? null : Number(form.weeklyHours),
        privacy: form.privacy,
        collabPreferences: form.collabPreferences,
      };
      const updated = await updateMyProfile(payload);
      updateUser(updated);
      toast.success("Extended profile saved");
    } catch (err) {
      toast.error(err.normalized?.message || "Could not save extended profile.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <section id="banner" className="rounded-2xl bg-velvet-card/70 border border-velvet-line/14 p-5 sm:p-7 space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Profile banner</h2>
        <BannerUpload user={user} onUpdated={(u) => updateUser(u)} />
      </section>

      <section id="socials" className="rounded-2xl bg-velvet-card/70 border border-velvet-line/14 p-5 sm:p-7 space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Identity, Links &amp; LeetCode
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input type="text" maxLength={120} value={form.headline} onChange={(e) => setForm((f) => ({ ...f, headline: e.target.value }))} placeholder="Short headline (e.g. Full-stack React & Node dev)" aria-label="Short headline" className={inputClass} />
          <input type="text" maxLength={80} value={form.currentRole} onChange={(e) => setForm((f) => ({ ...f, currentRole: e.target.value }))} placeholder="Current role (e.g. CS Undergrad / Intern)" aria-label="Current role" className={inputClass} />
          <input type="text" maxLength={80} value={form.location} onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} placeholder="Location (optional)" aria-label="Location" className={inputClass} />
          <input type="url" value={form.portfolioUrl} onChange={(e) => setForm((f) => ({ ...f, portfolioUrl: e.target.value }))} placeholder="Portfolio URL (https://...)" aria-label="Portfolio URL" className={inputClass} />
          <input type="url" value={form.linkedinUrl} onChange={(e) => setForm((f) => ({ ...f, linkedinUrl: e.target.value }))} placeholder="LinkedIn URL (https://linkedin.com/in/...)" aria-label="LinkedIn URL" className={inputClass} />
          <input type="text" value={form.leetcodeUsername} onChange={(e) => setForm((f) => ({ ...f, leetcodeUsername: e.target.value }))} placeholder="LeetCode username (links profile only)" aria-label="LeetCode username" className={inputClass} />
        </div>
        <div className="space-y-1.5">
          <label htmlFor="pinned-repos" className="block font-mono text-[11px] text-velvet-subtle">
            Pinned GitHub repositories (comma-separated owner/repo, max 4)
          </label>
          <input id="pinned-repos" type="text" value={form.pinnedRepos} onChange={(e) => setForm((f) => ({ ...f, pinnedRepos: e.target.value }))} placeholder="facebook/react, sahilmaity72/forgehub" className={`${inputClass} font-mono text-xs`} />
        </div>
      </section>

      <section id="skills" className="rounded-2xl bg-velvet-card/70 border border-velvet-line/14 p-5 sm:p-7 space-y-4">
        <div className="space-y-1">
          <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Structured technical skills</h2>
          <p className="text-xs text-velvet-muted">
            Saving structured skills automatically syncs your flat skill tags used by Smart Matching.
          </p>
        </div>
        <StructuredSkillsEditor
          value={form.skillDetails}
          onChange={(next) => setForm((f) => ({ ...f, skillDetails: next }))}
        />
      </section>

      <section id="collaboration" className="rounded-2xl bg-velvet-card/70 border border-velvet-line/14 p-5 sm:p-7 space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Collaboration preferences</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <select value={form.remotePreference} onChange={(e) => setForm((f) => ({ ...f, remotePreference: e.target.value }))} aria-label="Remote preference" className={inputClass}>
            <option value="">Remote preference</option>
            <option value="remote">Remote</option>
            <option value="hybrid">Hybrid</option>
            <option value="in-person">In-person</option>
            <option value="flexible">Flexible</option>
          </select>
          <input type="number" min="2" max="20" value={form.preferredTeamSize} onChange={(e) => setForm((f) => ({ ...f, preferredTeamSize: e.target.value }))} placeholder="Preferred team size (2-20)" aria-label="Preferred team size" className={inputClass} />
          <input type="number" min="1" max="80" value={form.weeklyHours} onChange={(e) => setForm((f) => ({ ...f, weeklyHours: e.target.value }))} placeholder="Weekly hours (optional)" aria-label="Weekly availability hours" className={inputClass} />
        </div>
        <input type="text" value={form.preferredRoles} onChange={(e) => setForm((f) => ({ ...f, preferredRoles: e.target.value }))} placeholder="Preferred roles (e.g. frontend, backend, devops)" aria-label="Preferred roles" className={inputClass} />
        <div className="flex flex-wrap gap-2">
          {PROJECT_CATEGORIES.map((cat) => {
            const active = form.preferredCategories.includes(cat.value);
            return (
              <button
                key={cat.value}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCategory(cat.value)}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] transition-colors ${
                  active
                    ? "border-velvet-lavender/45 bg-velvet-lavender/15 text-velvet-lavender"
                    : "border-velvet-line/16 bg-velvet-surface text-velvet-muted"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className="pt-3 border-t border-velvet-line/10 space-y-2">
          <p className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
            Opt-in availability signals
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-velvet-body">
            {[
              { key: "openToCollab", label: "Open to collaboration" },
              { key: "lookingForTeammates", label: "Looking for teammates" },
              { key: "shortTerm", label: "Available for short-term projects" },
              { key: "longTerm", label: "Available for long-term projects" },
              { key: "openSource", label: "Interested in open-source projects" },
            ].map((item) => (
              <label key={item.key} className="inline-flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={Boolean(form.collabPreferences?.[item.key])}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      collabPreferences: {
                        ...f.collabPreferences,
                        [item.key]: e.target.checked,
                      },
                    }))
                  }
                  className="w-4 h-4 rounded border-velvet-line/30 bg-velvet-bg accent-velvet-lavender"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </section>

      <section id="privacy" className="rounded-2xl bg-velvet-card/70 border border-velvet-line/14 p-5 sm:p-7 space-y-4">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Public profile privacy</h2>
        <PrivacyToggles value={form.privacy} onChange={(next) => setForm((f) => ({ ...f, privacy: next }))} />
      </section>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-6 py-2.5 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
        >
          {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Save className="w-3.5 h-3.5" aria-hidden="true" />}
          <span>{saving ? "Saving..." : "Save extended profile"}</span>
        </button>
      </div>
    </form>
  );
}

export default ExtendedProfileSections;
