import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, Loader2, UserX } from "lucide-react";
import { getPublicProfile } from "../services/userService";
import { useAuth } from "../context/AuthContext";
import ProfileHeader from "../components/profile/ProfileHeader";
import SkillBadgeList from "../components/profile/SkillBadgeList";
import ProjectList from "../components/profile/ProjectList";
import GithubProfileSection from "../components/github/GithubProfileSection";
import ReportButton from "../components/moderation/ReportButton";

function DeveloperProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    async function loadPublicProfile() {
      setLoading(true);
      setNotFound(false);
      setError("");
      try {
        const data = await getPublicProfile(id);
        if (isActive) setProfile(data);
      } catch (err) {
        if (!isActive) return;
        const status = err.response?.status;
        if (status === 400 || status === 404) {
          setNotFound(true);
        } else {
          setError(
            err.normalized?.message ||
              err.response?.data?.message ||
              "Could not load developer profile."
          );
        }
      } finally {
        if (isActive) setLoading(false);
      }
    }

    loadPublicProfile();
    return () => {
      isActive = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
        <p className="text-sm">Loading developer profile...</p>
      </div>
    );
  }

  if (notFound) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <UserX className="w-10 h-10 text-velvet-subtle mx-auto" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          Developer not found
        </h1>
        <p className="text-sm text-velvet-muted">
          This profile link may be invalid or the developer no longer exists.
        </p>
        <Link
          to="/dashboard"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
        >
          Back to Dashboard
        </Link>
      </main>
    );
  }

  if (error) {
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
            <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
              About
            </h2>
            {profile?.bio ? (
              <p className="text-sm leading-relaxed text-velvet-body whitespace-pre-line">
                {profile.bio}
              </p>
            ) : (
              <p className="text-sm text-velvet-faint">No bio shared yet.</p>
            )}
          </section>

          <SkillBadgeList
            title="Skills"
            items={profile?.skills}
            emptyText="No skills listed yet."
          />

          <SkillBadgeList
            title="Interests"
            items={profile?.interests}
            emptyText="No interests listed yet."
            accent="rose"
          />
        </aside>

        <div className="md:col-span-8">
          <ProjectList
            projects={profile?.previousProjects}
            emptyText="No public projects shared yet."
          />
        </div>
      </div>

      <GithubProfileSection
        username={profile?.githubUsername}
        linked={Boolean(profile?.githubLinkedAt)}
      />
    </main>
  );
}

export default DeveloperProfile;
