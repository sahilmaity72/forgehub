import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ExternalLink, Loader2, MailWarning, Pencil, Settings } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { resendVerification } from "../services/authService";
import { getMyProfile } from "../services/userService";
import { computeProfileCompleteness } from "../utils/profileUtils";
import ProfileHeader from "../components/profile/ProfileHeader";
import CompletenessRing from "../components/profile/CompletenessRing";
import SkillBadgeList from "../components/profile/SkillBadgeList";
import ProjectList from "../components/profile/ProjectList";
import GithubProfileSection from "../components/github/GithubProfileSection";

function Profile() {
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [resending, setResending] = useState(false);

  async function handleResendVerification() {
    setResending(true);
    try {
      const res = await resendVerification();
      toast.success(res.message || "Verification link sent");
    } catch (err) {
      toast.error(
        err.normalized?.message || "Could not resend verification email."
      );
    } finally {
      setResending(false);
    }
  }

  useEffect(() => {
    let isActive = true;

    async function loadProfile() {
      setLoading(true);
      setError("");
      try {
        const data = await getMyProfile();
        if (isActive) {
          setProfile(data);
          updateUser(data);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err.normalized?.message ||
              err.response?.data?.message ||
              "Could not load your profile."
          );
        }
      } finally {
        if (isActive) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      isActive = false;
    };
  }, [reloadKey, updateUser]);

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" />
        <p className="text-sm">Loading your profile...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-lg mx-auto px-5 py-20 text-center space-y-4">
        <div
          role="alert"
          className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
          <p className="text-sm text-velvet-rose">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((prev) => prev + 1)}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const { percent, missing } = computeProfileCompleteness(profile);

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 space-y-8">
      <ProfileHeader
        user={profile}
        label="ForgeHub · My Developer Pass"
        action={
          <div className="flex flex-wrap items-center gap-2">
            {profile?.username && (
              <Link
                to={`/u/${encodeURIComponent(profile.username)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-card px-4 py-2.5 text-xs font-medium text-velvet-body hover:text-velvet-ink transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Public link</span>
              </Link>
            )}
            <Link
              to="/settings/account"
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-card px-4 py-2.5 text-xs font-medium text-velvet-body hover:text-velvet-ink transition-colors"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Account</span>
            </Link>
            <Link
              to="/profile/edit"
              className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2.5 text-xs font-semibold text-velvet-lavender-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-card"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Edit profile</span>
            </Link>
          </div>
        }
      />

      {profile && !profile.emailVerified && (
        <section
          role="status"
          className="rounded-2xl border border-velvet-rose/30 bg-velvet-rose/10 px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs text-velvet-ink">
            <MailWarning className="w-4 h-4 text-velvet-rose shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Your email (<span className="font-mono">{profile.email}</span>) is not verified yet.
              In development, verification links are logged to the server console.
            </span>
          </div>
          <button
            type="button"
            disabled={resending}
            onClick={handleResendVerification}
            className="shrink-0 rounded-full border border-velvet-rose/40 bg-velvet-rose/18 hover:bg-velvet-rose/28 px-4 py-1.5 text-xs font-semibold text-velvet-rose disabled:opacity-50 transition-colors"
          >
            {resending ? "Sending..." : "Resend verification"}
          </button>
        </section>
      )}

      {percent < 100 && (
        <section className="rounded-2xl bg-velvet-surface/90 border border-velvet-line/14 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-5">
          <CompletenessRing percent={percent} size={84} />
          <div className="space-y-2.5 min-w-0">
            <h2 className="text-base font-medium text-velvet-ink">
              Complete your profile to stand out
            </h2>
            <p className="text-xs text-velvet-muted">
              Missing fields help teammates evaluate skill overlap and build
              trust faster.
            </p>
            <div className="flex flex-wrap gap-2">
              {missing.map((item) => (
                <Link
                  key={item.key}
                  to={item.href || "/profile/edit"}
                  className="rounded-full border border-velvet-rose/30 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-3 py-1 font-mono text-xs text-velvet-rose transition-colors"
                >
                  + {item.label}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Editorial split body */}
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
              <p className="text-sm text-velvet-faint">
                No bio added yet. Tell teammates what you love to build.
              </p>
            )}
          </section>

          <SkillBadgeList
            title="Skills"
            items={profile?.skills}
            emptyText="Add skills so matching can pair you well."
          />

          <SkillBadgeList
            title="Interests"
            items={profile?.interests}
            emptyText="Add topics you're excited to explore."
            accent="rose"
          />
        </aside>

        <div className="md:col-span-8">
          <ProjectList
            projects={profile?.previousProjects}
            emptyText="Showcase up to 10 past builds or side projects."
          />
        </div>
      </div>

      <GithubProfileSection
        username={profile?.githubUsername}
        linked={Boolean(profile?.githubLinkedAt)}
        isOwnProfile
      />
    </main>
  );
}

export default Profile;
