import { useState } from "react";
import { X } from "lucide-react";

const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 30;

function SkillTagInput({
  id,
  label,
  tags,
  onChange,
  placeholder = "Type and press Enter",
  error,
}) {
  const [input, setInput] = useState("");
  const [localError, setLocalError] = useState("");

  function addTag(rawValue) {
    const cleaned = rawValue.trim().toLowerCase();
    if (!cleaned) return;

    if (cleaned.length > MAX_TAG_LENGTH) {
      setLocalError(`Each tag must be at most ${MAX_TAG_LENGTH} characters`);
      return;
    }

    if (tags.length >= MAX_TAGS) {
      setLocalError(`Maximum ${MAX_TAGS} items allowed`);
      return;
    }

    if (tags.includes(cleaned)) {
      setLocalError(`"${cleaned}" is already added`);
      return;
    }

    onChange([...tags, cleaned]);
    setInput("");
    setLocalError("");
  }

  function removeTag(tagToRemove) {
    onChange(tags.filter((tag) => tag !== tagToRemove));
    setLocalError("");
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addTag(input);
    } else if (event.key === "Backspace" && !input && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  }

  function handleChange(event) {
    const value = event.target.value;
    if (value.includes(",")) {
      const [first] = value.split(",");
      addTag(first);
      return;
    }
    setInput(value);
    if (localError) setLocalError("");
  }

  const displayedError = error || localError;
  const errorId = `${id}-error`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-velvet-body">
          {label}
        </label>
        <span className="font-mono text-xs text-velvet-subtle">
          {tags.length} / {MAX_TAGS}
        </span>
      </div>

      <div className="min-h-12 rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 flex flex-wrap items-center gap-2 focus-within:border-velvet-lavender focus-within:ring-1 focus-within:ring-velvet-lavender/60">
        {tags.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender/15 border border-velvet-line/25 px-2.5 py-0.5 font-mono text-xs text-velvet-ink"
          >
            <span>{tag}</span>
            <button
              type="button"
              onClick={() => removeTag(tag)}
              aria-label={`Remove ${tag}`}
              className="text-velvet-muted hover:text-velvet-rose rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-velvet-lavender"
            >
              <X className="w-3 h-3" aria-hidden="true" />
            </button>
          </span>
        ))}

        <input
          id={id}
          type="text"
          value={input}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => {
            if (input.trim()) addTag(input);
          }}
          placeholder={tags.length >= MAX_TAGS ? "Limit reached" : placeholder}
          disabled={tags.length >= MAX_TAGS}
          aria-invalid={Boolean(displayedError)}
          aria-describedby={displayedError ? errorId : undefined}
          className="flex-1 min-w-32 bg-transparent text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none disabled:opacity-50"
        />
      </div>

      <p
        id={errorId}
        aria-live="polite"
        className="text-xs text-velvet-rose min-h-4"
      >
        {displayedError}
      </p>
    </div>
  );
}

export default SkillTagInput;
