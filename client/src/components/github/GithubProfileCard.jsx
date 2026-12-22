import { ExternalLink, Info, Users } from "lucide-react";
import { safeAvatarUrl, safeGithubUrl } from "../../utils/githubUtils";

function GithubProfileCard({ ghUser, linked = false }) {
  if (!ghUser) return null;
  const avatar = safeAvatarUrl(ghUser.avatarUrl);
  const profileUrl = safeGithubUrl(ghUser.htmlUrl);
  const joinedYear = ghUser.createdAt
    ? new Date(ghUser.createdAt).getFullYear()
    : null;

  return (
    <article className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          {avatar && (
            <img
              src={avatar}
              alt={`${ghUser.login}'s GitHub avatar`}
              className="w-12 h-12 rounded-full border border-velvet-line/25 object-cover shrink-0"
            />
          )}
          <div className="min-w-0">
            <h3 className="text-base font-medium text-velvet-ink truncate">
              {ghUser.name || ghUser.login}
            </h3>
            {profileUrl ? (
              <a
                href={profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono text-xs text-velvet-lavender hover:text-velvet-ink transition-colors"
              >
                <span>@{ghUser.login}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>
            ) : (
              <span className="font-mono text-xs text-velvet-subtle">@{ghUser.login}</span>
            )}
          </div>
        </div>

        {linked && (
          <span
            title="Linked means the username exists. It does not prove ownership."
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-lavender/30 bg-velvet-lavender/10 px-3 py-1 font-mono text-[11px] text-velvet-lavender"
          >
            <Info className="w-3 h-3 shrink-0" aria-hidden="true" />
            <span>Linked on ForgeHub</span>
          </span>
        )}
      </div>

      {linked && (
        <p className="text-[11px] text-velvet-faint">
          Linked means the username exists on GitHub. It does not prove ownership.
        </p>
      )}

      {ghUser.bio && (
        <p className="text-sm leading-relaxed text-velvet-body">{ghUser.bio}</p>
      )}

      <dl className="flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs text-velvet-muted pt-1 border-t border-velvet-line/10">
        <div className="inline-flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
          <dt className="sr-only">Followers</dt>
          <dd>{ghUser.followers} followers</dd>
        </div>
        <div>
          <dt className="sr-only">Following</dt>
          <dd>{ghUser.following} following</dd>
        </div>
        <div>
          <dt className="sr-only">Public repositories</dt>
          <dd>{ghUser.publicRepos} public repos</dd>
        </div>
        {joinedYear && !Number.isNaN(joinedYear) && (
          <div>
            <dt className="sr-only">Member since</dt>
            <dd>Since {joinedYear}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

export default GithubProfileCard;
