import { TASK_PRIORITIES } from "../../utils/taskUtils";

const selectClass =
  "rounded-xl border border-velvet-line/20 bg-velvet-bg/80 px-3 py-1.5 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender";

function TaskFilters({ filters, members = [], onChange }) {
  return (
    <div
      role="group"
      aria-label="Task filters"
      className="flex flex-wrap items-center gap-3"
    >
      <div className="flex items-center gap-2">
        <label
          htmlFor="task-filter-assignee"
          className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
        >
          Assignee
        </label>
        <select
          id="task-filter-assignee"
          value={filters.assignee}
          onChange={(e) => onChange("assignee", e.target.value)}
          className={selectClass}
        >
          <option value="">Everyone</option>
          <option value="me">Me</option>
          {members.map((member) => (
            <option key={member._id} value={member._id}>
              {member.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2">
        <label
          htmlFor="task-filter-priority"
          className="font-mono text-[11px] uppercase tracking-wider text-velvet-subtle"
        >
          Priority
        </label>
        <select
          id="task-filter-priority"
          value={filters.priority}
          onChange={(e) => onChange("priority", e.target.value)}
          className={selectClass}
        >
          <option value="">All</option>
          {TASK_PRIORITIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </div>

      <label className="inline-flex items-center gap-2 text-xs text-velvet-body cursor-pointer select-none">
        <input
          type="checkbox"
          checked={filters.overdue}
          onChange={(e) => onChange("overdue", e.target.checked)}
          className="w-4 h-4 rounded border-velvet-line/30 bg-velvet-bg accent-velvet-lavender"
        />
        <span>Overdue only</span>
      </label>
    </div>
  );
}

export default TaskFilters;
