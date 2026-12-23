import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Loader2, Sparkles } from "lucide-react";
import { getRecommendedDevelopers } from "../../services/projectService";
import { getInitials } from "../../utils/profileUtils";
import CompatibilityBadge from "../matching/CompatibilityBadge";

function RecommendedDevelopers({ projectId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    getRecommendedDevelopers(projectId, 6, { signal: controller.signal })
      .then((data) => setItems(data.developers || []))
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load teammate suggestions.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [projectId]);

  return (
    <section
      aria-labelledby="recommended-devs-heading"
      className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 sm:p-7 space-y-5"
    >
      <div className="flex items-center gap-2.5">
        <Sparkles className="w-4 h-4 text-velvet-rose" aria-hidden="true" />
        <h2
          id="recommended-devs-heading"
          className="text-base font-medium text-velvet-ink"
        >
          Recommended developers for this team
        </h2>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-velvet-muted">
          <Loader2 className="w-4 h-4 animate-spin text-velvet-lavender" aria-hidden="true" />
          <span>Finding strong matches...</span>
        </div>
      ) : error ? (
        <div role="alert" className="flex items-center gap-2 text-xs text-velvet-rose">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : items.length === 0 ? (
        <p className="text-xs text-velvet-muted">
          No eligible developer recommendations yet.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((entry) => {
            const dev = entry.developer;
            const profileUrl = dev.username
              ? `/u/${encodeURIComponent(dev.username)}`
              : `/developers/${dev._id}`;

            return (
              <Link
                key={dev._id}
                to={profileUrl}
                className="rounded-2xl border border-velvet-line/14 bg-velvet-surface/80 hover:border-velvet-lavender/35 p-4 space-y-3 transition-colors"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
                      {dev.avatar ? (
                        <img src={dev.avatar} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <span className="font-mono text-[10px] font-semibold text-velvet-lavender">
                          {getInitials(dev.name)}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-velvet-ink truncate">{dev.name}</p>
                      <p className="font-mono text-[11px] text-velvet-subtle capitalize truncate">
                        {dev.currentRole || dev.experienceLevel}
                      </p>
                    </div>
                  </div>
                  <CompatibilityBadge score={entry.score} />
                </div>

                {entry.reasons?.length > 0 && (
                  <p className="text-xs text-velvet-muted line-clamp-2">
                    {entry.reasons[0]}
                  </p>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {(entry.matchedSkills || []).slice(0, 3).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-velvet-lavender/30 bg-velvet-lavender/10 px-2 py-0.5 font-mono text-[10px] text-velvet-lavender"
                    >
                      {skill}
                    </span>
                  ))}
                  {(entry.missingSkills || []).slice(0, 2).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full border border-velvet-rose/25 bg-velvet-rose/10 px-2 py-0.5 font-mono text-[10px] text-velvet-rose"
                    >
                      Missing: {skill}
                    </span>
                  ))}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default RecommendedDevelopers;
