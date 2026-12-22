import { useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { TASK_COLUMNS } from "../../utils/taskUtils";
import TaskCard from "./TaskCard";

function KanbanColumn({ column, tasks, onEdit, onQuickMove }) {
  const { setNodeRef, isOver } = useDroppable({
    id: column.key,
    data: { type: "column", status: column.key },
  });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${column.label} column`}
      className={`min-w-72 md:min-w-0 flex-1 snap-start rounded-3xl border p-4 flex flex-col gap-3 min-h-64 transition-colors ${
        isOver
          ? "border-velvet-lavender/45 bg-velvet-elevated/60"
          : "border-velvet-line/14 bg-velvet-surface/65"
      }`}
    >
      <div className="flex items-center justify-between px-1 pb-1">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-body">
          {column.label}
        </h2>
        <span className="rounded-full border border-velvet-line/16 bg-velvet-bg/70 px-2 py-0.5 font-mono text-[11px] text-velvet-muted">
          {tasks.length}
        </span>
      </div>

      <SortableContext
        items={tasks.map((t) => t._id)}
        strategy={verticalListSortingStrategy}
      >
        <div className="flex flex-col gap-3 flex-1">
          {tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onEdit={onEdit}
              onQuickMove={onQuickMove}
            />
          ))}
          {tasks.length === 0 && (
            <p className="rounded-2xl border border-dashed border-velvet-line/16 px-4 py-8 text-center text-xs text-velvet-faint">
              Drop a task here
            </p>
          )}
        </div>
      </SortableContext>
    </section>
  );
}

function KanbanBoard({ tasks, onMove, onEdit, onDragStateChange }) {
  const [activeId, setActiveId] = useState(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const grouped = Object.fromEntries(
    TASK_COLUMNS.map((col) => [
      col.key,
      tasks.filter((task) => task.status === col.key),
    ])
  );

  const activeTask = activeId ? tasks.find((t) => t._id === activeId) : null;

  function findTaskById(id) {
    return tasks.find((t) => t._id === String(id));
  }

  function handleDragEnd(event) {
    const { active, over } = event;
    setActiveId(null);
    onDragStateChange?.(false);
    if (!over) return;

    const dragged = findTaskById(active.id);
    if (!dragged) return;

    const overId = String(over.id);
    const isColumnDrop = TASK_COLUMNS.some((col) => col.key === overId);

    let targetStatus;
    let targetIndex;

    if (isColumnDrop) {
      targetStatus = overId;
      const others = grouped[targetStatus].filter((t) => t._id !== dragged._id);
      targetIndex = others.length;
    } else {
      const overTask = findTaskById(overId);
      if (!overTask) return;
      targetStatus = overTask.status;
      const others = grouped[targetStatus].filter((t) => t._id !== dragged._id);
      const foundIdx = others.findIndex((t) => t._id === overTask._id);
      targetIndex = foundIdx === -1 ? others.length : foundIdx;
    }

    const currentIdx = grouped[dragged.status].findIndex(
      (t) => t._id === dragged._id
    );
    if (dragged.status === targetStatus && currentIdx === targetIndex) return;

    onMove(dragged._id, targetStatus, targetIndex);
  }

  function handleQuickMove(taskId, targetStatus) {
    const dragged = findTaskById(taskId);
    if (!dragged || dragged.status === targetStatus) return;
    const endIndex = grouped[targetStatus].length;
    onMove(taskId, targetStatus, endIndex);
  }

  const announcements = {
    onDragStart({ active }) {
      const t = findTaskById(active.id);
      return t ? `Picked up task ${t.title}.` : "Picked up task.";
    },
    onDragOver({ active, over }) {
      const t = findTaskById(active.id);
      if (!over || !t) return "";
      const overCol = TASK_COLUMNS.find((c) => c.key === String(over.id));
      if (overCol) return `Task ${t.title} is over ${overCol.label}.`;
      const overTask = findTaskById(over.id);
      return overTask
        ? `Task ${t.title} is over ${overTask.title}.`
        : "";
    },
    onDragEnd({ active, over }) {
      const t = findTaskById(active.id);
      if (!over || !t) return "Drag cancelled.";
      const overCol = TASK_COLUMNS.find((c) => c.key === String(over.id));
      if (overCol) return `Moved ${t.title} to ${overCol.label}.`;
      const overTask = findTaskById(over.id);
      return overTask
        ? `Moved ${t.title} near ${overTask.title}.`
        : `Dropped ${t.title}.`;
    },
    onDragCancel() {
      return "Drag cancelled.";
    },
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      accessibility={{ announcements }}
      onDragStart={({ active }) => {
        setActiveId(String(active.id));
        onDragStateChange?.(true);
      }}
      onDragCancel={() => {
        setActiveId(null);
        onDragStateChange?.(false);
      }}
      onDragEnd={handleDragEnd}
    >
      <div className="flex md:grid md:grid-cols-3 gap-5 overflow-x-auto pb-2 snap-x">
        {TASK_COLUMNS.map((col) => (
          <KanbanColumn
            key={col.key}
            column={col}
            tasks={grouped[col.key]}
            onEdit={onEdit}
            onQuickMove={handleQuickMove}
          />
        ))}
      </div>

      <DragOverlay>
        {activeTask ? <TaskCard task={activeTask} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}

export default KanbanBoard;
