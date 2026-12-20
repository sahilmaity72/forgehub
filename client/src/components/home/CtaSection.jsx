import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../context/AuthContext";

function CtaSection() {
  const { user, loading } = useAuth();

  return (
    <section
      aria-labelledby="cta-heading"
      className="py-20 sm:py-28 px-5 border-t border-[#d8c6ff]/8"
    >
      <div className="relative overflow-hidden max-w-4xl mx-auto rounded-3xl bg-[#191525]/60 border border-[#d8c6ff]/16 backdrop-blur-xl px-6 py-16 sm:px-14 sm:py-20 text-center">
        <div
          aria-hidden="true"
          className="velvet-mesh pointer-events-none absolute inset-0 opacity-80"
        />

        <div className="relative">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#cfc6e6]">
            Begin
          </p>
          <h2
            id="cta-heading"
            className="mt-3 text-3xl sm:text-5xl font-medium tracking-[-0.02em] leading-tight text-[#f7f4fc]"
          >
            Build something{" "}
            <span className="font-serif italic font-normal text-[#dfd2ff]">
              worth sharing.
            </span>
          </h2>
          <p className="mt-4 max-w-md mx-auto text-sm sm:text-base leading-relaxed text-[#aea5c4]">
            Create your ForgeHub account and meet teammates who care about craft
            as much as you do.
          </p>

          <div className="mt-9 min-h-12 flex justify-center">
            {!loading && (
              <Link
                to={user ? "/dashboard" : "/register"}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#dfd2ff] hover:bg-[#ece4ff] px-8 py-3 text-sm font-semibold text-[#161124] shadow-lg shadow-[#7c5cbf]/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#191525]"
              >
                <span>{user ? "Go to Dashboard" : "Get Started"}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export default CtaSection;
