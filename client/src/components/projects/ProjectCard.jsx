import { Link } from "react-router-dom";
import { Users } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";
import { formatCategory } from "../../utils/projectUtils";
import StatusPill from "./StatusPill";
import CompatibilityBadge from "../matching/CompatibilityBadge";

function TagPreview({ items = [], tone = "lavender", maxVisible = 3 }) {
  if (!items.length) return null;
  const visible = items.slice(0, maxVisible);
  const remaining = items.length - visible.length;
  const chipClass =
    tone === "rose"
      ? "border-velvet-rose/25 bg-velvet-rose/8 text-velvet-rose"
      : "border-velvet-line/16 bg-velvet-bg/70 text-velvet-body";

  return (
    <ul className="flex flex-wrap gap-1.5">
      {visible.map((item) => (
        <li
          key={item}
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${chipClass}`}
        >
          {item}
        </li>
      ))}
      {remaining > 0 && (
        <li className="rounded-full border border-velvet-line/14 bg-velvet-elevated px-2 py-0.5 font-mono text-[11px] text-velvet-muted">
          +{remaining}
        </li>
      )}
    </ul>
  );
}

function ProjectCard({ project }) {
  const memberCount = project.memberCount ?? project.members?.length ?? 0;
  const ownerName = project.owner?.name || "Unknown";

  return (
    <Link
      to={`/projects/${project._id}`}
      className="group flex flex-col justify-between gap-5 rounded-3xl border border-velvet-line/14 bg-velvet-card/70 hover:bg-velvet-elevated/80 hover:border-velvet-line/30 backdrop-blur-md p-6 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
    >
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <StatusPill status={project.status} />
          <div className="min-h-6 shrink-0">
            <CompatibilityBadge score={project.compatibility} />
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="text-lg font-medium tracking-tight text-velvet-ink group-hover:text-velvet-lavender transition-colors line-clamp-1">
            {project.name}
          </h2>
          <p className="text-sm leading-relaxed text-velvet-muted line-clamp-3">
            {project.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-velvet-subtle">
          <span className="rounded-md border border-velvet-line/14 bg-velvet-surface px-2 py-0.5">
            {formatCategory(project.category)}
          </span>
          <span className="rounded-md border border-velvet-line/14 bg-velvet-surface px-2 py-0.5 capitalize">
            {project.difficulty}
          </span>
        </div>

        <div className="space-y-2">
          <TagPreview items={project.requiredSkills} tone="lavender" maxVisible={3} />
          <TagPreview items={project.technologies} tone="rose" maxVisible={2} />
        </div>
      </div>

      <div className="pt-4 border-t border-velvet-line/10 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
            {project.owner?.avatar ? (
              <img
                src={project.owner.avatar}
                alt=""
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
    </Link>
  );
}

export default ProjectCard;
