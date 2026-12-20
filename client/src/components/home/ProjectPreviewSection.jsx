import { Sparkles, Users } from "lucide-react";

const SAMPLE_PROJECT = {
  repo: "forgehub/pulseboard",
  title: "PulseBoard Studio",
  summary:
    "Open-source API uptime monitor with quiet incident alerts and elegant public status pages for indie makers.",
  techStack: ["React", "Node.js", "MongoDB", "Tailwind CSS"],
  members: ["AK", "MR", "SL"],
  openSlots: 2,
  openRoles: "Backend Dev · UI Designer",
  matchScore: 89,
};

function ProjectPreviewSection() {
  const totalSlots = SAMPLE_PROJECT.members.length + SAMPLE_PROJECT.openSlots;

  return (
    <section
      aria-labelledby="preview-heading"
      className="relative overflow-hidden py-20 sm:py-28 px-5 border-t border-[#d8c6ff]/8"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-xl h-72 rounded-full bg-[#7c5cbf]/15 blur-3xl"
      />

      <div className="relative max-w-6xl mx-auto">
        <div className="text-center max-w-xl mx-auto">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#9b90b5]">
            Preview
          </p>
          <h2
            id="preview-heading"
            className="mt-2 text-3xl sm:text-4xl font-medium tracking-[-0.02em] text-[#f7f4fc]"
          >
            Matches that feel{" "}
            <span className="font-serif italic font-normal text-[#f6c6db]">
              curated
            </span>
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#aea5c4]">
            A static preview using mock data to illustrate project matching.
          </p>
        </div>

        <article className="mt-12 max-w-2xl mx-auto rounded-3xl bg-[#191525]/65 border border-[#d8c6ff]/16 backdrop-blur-xl p-7 sm:p-9 shadow-2xl shadow-black/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#9b90b5]">
              {SAMPLE_PROJECT.repo} · Mock preview
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f6c6db]/35 bg-[#f6c6db]/12 px-3 py-1 font-mono text-xs font-medium text-[#f6c6db]">
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              {SAMPLE_PROJECT.matchScore}% match
            </span>
          </div>

          <h3 className="mt-6 text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#f7f4fc]">
            {SAMPLE_PROJECT.title}
          </h3>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#aea5c4]">
            {SAMPLE_PROJECT.summary}
          </p>

          {/* Subtle velvet compatibility meter */}
          <div className="mt-7">
            <div className="flex items-center justify-between font-mono text-xs text-[#9b90b5]">
              <span>Compatibility</span>
              <span className="text-[#dfd2ff]">
                {SAMPLE_PROJECT.matchScore} / 100
              </span>
            </div>
            <div
              aria-hidden="true"
              className="mt-2 h-1.5 w-full rounded-full bg-white/7 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-[#dfd2ff] to-[#f6c6db]"
                style={{ width: `${SAMPLE_PROJECT.matchScore}%` }}
              />
            </div>
          </div>

          <ul
            aria-label="Technologies used"
            className="mt-6 flex flex-wrap gap-2"
          >
            {SAMPLE_PROJECT.techStack.map((tech) => (
              <li
                key={tech}
                className="rounded-full bg-white/5 border border-[#d8c6ff]/12 px-3 py-1 text-xs text-[#d6cde8]"
              >
                {tech}
              </li>
            ))}
          </ul>

          <div className="mt-7 pt-5 border-t border-[#d8c6ff]/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex -space-x-2" aria-hidden="true">
                {SAMPLE_PROJECT.members.map((initials) => (
                  <span
                    key={initials}
                    className="w-8 h-8 rounded-full bg-[#dfd2ff]/15 border border-[#d8c6ff]/25 flex items-center justify-center text-[11px] font-medium text-[#e9e0ff]"
                  >
                    {initials}
                  </span>
                ))}
                <span className="w-8 h-8 rounded-full bg-white/4 border border-dashed border-[#d8c6ff]/30 flex items-center justify-center text-[10px] text-[#aea5c4]">
                  +{SAMPLE_PROJECT.openSlots}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-sm text-[#d6cde8]">
                <Users
                  className="w-3.5 h-3.5 text-[#dfd2ff]"
                  aria-hidden="true"
                />
                {SAMPLE_PROJECT.members.length} / {totalSlots} joined
              </span>
            </div>
            <span className="text-xs text-[#9b90b5]">
              Open: {SAMPLE_PROJECT.openRoles}
            </span>
          </div>
        </article>
      </div>
    </section>
  );
}

export default ProjectPreviewSection;
