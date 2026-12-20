function SkillBadgeList({
  title,
  items = [],
  emptyText = "None added yet.",
  accent = "lavender",
}) {
  const badgeClass =
    accent === "rose"
      ? "bg-velvet-rose/10 border-velvet-rose/25 text-velvet-rose"
      : "bg-velvet-lavender/10 border-velvet-line/20 text-velvet-body";

  return (
    <section className="space-y-3">
      <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
        {title}
      </h2>

      {items.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li
              key={item}
              className={`rounded-full border px-3 py-1 font-mono text-xs ${badgeClass}`}
            >
              {item}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-velvet-faint">{emptyText}</p>
      )}
    </section>
  );
}

export default SkillBadgeList;
