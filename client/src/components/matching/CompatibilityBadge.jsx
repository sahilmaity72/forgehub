function getBand(score) {
  if (score >= 80) {
    return {
      label: "strong",
      pill: "border-velvet-lavender/45 bg-velvet-lavender/15 text-velvet-lavender",
      stroke: "text-velvet-lavender",
    };
  }
  if (score >= 60) {
    return {
      label: "good",
      pill: "border-velvet-line/30 bg-velvet-elevated text-velvet-ink",
      stroke: "text-velvet-body",
    };
  }
  if (score >= 40) {
    return {
      label: "fair",
      pill: "border-velvet-rose/35 bg-velvet-rose/12 text-velvet-rose",
      stroke: "text-velvet-rose",
    };
  }
  return {
    label: "low",
    pill: "border-velvet-line/14 bg-velvet-surface text-velvet-muted",
    stroke: "text-velvet-subtle",
  };
}

function CompatibilityBadge({ score }) {
  // Never compute scores on the client: the server is the single source of truth
  // so users cannot tamper with or fake their compatibility score.
  if (score === null || score === undefined) return null;

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const band = getBand(clamped);
  const radius = 7;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <span
      role="img"
      aria-label={`${clamped} percent match (${band.label})`}
      className={`inline-flex h-7 items-center gap-1.5 rounded-full border pl-1.5 pr-2.5 font-mono text-[11px] font-medium tabular-nums shrink-0 ${band.pill}`}
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 18 18"
        className="-rotate-90 shrink-0"
        aria-hidden="true"
      >
        <circle
          cx="9"
          cy="9"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="opacity-20"
        />
        <circle
          cx="9"
          cy="9"
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={band.stroke}
        />
      </svg>
      <span>{clamped}%</span>
    </span>
  );
}

export default CompatibilityBadge;
