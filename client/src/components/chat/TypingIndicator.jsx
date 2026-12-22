function TypingIndicator({ names = [] }) {
  if (names.length === 0) {
    return <div className="h-5 px-4" aria-hidden="true" />;
  }

  let label;
  if (names.length === 1) label = `${names[0]} is typing...`;
  else if (names.length === 2) label = `${names[0]} and ${names[1]} are typing...`;
  else label = "Several people are typing...";

  return (
    <div
      role="status"
      aria-live="polite"
      className="h-5 px-4 flex items-center gap-1.5 text-[11px] font-mono text-velvet-subtle truncate"
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full bg-velvet-lavender animate-pulse" aria-hidden="true" />
      <span className="truncate">{label}</span>
    </div>
  );
}

export default TypingIndicator;
