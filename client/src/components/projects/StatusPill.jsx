const STATUS_STYLES = {
  recruiting: {
    label: "Recruiting",
    className: "border-velvet-rose/35 bg-velvet-rose/12 text-velvet-rose",
    dot: "bg-velvet-rose",
  },
  "in-progress": {
    label: "In progress",
    className:
      "border-velvet-lavender/35 bg-velvet-lavender/12 text-velvet-lavender",
    dot: "bg-velvet-lavender",
  },
  completed: {
    label: "Completed",
    className: "border-velvet-line/20 bg-velvet-elevated text-velvet-body",
    dot: "bg-velvet-body",
  },
};

function StatusPill({ status }) {
  const style = STATUS_STYLES[status] || STATUS_STYLES.recruiting;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap ${style.className}`}
    >
      <span
        aria-hidden="true"
        className={`w-1.5 h-1.5 rounded-full ${style.dot}`}
      />
      {style.label}
    </span>
  );
}

export default StatusPill;
