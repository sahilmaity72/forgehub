import { useMemo, useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { getTagSuggestions, pickDefaultPool } from "../../utils/tagSuggestions";

const MAX_TAGS = 20;
const MAX_TAG_LENGTH = 30;

function SkillTagInput({
  id,
  label,
  tags,
  onChange,
  placeholder = "Type to search or add...",
  suggestions,
  error,
}) {
  const [input, setInput] = useState("");
  const [localError, setLocalError] = useState("");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const blurTimerRef = useRef(null);

  const pool = useMemo(
    () => (Array.isArray(suggestions) ? suggestions : pickDefaultPool(id, label)),
    [suggestions, id, label]
  );

  const matches = useMemo(
    () => getTagSuggestions(input, pool, tags, 7),
    [input, pool, tags]
  );

  const showDropdown = open && input.trim().length > 0 && matches.length > 0 && tags.length < MAX_TAGS;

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
    setActiveIndex(-1);
    setOpen(false);
    setLocalError("");
  }

  function removeTag(tagToRemove) {
    onChange(tags.filter((tag) => tag !== tagToRemove));
    setLocalError("");
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown" && showDropdown) {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % matches.length);
      return;
    }
    if (event.key === "ArrowUp" && showDropdown) {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? matches.length - 1 : prev - 1));
      return;
    }
    if (event.key === "Escape") {
      setOpen(false);
      setActiveIndex(-1);
      return;
    }
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      if (showDropdown && activeIndex >= 0 && matches[activeIndex]) {
        addTag(matches[activeIndex]);
      } else {
        addTag(input);
      }
      return;
    }
    if (event.key === "Backspace" && !input && tags.length > 0) {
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
    setActiveIndex(-1);
    setOpen(true);
    if (localError) setLocalError("");
  }

  function handleFocus() {
    if (blurTimerRef.current) clearTimeout(blurTimerRef.current);
    setOpen(true);
  }

  function handleBlur() {
    // Small delay lets suggestion clicks finish before closing the dropdown.
    blurTimerRef.current = setTimeout(() => {
      setOpen(false);
      setActiveIndex(-1);
    }, 120);
  }

  const displayedError = error || localError;
  const errorId = `${id}-error`;
  const listId = `${id}-suggestions`;

  return (
    <div className="space-y-2 relative">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-velvet-body">
          {label}
        </label>
        <span className="font-mono text-xs text-velvet-subtle">
          {tags.length} / {MAX_TAGS}
        </span>
      </div>

      <div className="relative">
        <div className="min-h-12 rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 flex flex-wrap items-center gap-2 focus-within:border-velvet-lavender focus-within:ring-1 focus-within:ring-velvet-lavender/50 focus-within:outline-none transition-colors">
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
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls={showDropdown ? listId : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            spellCheck={false}
            value={input}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={tags.length >= MAX_TAGS ? "Limit reached" : placeholder}
            disabled={tags.length >= MAX_TAGS}
            aria-invalid={Boolean(displayedError)}
            aria-describedby={displayedError ? errorId : undefined}
            className="flex-1 min-w-32 bg-transparent text-sm text-velvet-ink placeholder-velvet-faint outline-none focus:outline-none disabled:opacity-50"
          />
        </div>

        {showDropdown && (
          <ul
            id={listId}
            role="listbox"
            className="fade-in absolute left-0 right-0 mt-1.5 z-30 rounded-2xl border border-velvet-line/22 bg-velvet-card/98 backdrop-blur-xl p-1.5 shadow-2xl shadow-black/60 max-h-56 overflow-y-auto space-y-0.5"
          >
            {matches.map((suggestion, idx) => {
              const active = idx === activeIndex;
              return (
                <li key={suggestion} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => addTag(suggestion)}
                    className={`w-full flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left font-mono text-xs transition-colors ${
                      active
                        ? "bg-velvet-lavender/18 text-velvet-ink"
                        : "text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink"
                    }`}
                  >
                    <span>{suggestion}</span>
                    <Plus className="w-3.5 h-3.5 text-velvet-lavender shrink-0" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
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
