import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";
import { TASK_COLUMNS } from "../../utils/taskUtils";
import PriorityBadge from "./PriorityBadge";
import DueDateChip from "./DueDateChip";

function TaskCard({ task, onEdit, onQuickMove, isOverlay = false }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: task._id,
    data: { type: "task", status: task.status },
    disabled: isOverlay,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <article
      ref={isOverlay ? undefined : setNodeRef}
      style={isOverlay ? undefined : style}
      onClick={() => onEdit && onEdit(task)}
      className={`group rounded-2xl border border-velvet-line/16 bg-velvet-card/90 hover:border-velvet-line/35 p-4 space-y-3 cursor-pointer transition-colors ${
        isDragging ? "opacity-40" : ""
      } ${isOverlay ? "shadow-2xl shadow-black/60 border-velvet-lavender/50" : ""}`}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          aria-label={`Drag task ${task.title}`}
          onClick={(e) => e.stopPropagation()}
          {...(isOverlay ? {} : attributes)}
          {...(isOverlay ? {} : listeners)}
          className="mt-0.5 -ml-1 p-1 rounded-lg text-velvet-faint hover:text-velvet-ink hover:bg-velvet-elevated cursor-grab active:cursor-grabbing shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
        >
          <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <h3 className="text-sm font-medium leading-snug text-velvet-ink wrap-break-word flex-1 min-w-0">
          {task.title}
        </h3>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        <DueDateChip dueDate={task.dueDate} status={task.status} />
      </div>

      <div className="pt-2 border-t border-velvet-line/10 flex items-center justify-between gap-2">
        {task.assignee ? (
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-6 h-6 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
              {task.assignee.avatar ? (
                <img
                  src={task.assignee.avatar}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-mono text-[9px] font-semibold text-velvet-lavender">
                  {getInitials(task.assignee.name)}
                </span>
              )}
            </span>
            <span className="text-[11px] text-velvet-muted truncate">
              {task.assignee.name}
            </span>
          </div>
        ) : (
          <span className="font-mono text-[11px] text-velvet-faint">
            Unassigned
          </span>
        )}

        {/* Accessible & touch-friendly fallback for moving tasks without dragging. */}
        {!isOverlay && onQuickMove && (
          <select
            aria-label={`Move ${task.title} to column`}
            value={task.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              e.stopPropagation();
              onQuickMove(task._id, e.target.value);
            }}
            className="rounded-lg border border-velvet-line/18 bg-velvet-bg/90 px-2 py-1 font-mono text-[10px] text-velvet-body focus:outline-none focus:border-velvet-lavender shrink-0"
          >
            {TASK_COLUMNS.map((col) => (
              <option key={col.key} value={col.key}>
                {col.label}
              </option>
            ))}
          </select>
        )}
      </div>
    </article>
  );
}

export default TaskCard;
