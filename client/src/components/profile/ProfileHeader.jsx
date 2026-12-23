import { Code2, ExternalLink, GitBranch, Globe, MapPin } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";
import { safeExternalUrl } from "../../utils/imageUrl";

const AVAILABILITY_DOT = {
  available: "bg-velvet-rose",
  limited: "bg-velvet-lavender",
  unavailable: "bg-velvet-faint",
};

function ProfileHeader({ user, label = "ForgeHub · Developer Pass", action }) {
  const availability = user?.availability || "available";
  const level = user?.experienceLevel || "beginner";
  const dotClass = AVAILABILITY_DOT[availability] || AVAILABILITY_DOT.available;
  const joinDate = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
      })
    : null;

  const safePortfolio = safeExternalUrl(user?.portfolioUrl);
  const safeLinkedin = safeExternalUrl(user?.linkedinUrl);
  const safeBanner = safeExternalUrl(user?.banner);

  return (
    <header className="relative overflow-hidden rounded-3xl bg-velvet-card/75 border border-velvet-line/20 backdrop-blur-xl shadow-2xl shadow-black/40">
      {safeBanner && (
        <div className="w-full h-32 sm:h-44 overflow-hidden border-b border-velvet-line/14 bg-velvet-surface">
          <img
            src={safeBanner}
            alt={`${user?.name || "Developer"}'s banner`}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="relative p-6 sm:p-8 space-y-5">
        {!safeBanner && (
          <div
            aria-hidden="true"
            className="velvet-mesh pointer-events-none absolute inset-0 opacity-70"
          />
        )}

        <div className="relative flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            {label}
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-bg/60 px-3 py-1 font-mono text-xs text-velvet-body capitalize">
            <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
            {availability}
          </span>
        </div>

        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border border-velvet-line/40 bg-velvet-lavender/15 flex items-center justify-center shrink-0 shadow-lg shadow-velvet-glow/25">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={`${user.name || "Developer"}'s avatar`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-mono text-lg sm:text-xl font-semibold text-velvet-lavender">
                  {getInitials(user?.name)}
                </span>
              )}
            </div>

            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="font-serif italic text-3xl sm:text-4xl font-normal text-velvet-ink truncate">
                  {user?.name || "Developer"}
                </h1>
                {user?.username && (
                  <span className="font-mono text-xs text-velvet-subtle">
                    @{user.username}
                  </span>
                )}
              </div>

              {user?.headline && (
                <p className="text-sm text-velvet-body">{user.headline}</p>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-velvet-muted">
                <span className="capitalize">{user?.currentRole || level}</span>
                {user?.location && (
                  <span className="inline-flex items-center gap-1 text-velvet-subtle">
                    <MapPin className="w-3 h-3" aria-hidden="true" />
                    {user.location}
                  </span>
                )}
                {joinDate && (
                  <span className="text-velvet-subtle">Joined {joinDate}</span>
                )}
              </div>
            </div>
          </div>

          {action && <div className="shrink-0">{action}</div>}
        </div>

        {(safePortfolio || safeLinkedin || user?.githubUsername || user?.leetcodeUsername) && (
          <div className="relative flex flex-wrap items-center gap-2 pt-2 border-t border-velvet-line/10">
            {user?.githubUsername && (
              <a
                href={`https://github.com/${encodeURIComponent(user.githubUsername)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-surface px-3 py-1 font-mono text-[11px] text-velvet-lavender hover:text-velvet-ink"
              >
                <GitBranch className="w-3 h-3" aria-hidden="true" />
                <span>GitHub: {user.githubUsername}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
            {user?.leetcodeUsername && (
              <a
                href={`https://leetcode.com/u/${encodeURIComponent(user.leetcodeUsername)}/`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-surface px-3 py-1 font-mono text-[11px] text-velvet-rose hover:text-velvet-ink"
              >
                <Code2 className="w-3 h-3" aria-hidden="true" />
                <span>LeetCode: {user.leetcodeUsername}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
            {safePortfolio && (
              <a
                href={safePortfolio}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-surface px-3 py-1 font-mono text-[11px] text-velvet-body hover:text-velvet-ink"
              >
                <Globe className="w-3 h-3" aria-hidden="true" />
                <span>Portfolio</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
            {safeLinkedin && (
              <a
                href={safeLinkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-surface px-3 py-1 font-mono text-[11px] text-velvet-body hover:text-velvet-ink"
              >
                <span>LinkedIn</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export default ProfileHeader;
