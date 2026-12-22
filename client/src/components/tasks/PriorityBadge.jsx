const PRIORITY_STYLES = {
  high: {
    label: "High",
    className: "border-velvet-rose/40 bg-velvet-rose/14 text-velvet-rose",
  },
  medium: {
    label: "Medium",
    className:
      "border-velvet-lavender/30 bg-velvet-lavender/12 text-velvet-lavender",
  },
  low: {
    label: "Low",
    className: "border-velvet-line/16 bg-velvet-surface text-velvet-muted",
  },
};

function PriorityBadge({ priority }) {
  const style = PRIORITY_STYLES[priority] || PRIORITY_STYLES.medium;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider whitespace-nowrap ${style.className}`}
    >
      {style.label}
    </span>
  );
}

export default PriorityBadge;
