function BoardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 md:grid-cols-3 gap-5 animate-pulse"
    >
      {Array.from({ length: 3 }).map((_, colIdx) => (
        <div
          key={colIdx}
          className="rounded-3xl border border-velvet-line/12 bg-velvet-card/50 p-4 space-y-3"
        >
          <div className="h-5 w-28 rounded-full bg-velvet-elevated" />
          <div className="h-24 rounded-2xl bg-velvet-elevated/75" />
          <div className="h-20 rounded-2xl bg-velvet-elevated/55" />
        </div>
      ))}
    </div>
  );
}

export default BoardSkeleton;
