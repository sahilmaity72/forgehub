function NotificationSkeleton({ count = 4 }) {
  return (
    <div aria-hidden="true" className="divide-y divide-velvet-line/10">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="animate-pulse flex items-start gap-3 px-4 py-3.5">
          <div className="w-8 h-8 rounded-xl bg-velvet-elevated shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 rounded bg-velvet-elevated" />
            <div className="h-3 w-4/5 rounded bg-velvet-elevated/75" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default NotificationSkeleton;
