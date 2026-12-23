import { useState } from "react";
import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";
import { formatCategory } from "../../utils/projectUtils";
import StatusPill from "./StatusPill";
import CompatibilityBadge from "../matching/CompatibilityBadge";
import ProjectBookmarkButton from "./ProjectBookmarkButton";

function ProjectCard({ project, onBookmarkChange }) {
  const memberCount = project.memberCount ?? project.members?.length ?? 0;
  const availablePositions =
    project.availablePositions ?? Math.max(0, (project.maxTeamSize || 0) - memberCount);
  const ownerName = project.owner?.name || "Unknown";
  const matchScore = project.match?.score ?? project.compatibility;

  const combinedTags = [
    ...(Array.isArray(project.requiredSkills) ? project.requiredSkills : []),
    ...(Array.isArray(project.technologies)
      ? project.technologies.filter((t) => !(project.requiredSkills || []).includes(t))
      : []),
  ];
  const visibleTags = combinedTags.slice(0, 3);
  const remainingTags = Math.max(0, combinedTags.length - visibleTags.length);

  const [prevBookmarkedProp, setPrevBookmarkedProp] = useState(Boolean(project.isBookmarked));
  const [bookmarkState, setBookmarkState] = useState({
    bookmarked: Boolean(project.isBookmarked),
    bookmarkCount: project.bookmarkCount || 0,
  });

  if (Boolean(project.isBookmarked) !== prevBookmarkedProp) {
    setPrevBookmarkedProp(Boolean(project.isBookmarked));
    setBookmarkState({
      bookmarked: Boolean(project.isBookmarked),
      bookmarkCount: project.bookmarkCount || 0,
    });
  }

  function handleBookmark(next) {
    setBookmarkState(next);
    if (onBookmarkChange) onBookmarkChange(project._id, next);
  }

  return (
    <article className="card-lift fade-in group relative flex flex-col justify-between gap-5 rounded-3xl border border-velvet-line/14 bg-velvet-card/75 hover:bg-velvet-elevated/85 hover:border-velvet-lavender/35 shadow-[inset_0_1px_0_rgb(255_255_255_/_0.05)] backdrop-blur-md p-6 focus-within:ring-2 focus-within:ring-velvet-lavender">
      <div className="space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusPill status={project.status} />
            {project.isPublished === false && (
              <span className="rounded-full border border-velvet-line/20 bg-velvet-surface px-2 py-0.5 font-mono text-[10px] text-velvet-subtle">
                Draft
              </span>
            )}
          </div>

          <div className="relative z-10 flex items-center gap-1.5 min-h-6 shrink-0">
            <CompatibilityBadge score={matchScore} />
            <ProjectBookmarkButton
              projectId={project._id}
              bookmarked={bookmarkState.bookmarked}
              bookmarkCount={bookmarkState.bookmarkCount}
              onChange={handleBookmark}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <h2 className="text-lg font-medium tracking-tight text-velvet-ink group-hover:text-velvet-lavender transition-colors line-clamp-1">
            <Link
              to={`/projects/${project._id}`}
              className="focus:outline-none after:absolute after:inset-0 after:rounded-3xl"
            >
              {project.name}
            </Link>
          </h2>
          <p className="text-sm leading-relaxed text-velvet-muted line-clamp-2">
            {project.shortDescription || project.description}
          </p>
        </div>

        <p className="font-mono text-[11px] text-velvet-subtle capitalize">
          {formatCategory(project.category)} · {project.difficulty}
          {availablePositions > 0 && project.status === "recruiting" && (
            <span className="text-velvet-rose"> · {availablePositions} open</span>
          )}
        </p>

        {visibleTags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {visibleTags.map((tag) => (
              <li
                key={tag}
                className="rounded-full border border-velvet-line/16 bg-velvet-bg/70 px-2.5 py-0.5 font-mono text-[11px] text-velvet-body"
              >
                {tag}
              </li>
            ))}
            {remainingTags > 0 && (
              <li className="rounded-full border border-velvet-line/14 bg-velvet-elevated px-2 py-0.5 font-mono text-[11px] text-velvet-muted">
                +{remainingTags}
              </li>
            )}
          </ul>
        )}
      </div>

      <div className="pt-4 border-t border-velvet-line/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
            {project.owner?.avatar ? (
              <img
                src={project.owner.avatar}
                alt=""
                loading="lazy"
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="font-mono text-[10px] font-semibold text-velvet-lavender">
                {getInitials(ownerName)}
              </span>
            )}
          </span>
          <span className="text-xs text-velvet-muted truncate">{ownerName}</span>
        </div>

        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-velvet-body shrink-0">
          <Users className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
          {memberCount} / {project.maxTeamSize}
        </span>
      </div>
    </article>
  );
}

export default ProjectCard;
