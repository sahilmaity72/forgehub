import { useState } from "react";
import toast from "react-hot-toast";
import { updatePreferences } from "../../services/notificationService";
import { PREFERENCE_CATEGORIES } from "../../utils/notificationUtils";

function PreferenceToggles({ initialPrefs, onChange }) {
  const [prefs, setPrefs] = useState(initialPrefs);
  const [busyKey, setBusyKey] = useState(null);

  async function handleToggle(key) {
    const previous = prefs;
    const nextValue = !prefs[key];
    setPrefs((prev) => ({ ...prev, [key]: nextValue }));
    setBusyKey(key);

    try {
      const updated = await updatePreferences({ [key]: nextValue });
      setPrefs(updated);
      onChange?.(updated);
    } catch (err) {
      // Optimistic rollback on failure.
      setPrefs(previous);
      toast.error(
        err.normalized?.message || "Could not update notification preferences."
      );
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <ul className="divide-y divide-velvet-line/12">
      {PREFERENCE_CATEGORIES.map((category) => {
        const checked = Boolean(prefs?.[category.key]);
        const disabled = busyKey === category.key;
        return (
          <li
            key={category.key}
            className="py-4 flex items-center justify-between gap-4"
          >
            <div className="min-w-0 space-y-0.5">
              <p
                id={`pref-label-${category.key}`}
                className="text-sm font-medium text-velvet-ink"
              >
                {category.label}
              </p>
              <p className="text-xs text-velvet-muted">
                {category.description}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={checked}
              aria-labelledby={`pref-label-${category.key}`}
              disabled={disabled}
              onClick={() => handleToggle(category.key)}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender disabled:opacity-60 ${
                checked
                  ? "bg-velvet-lavender border-velvet-lavender"
                  : "bg-velvet-surface border-velvet-line/25"
              }`}
            >
              <span
                aria-hidden="true"
                className={`inline-block h-4 w-4 rounded-full transition-transform ${
                  checked
                    ? "translate-x-6 bg-velvet-lavender-ink"
                    : "translate-x-1 bg-velvet-subtle"
                }`}
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

export default PreferenceToggles;
