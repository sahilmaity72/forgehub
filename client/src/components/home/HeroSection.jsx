import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const primaryBtnClass =
  "group inline-flex items-center justify-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-7 py-3 text-sm font-semibold text-velvet-lavender-ink shadow-lg shadow-velvet-glow/25 hover:shadow-velvet-glow/40 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-bg";

const secondaryBtnClass =
  "inline-flex items-center justify-center rounded-full bg-velvet-card/65 hover:bg-velvet-elevated/90 border border-velvet-line/20 hover:border-velvet-line/35 px-7 py-3 text-sm font-medium text-velvet-ink backdrop-blur-md active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/60 focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-bg";

function HeroSection() {
  const { user, loading } = useAuth();

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden py-20 sm:py-28 px-5"
    >
      <div
        aria-hidden="true"
        className="velvet-mesh pointer-events-none absolute inset-0"
      />

      <div className="relative max-w-4xl mx-auto text-center fade-in">
        <p className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-card/60 backdrop-blur-md px-4 py-1.5 text-xs text-velvet-body shadow-[inset_0_1px_0_rgb(255_255_255_/_0.05)]">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-velvet-rose"
          />
          Discover · Match · Form Teams · Build · Showcase
        </p>

        <h1
          id="hero-heading"
          className="mt-7 text-5xl sm:text-6xl lg:text-7xl font-medium tracking-[-0.03em] leading-[1.05] text-velvet-ink"
        >
          Find your people.{" "}
          <span className="block font-serif italic font-normal text-velvet-lavender text-[1.08em] tracking-[-0.01em] mt-1">
            Craft something real.
          </span>
        </h1>

        <p className="mt-6 max-w-xl mx-auto text-base sm:text-lg leading-relaxed text-velvet-muted">
          A calmer place to meet developers who complement your skills, form
          focused teams, and ship portfolio-ready work together.
        </p>

        <div className="mt-9 min-h-12 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          {!loading &&
            (user ? (
              <Link to="/dashboard" className={primaryBtnClass}>
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link to="/register" className={primaryBtnClass}>
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
                <Link to="/login" className={secondaryBtnClass}>
                  Sign in
                </Link>
              </>
            ))}
        </div>

        {/* Minimal trust & capability strip to balance the fold */}
        <div className="mt-14 pt-8 border-t border-velvet-line/10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs font-mono text-velvet-subtle">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-velvet-lavender" />
            Rule-based smart matching
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-velvet-rose" />
            Kanban &amp; real-time chat
          </span>
          <Link
            to="/showcase"
            className="inline-flex items-center gap-2 hover:text-velvet-lavender transition-colors"
          >
            <span aria-hidden="true" className="w-1 h-1 rounded-full bg-velvet-lavender" />
            Public project showcases →
          </Link>
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
