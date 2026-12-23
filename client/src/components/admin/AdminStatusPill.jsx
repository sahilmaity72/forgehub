const TONES = {
  active: "border-velvet-lavender/35 bg-velvet-lavender/12 text-velvet-lavender",
  published: "border-velvet-lavender/35 bg-velvet-lavender/12 text-velvet-lavender",
  resolved: "border-velvet-lavender/35 bg-velvet-lavender/12 text-velvet-lavender",
  featured: "border-velvet-rose/35 bg-velvet-rose/12 text-velvet-rose",
  suspended: "border-velvet-rose/40 bg-velvet-rose/15 text-velvet-rose",
  hidden: "border-velvet-rose/40 bg-velvet-rose/15 text-velvet-rose",
  open: "border-velvet-rose/35 bg-velvet-rose/12 text-velvet-rose",
  admin: "border-velvet-rose/35 bg-velvet-rose/12 text-velvet-rose",
  draft: "border-velvet-line/20 bg-velvet-surface text-velvet-muted",
  user: "border-velvet-line/16 bg-velvet-surface text-velvet-body",
  recruiting: "border-velvet-lavender/35 bg-velvet-lavender/12 text-velvet-lavender",
  "in-progress": "border-velvet-line/25 bg-velvet-elevated text-velvet-body",
  completed: "border-velvet-lavender/30 bg-velvet-lavender/10 text-velvet-ink",
};

function AdminStatusPill({ value, label }) {
  const key = String(value || "").toLowerCase();
  const tone = TONES[key] || "border-velvet-line/18 bg-velvet-surface text-velvet-muted";
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider whitespace-nowrap ${tone}`}
    >
      {label || value || "—"}
    </span>
  );
}

export default AdminStatusPill;
