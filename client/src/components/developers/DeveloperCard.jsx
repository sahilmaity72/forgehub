import { Link } from "react-router-dom";
import { MapPin } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";

const AVAILABILITY_TONE = {
  available: "bg-velvet-rose",
  limited: "bg-velvet-lavender",
  unavailable: "bg-velvet-faint",
};

function DeveloperCard({ developer }) {
  const skills = Array.isArray(developer.skills) ? developer.skills.slice(0, 4) : [];
  const remaining = Math.max(0, (developer.skills?.length || 0) - skills.length);
  const dotClass = AVAILABILITY_TONE[developer.availability] || AVAILABILITY_TONE.available;
  const profileUrl = developer.username
    ? `/u/${encodeURIComponent(developer.username)}`
    : `/developers/${developer._id}`;
  const prefs = developer.collabPreferences || {};

  const badges = [];
  if (prefs.openToCollab) badges.push("Open to collab");
  if (prefs.lookingForTeammates) badges.push("Seeking team");
  if (prefs.openSource) badges.push("Open source");
  if (prefs.shortTerm) badges.push("Short-term");
  if (prefs.longTerm) badges.push("Long-term");

  return (
    <Link
      to={profileUrl}
      className="card-lift fade-in group flex flex-col justify-between gap-4 rounded-3xl border border-velvet-line/14 bg-velvet-card/70 hover:bg-velvet-elevated/80 hover:border-velvet-lavender/30 p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-full overflow-hidden border border-velvet-line/30 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
              {developer.avatar ? (
                <img
                  src={developer.avatar}
                  alt=""
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-mono text-xs font-semibold text-velvet-lavender">
                  {getInitials(developer.name)}
                </span>
              )}
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-medium text-velvet-ink group-hover:text-velvet-lavender transition-colors truncate">
                {developer.name}
              </h2>
              <p className="font-mono text-[11px] text-velvet-subtle truncate">
                {developer.username ? `@${developer.username}` : developer.currentRole || developer.experienceLevel}
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-bg/60 px-2.5 py-0.5 font-mono text-[10px] text-velvet-body capitalize shrink-0">
            <span aria-hidden="true" className={`w-1.5 h-1.5 rounded-full ${dotClass}`} />
            {developer.availability || "available"}
          </span>
        </div>

        {(developer.headline || developer.bio) && (
          <p className="text-xs leading-relaxed text-velvet-muted line-clamp-2">
            {developer.headline || developer.bio}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] text-velvet-subtle">
          <span className="rounded-md border border-velvet-line/14 bg-velvet-surface px-2 py-0.5 capitalize">
            {developer.experienceLevel || "beginner"}
          </span>
          {developer.location && (
            <span className="inline-flex items-center gap-1 rounded-md border border-velvet-line/14 bg-velvet-surface px-2 py-0.5">
              <MapPin className="w-2.5 h-2.5" aria-hidden="true" />
              {developer.location}
            </span>
          )}
        </div>

        {skills.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {skills.map((skill) => (
              <li
                key={skill}
                className="rounded-full border border-velvet-line/16 bg-velvet-bg/70 px-2.5 py-0.5 font-mono text-[11px] text-velvet-body"
              >
                {skill}
              </li>
            ))}
            {remaining > 0 && (
              <li className="rounded-full border border-velvet-line/14 bg-velvet-elevated px-2 py-0.5 font-mono text-[11px] text-velvet-muted">
                +{remaining}
              </li>
            )}
          </ul>
        )}
      </div>

      {badges.length > 0 && (
        <div className="pt-3 border-t border-velvet-line/10 flex flex-wrap gap-1.5">
          {badges.slice(0, 3).map((label) => (
            <span
              key={label}
              className="rounded-full border border-velvet-rose/30 bg-velvet-rose/10 px-2.5 py-0.5 font-mono text-[10px] text-velvet-rose"
            >
              {label}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}

export default DeveloperCard;
