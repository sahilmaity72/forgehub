import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

const CATEGORIES = ["language", "frontend", "backend", "database", "framework", "tool", "other"];
const LEVELS = ["beginner", "intermediate", "advanced"];

function StructuredSkillsEditor({ value = [], onChange }) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("frontend");
  const [level, setLevel] = useState("intermediate");
  const [years, setYears] = useState("");

  function handleAdd() {
    const clean = name.trim().toLowerCase();
    if (!clean || clean.length > 30) return;
    if (value.length >= 20) return;
    if (value.some((s) => s.name.toLowerCase() === clean)) return;

    const entry = {
      name: clean,
      category,
      level,
      years: years === "" ? null : Math.max(0, Math.min(50, Number(years) || 0)),
    };
    onChange([...value, entry]);
    setName("");
    setYears("");
  }

  function handleRemove(skillName) {
    onChange(value.filter((item) => item.name !== skillName));
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Skill (e.g. react, postgres)"
          aria-label="Skill name"
          className="sm:col-span-4 rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Skill category"
          className="sm:col-span-3 rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink capitalize"
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select
          value={level}
          onChange={(e) => setLevel(e.target.value)}
          aria-label="Proficiency level"
          className="sm:col-span-2 rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink capitalize"
        >
          {LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <input
          type="number"
          min="0"
          max="50"
          step="0.5"
          value={years}
          onChange={(e) => setYears(e.target.value)}
          placeholder="Yrs"
          aria-label="Years of experience"
          className="sm:col-span-2 rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs font-mono text-velvet-ink placeholder-velvet-faint"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={value.length >= 20 || !name.trim()}
          aria-label="Add skill"
          className="sm:col-span-1 inline-flex items-center justify-center rounded-xl bg-velvet-lavender hover:bg-velvet-lavender-hover text-velvet-lavender-ink px-3 py-2 disabled:opacity-40"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {value.length > 0 && (
        <ul className="space-y-2">
          {value.map((item) => (
            <li
              key={item.name}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-velvet-line/14 bg-velvet-surface/80 px-3.5 py-2 text-xs"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-medium text-velvet-ink">{item.name}</span>
                <span className="rounded-full border border-velvet-line/16 px-2 py-0.5 font-mono text-[10px] text-velvet-subtle capitalize">
                  {item.category}
                </span>
                <span className="rounded-full border border-velvet-lavender/30 bg-velvet-lavender/10 px-2 py-0.5 font-mono text-[10px] text-velvet-lavender capitalize">
                  {item.level}
                </span>
                {item.years !== null && item.years !== undefined && (
                  <span className="font-mono text-[10px] text-velvet-muted">
                    {item.years}y
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(item.name)}
                aria-label={`Remove ${item.name}`}
                className="p-1 text-velvet-faint hover:text-velvet-rose"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default StructuredSkillsEditor;
