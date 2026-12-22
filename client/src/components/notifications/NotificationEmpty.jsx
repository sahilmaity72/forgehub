import { BellOff } from "lucide-react";

function NotificationEmpty({ title = "You're all caught up", description = "New requests, assignments, deadlines, and team alerts will appear here." }) {
  return (
    <div className="px-6 py-10 text-center space-y-2">
      <span className="w-10 h-10 rounded-2xl border border-velvet-line/14 bg-velvet-surface flex items-center justify-center mx-auto">
        <BellOff className="w-4 h-4 text-velvet-subtle" aria-hidden="true" />
      </span>
      <p className="text-sm font-medium text-velvet-ink">{title}</p>
      <p className="text-xs text-velvet-muted">{description}</p>
    </div>
  );
}

export default NotificationEmpty;
