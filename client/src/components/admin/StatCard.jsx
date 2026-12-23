function StatCard({ label, value, hint, tone = "text-velvet-ink" }) {
  return (
    <article className="rounded-2xl border border-velvet-line/14 bg-velvet-card/70 p-5 space-y-1.5">
      <p className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
        {label}
      </p>
      <p className={`font-mono text-2xl sm:text-3xl font-semibold ${tone}`}>
        {value ?? 0}
      </p>
      {hint && <p className="text-[11px] text-velvet-muted">{hint}</p>}
    </article>
  );
}

export default StatCard;
