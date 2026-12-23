import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ExternalLink, GitBranch, Loader2, UserX } from "lucide-react";
import {
  getPublicProfile,
  getPublicProfileByUsername,
} from "../services/userService";
import { useAuth } from "../context/AuthContext";
import ProfileHeader from "../components/profile/ProfileHeader";
import SkillBadgeList from "../components/profile/SkillBadgeList";
import ProjectList from "../components/profile/ProjectList";
import ShowcaseCard from "../components/showcase/ShowcaseCard";
import GithubProfileSection from "../components/github/GithubProfileSection";
import ReportButton from "../components/moderation/ReportButton";

function DeveloperProfile() {
  const { id, username } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    async function load() {
      setLoading(true);
      setNotFound(false);
      setError("");
      try {
        const data = username
          ? await getPublicProfileByUsername(username)
          : await getPublicProfile(id);
        if (isActive) setProfile(data);
      } catch (err) {
        if (!isActive) return;
        const status = err.response?.status;
        if (status === 400 || status === 404) setNotFound(true);
        else setError(err.normalized?.message || "Could not load developer profile.");
      } finally {
        if (isActive) setLoading(false);
      }
    }

    load();
    return () => { isActive = false; };
  }, [id, username]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
        <p className="text-sm">Loading developer profile...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <UserX className="w-10 h-10 text-velvet-subtle mx-auto" aria-hidden="true" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">Developer not found</h1>
        <p className="text-sm text-velvet-muted">
          This profile link may be invalid or the developer no longer exists.
        </p>
        <Link
          to="/dashboard"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Back to Dashboard
        </Link>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center">
        <div role="alert" className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3">
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
          <p className="text-sm text-velvet-rose">{error}</p>
        </div>
      </main>
    );
  }

  const pinnedRepos = Array.isArray(profile?.pinnedRepos) ? profile.pinnedRepos : [];
  const showcases = Array.isArray(profile?.completedShowcases) ? profile.completedShowcases : [];

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 space-y-8">
      <ProfileHeader user={profile} label="ForgeHub · Public Profile" />

      <div className="flex justify-end">
        <ReportButton
          targetType="user"
          targetId={profile?._id}
          targetLabel={profile?.name}
          isOwn={Boolean(user?._id && String(user._id) === String(profile?._id))}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        <aside className="md:col-span-4 space-y-6 md:border-r md:border-velvet-line/12 md:pr-6">
          <section className="space-y-2">
            <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">About</h2>
            {profile?.bio ? (
              <p className="text-sm leading-relaxed text-velvet-body whitespace-pre-line">{profile.bio}</p>
            ) : (
              <p className="text-sm text-velvet-faint">No bio shared yet.</p>
            )}
          </section>

          <SkillBadgeList title="Skills" items={profile?.skills} emptyText="No skills listed yet." />
          <SkillBadgeList title="Interests" items={profile?.interests} emptyText="No interests listed yet." accent="rose" />

          {(profile?.remotePreference || profile?.weeklyHours || profile?.preferredTeamSize) && (
            <section className="space-y-2">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Collaboration</h2>
              <div className="space-y-1 text-xs text-velvet-body">
                {profile.remotePreference && <p className="capitalize">Mode: {profile.remotePreference}</p>}
                {profile.weeklyHours && <p>Weekly hours: {profile.weeklyHours}h</p>}
                {profile.preferredTeamSize && <p>Preferred team size: {profile.preferredTeamSize}</p>}
              </div>
            </section>
          )}
        </aside>

        <div className="md:col-span-8 space-y-8">
          <ProjectList projects={profile?.previousProjects} emptyText="No public projects shared yet." />

          {pinnedRepos.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
                Pinned repositories
              </h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pinnedRepos.map((fullName) => (
                  <li key={fullName}>
                    <a
                      href={`https://github.com/${fullName}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-2 rounded-2xl border border-velvet-line/16 bg-velvet-card/70 hover:border-velvet-lavender/40 px-4 py-3 text-xs font-mono text-velvet-ink transition-colors"
                    >
                      <span className="inline-flex items-center gap-2 truncate">
                        <GitBranch className="w-3.5 h-3.5 text-velvet-lavender shrink-0" aria-hidden="true" />
                        <span className="truncate">{fullName}</span>
                      </span>
                      <ExternalLink className="w-3 h-3 text-velvet-subtle shrink-0" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {showcases.length > 0 && (
            <section className="space-y-4">
              <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
                Completed showcases
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {showcases.map((item) => (
                  <ShowcaseCard key={item.slug} item={item} showActions={false} />
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {profile?.githubUsername && (
        <GithubProfileSection
          username={profile.githubUsername}
          linked={Boolean(profile.githubLinkedAt)}
        />
      )}
    </main>
  );
}

export default DeveloperProfile;
