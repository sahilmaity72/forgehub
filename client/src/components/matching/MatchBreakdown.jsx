import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import CompatibilityBadge from "./CompatibilityBadge";

function FactorRow({ label, factor, children }) {
  const points = factor?.points ?? 0;
  const max = factor?.max ?? 0;
  const width = max > 0 ? Math.min(100, (points / max) * 100) : 0;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-velvet-ink">{label}</span>
        <span className="font-mono text-velvet-muted">
          {points} / {max}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`${label} score`}
        aria-valuenow={points}
        aria-valuemin={0}
        aria-valuemax={max}
        className="h-1.5 w-full rounded-full bg-velvet-bg/90 overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-velvet-lavender to-velvet-rose transition-all duration-300"
          style={{ width: `${width}%` }}
        />
      </div>
      {children}
    </div>
  );
}

function ChipRow({ label, items = [], tone = "lavender" }) {
  if (!items.length) return null;
  const chipClass =
    tone === "rose"
      ? "border-velvet-rose/30 bg-velvet-rose/10 text-velvet-rose"
      : "border-velvet-lavender/30 bg-velvet-lavender/12 text-velvet-lavender";

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
      <span className="font-mono text-[11px] text-velvet-subtle pr-1">
        {label}:
      </span>
      {items.map((item) => (
        <span
          key={item}
          className={`rounded-full border px-2 py-0.5 font-mono text-[11px] ${chipClass}`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

function MatchBreakdown({ compatibility, match }) {
  // Server calculates all scores and breakdowns; client only renders them.
  const active = match?.breakdown ? match : compatibility;
  if (!active || !active.breakdown) return null;

  const { score, breakdown } = active;
  const { skills, technologies, interests, experience, availability, collaboration } = breakdown;
  const missingSkills = active.missingSkills || skills?.missing || [];
  const tipSkill = missingSkills[0];
  const reasons = Array.isArray(active.reasons) ? active.reasons : [];

  return (
    <section
      aria-labelledby="match-breakdown-heading"
      className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 backdrop-blur-xl p-6 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-velvet-subtle">
            Rule-based match breakdown
          </p>
          <h2
            id="match-breakdown-heading"
            className="mt-1 text-xl font-medium text-velvet-ink"
          >
            Your compatibility with this project
          </h2>
        </div>
        <CompatibilityBadge score={score} />
      </div>

      {reasons.length > 0 && (
        <ul className="rounded-2xl border border-velvet-line/12 bg-velvet-surface/65 p-4 space-y-1.5 text-xs text-velvet-body">
          {reasons.map((reason) => (
            <li key={reason} className="flex items-start gap-2">
              <span aria-hidden="true" className="text-velvet-lavender">•</span>
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
        <FactorRow label="Skills" factor={skills}>
          <ChipRow label="You have" items={skills?.matched} tone="lavender" />
          <ChipRow label="Missing" items={missingSkills} tone="rose" />
        </FactorRow>

        {technologies && (
          <FactorRow label="Technologies" factor={technologies}>
            <ChipRow label="Matched" items={technologies?.matched} tone="lavender" />
            <ChipRow label="Missing" items={technologies?.missing} tone="rose" />
          </FactorRow>
        )}

        <FactorRow label="Interests & category" factor={interests}>
          <ChipRow label="Matched" items={interests?.matched} tone="lavender" />
        </FactorRow>

        <FactorRow label="Experience" factor={experience} />
        {collaboration ? (
          <FactorRow label="Collaboration fit" factor={collaboration} />
        ) : (
          <FactorRow label="Availability" factor={availability} />
        )}
      </div>

      {tipSkill && (
        <div className="pt-4 border-t border-velvet-line/12 flex flex-wrap items-center justify-between gap-3 text-xs">
          <p className="text-velvet-muted">
            Tip: Add{" "}
            <span className="font-mono text-velvet-rose">{tipSkill}</span> to
            your profile to raise your match.
          </p>
          <Link
            to="/profile/edit"
            className="inline-flex items-center gap-1 font-medium text-velvet-lavender hover:text-velvet-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
          >
            <span>Edit profile</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </section>
  );
}

export default MatchBreakdown;
