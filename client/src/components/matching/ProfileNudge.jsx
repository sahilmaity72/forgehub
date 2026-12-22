import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";

function ProfileNudge() {
  return (
    <div className="rounded-2xl border border-velvet-line/18 bg-velvet-card/70 backdrop-blur-md p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
      <div className="flex items-start gap-3.5 min-w-0">
        <span className="w-9 h-9 rounded-xl bg-velvet-lavender/12 border border-velvet-line/25 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-velvet-lavender" aria-hidden="true" />
        </span>
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-velvet-ink">
            Add skills to see how well you match
          </p>
          <p className="text-xs text-velvet-muted">
            Your match scores depend on your profile skills, interests, level,
            and availability.
          </p>
        </div>
      </div>

      <Link
        to="/profile/edit"
        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-card"
      >
        <span>Add skills</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}

export default ProfileNudge;
