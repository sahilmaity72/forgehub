import { ExternalLink } from "lucide-react";
import { isValidHttpUrl } from "../../utils/profileUtils";

function ProjectList({
  projects = [],
  emptyText = "No previous projects added yet.",
}) {
  return (
    <section className="space-y-4">
      <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
        Previous projects
      </h2>

      {projects.length > 0 ? (
        <ol className="divide-y divide-velvet-line/12 border-t border-b border-velvet-line/12">
          {projects.map((project, index) => {
            const number = String(index + 1).padStart(2, "0");
            const safeLink =
              project.link && isValidHttpUrl(project.link)
                ? project.link
                : null;

            return (
              <li
                key={`${project.title}-${index}`}
                className="py-5 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3"
              >
                <div className="flex items-start gap-4 min-w-0">
                  <span className="font-mono text-xs text-velvet-rose pt-1 shrink-0">
                    {number}
                  </span>
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-medium text-velvet-ink wrap-break-word">
                      {project.title}
                    </h3>
                    {project.description && (
                      <p className="text-sm leading-relaxed text-velvet-muted wrap-break-word">
                        {project.description}
                      </p>
                    )}
                  </div>
                </div>

                {safeLink && (
                  <a
                    href={safeLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-mono text-xs text-velvet-lavender hover:text-velvet-ink transition-colors shrink-0 sm:pl-4 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
                  >
                    <span>Visit</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-velvet-faint">{emptyText}</p>
      )}
    </section>
  );
}

export default ProjectList;
