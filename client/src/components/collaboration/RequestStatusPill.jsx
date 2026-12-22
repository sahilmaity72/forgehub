const STYLES = {
  pending: {
    label: "Pending",
    className: "border-velvet-rose/35 bg-velvet-rose/12 text-velvet-rose",
    dot: "bg-velvet-rose",
  },
  accepted: {
    label: "Accepted",
    className:
      "border-velvet-lavender/40 bg-velvet-lavender/14 text-velvet-lavender",
    dot: "bg-velvet-lavender",
  },
  rejected: {
    label: "Rejected",
    className: "border-velvet-line/16 bg-velvet-surface text-velvet-muted",
    dot: "bg-velvet-muted",
  },
  withdrawn: {
    label: "Withdrawn",
    className: "border-velvet-line/14 bg-velvet-bg text-velvet-subtle",
    dot: "bg-velvet-faint",
  },
};

function RequestStatusPill({ status }) {
  const style = STYLES[status] || STYLES.pending;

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

export default RequestStatusPill;
