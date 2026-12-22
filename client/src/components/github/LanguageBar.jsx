import { getLanguageBarClass } from "../../utils/githubUtils";

function groupLanguages(languages) {
  if (!Array.isArray(languages) || languages.length === 0) return [];
  const main = [];
  let otherPercent = 0;

  for (const item of languages) {
    const pct = Number(item?.percent) || 0;
    if (pct < 3) {
      otherPercent += pct;
    } else {
      main.push({ name: item.name, percent: Math.round(pct * 10) / 10 });
    }
  }

  if (otherPercent > 0) {
    main.push({ name: "Other", percent: Math.round(otherPercent * 10) / 10 });
  }
  return main;
}

function LanguageBar({ languages = [] }) {
  const grouped = groupLanguages(languages);
  if (grouped.length === 0) return null;

  const summary = grouped.map((l) => `${l.name} ${l.percent}%`).join(", ");

  return (
    <div className="space-y-2.5">
      <div
        role="img"
        aria-label={`Languages: ${summary}`}
        className="h-2.5 rounded-full overflow-hidden bg-velvet-bg border border-velvet-line/12 flex"
      >
        {grouped.map((lang) => (
          <div
            key={lang.name}
            style={{ width: `${lang.percent}%` }}
            className={`${getLanguageBarClass(lang.name)} transition-all`}
            title={`${lang.name} ${lang.percent}%`}
          />
        ))}
      </div>

      {/* Text breakdown so colour is never the only signal. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 font-mono text-[11px] text-velvet-body">
        {grouped.map((lang) => (
          <li key={lang.name} className="inline-flex items-center gap-1.5">
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full ${getLanguageBarClass(lang.name)}`}
            />
            <span>{lang.name}</span>
            <span className="text-velvet-subtle">{lang.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default LanguageBar;
