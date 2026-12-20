import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const primaryBtnClass =
  "inline-flex items-center justify-center gap-2 rounded-full bg-[#dfd2ff] hover:bg-[#ece4ff] px-7 py-3 text-sm font-semibold text-[#161124] shadow-lg shadow-[#7c5cbf]/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0c15]";

const secondaryBtnClass =
  "inline-flex items-center justify-center rounded-full bg-[#1c1729]/60 hover:bg-[#272038]/80 border border-[#d8c6ff]/20 px-7 py-3 text-sm font-medium text-[#e9e0ff] backdrop-blur-md transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0c15]";

function HeroSection() {
  const { user, loading } = useAuth();

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden py-24 sm:py-36 px-5"
    >
      {/* Soft Midnight Velvet lavender & dusty-rose ambient mesh */}
      <div
        aria-hidden="true"
        className="velvet-mesh pointer-events-none absolute inset-0"
      />

      <div className="relative max-w-4xl mx-auto text-center">
        <p className="inline-flex items-center gap-2 rounded-full border border-[#d8c6ff]/20 bg-[#1c1729]/55 backdrop-blur-md px-4 py-1.5 text-xs text-[#cfc6e6]">
          <span
            aria-hidden="true"
            className="w-1.5 h-1.5 rounded-full bg-[#f6c6db]"
          />
          Discover · Match · Form Teams · Build · Showcase
        </p>

        <h1
          id="hero-heading"
          className="mt-8 text-5xl sm:text-6xl lg:text-7xl font-medium tracking-[-0.03em] leading-[1.06] text-[#f7f4fc]"
        >
          Find your people.{" "}
          <span className="block font-serif italic font-normal text-[#dfd2ff] text-[1.08em] tracking-[-0.01em] mt-1">
            Craft something real.
          </span>
        </h1>

        <p className="mt-6 max-w-xl mx-auto text-base sm:text-lg leading-relaxed text-[#aea5c4]">
          A calmer place to meet developers who complement your skills, form
          focused teams, and ship portfolio-ready work together.
        </p>

        <div className="mt-10 min-h-12 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          {!loading &&
            (user ? (
              <Link to="/dashboard" className={primaryBtnClass}>
                <span>Go to Dashboard</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            ) : (
              <>
                <Link to="/register" className={primaryBtnClass}>
                  <span>Get Started</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link to="/login" className={secondaryBtnClass}>
                  Sign in
                </Link>
              </>
            ))}
        </div>
      </div>
    </section>
  );
}

export default HeroSection;
