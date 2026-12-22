import { Calendar } from "lucide-react";
import { getDueMeta } from "../../utils/taskUtils";

const TONE_CLASSES = {
  overdue: "border-velvet-rose/45 bg-velvet-rose/15 text-velvet-rose",
  soon: "border-velvet-lavender/35 bg-velvet-lavender/12 text-velvet-lavender",
  normal: "border-velvet-line/14 bg-velvet-bg/60 text-velvet-muted",
  muted: "border-velvet-line/10 bg-velvet-bg/40 text-velvet-subtle",
};

function DueDateChip({ dueDate, status }) {
  const meta = getDueMeta(dueDate, status);
  if (!meta) return null;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap ${TONE_CLASSES[meta.tone]}`}
    >
      <Calendar className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  );
}

export default DueDateChip;
