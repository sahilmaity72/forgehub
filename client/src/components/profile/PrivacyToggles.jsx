function PrivacyToggles({ value = {}, onChange }) {
  const items = [
    { key: "isDiscoverable", label: "Appear in developer discovery", desc: "Let other developers find your profile and recommend you for projects." },
    { key: "showLocation", label: "Show location", desc: "Display your city/country on public profiles and location filters." },
    { key: "showSocials", label: "Show portfolio, LinkedIn & LeetCode", desc: "Make external profile links visible to signed-in developers." },
    { key: "showGithub", label: "Show GitHub section & pinned repos", desc: "Display GitHub username, stats, and pinned repositories." },
    { key: "showProjects", label: "Show previous & completed projects", desc: "Display your project history and published ForgeHub showcases." },
  ];

  return (
    <div className="divide-y divide-velvet-line/10">
      {items.map((item) => {
        const checked = value[item.key] ?? true;
        return (
          <div key={item.key} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="text-sm font-medium text-velvet-ink">{item.label}</p>
              <p className="text-xs text-velvet-muted">{item.desc}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={checked}
              aria-label={item.label}
              onClick={() => onChange({ ...value, [item.key]: !checked })}
              className={`rounded-full border px-3.5 py-1 font-mono text-[11px] transition-colors ${
                checked
                  ? "border-velvet-lavender/45 bg-velvet-lavender/15 text-velvet-lavender"
                  : "border-velvet-line/18 bg-velvet-surface text-velvet-muted"
              }`}
            >
              {checked ? "Public" : "Hidden"}
            </button>
          </div>
        );
      })}
    </div>
  );
}

export default PrivacyToggles;
