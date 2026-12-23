import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Clock,
  Inbox,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  XCircle,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import {
  formatRelativeTime,
  isSafeInternalLink,
} from "../../utils/notificationUtils";

const TYPE_META = {
  "request:new": { icon: Inbox, label: "Request", tone: "text-velvet-lavender" },
  "request:accepted": { icon: CheckCircle2, label: "Accepted", tone: "text-velvet-lavender" },
  "request:rejected": { icon: XCircle, label: "Declined", tone: "text-velvet-rose" },
  "team:member-joined": { icon: UserPlus, label: "Team", tone: "text-velvet-lavender" },
  "team:removed": { icon: UserMinus, label: "Removed", tone: "text-velvet-rose" },
  "task:assigned": { icon: CheckSquare, label: "Task", tone: "text-velvet-lavender" },
  "task:due-soon": { icon: Clock, label: "Due soon", tone: "text-velvet-rose" },
  "task:overdue": { icon: AlertTriangle, label: "Overdue", tone: "text-velvet-rose" },
  "chat:unread": { icon: MessageSquare, label: "Chat", tone: "text-velvet-lavender" },
  "showcase:hidden": { icon: ShieldAlert, label: "Moderation", tone: "text-velvet-rose" },
  "showcase:restored": { icon: ShieldCheck, label: "Moderation", tone: "text-velvet-lavender" },
  "report:resolved": { icon: ShieldCheck, label: "Report", tone: "text-velvet-lavender" },
};

function NotificationItem({ notification, onRead, onDelete, onNavigate }) {
  const navigate = useNavigate();
  const meta = TYPE_META[notification.type] || TYPE_META["task:assigned"];
  const Icon = meta.icon;
  const fullTime = notification.createdAt
    ? new Date(notification.createdAt).toLocaleString()
    : "";

  function handleClick() {
    if (!notification.read && onRead) onRead(notification._id);
    if (onNavigate) onNavigate();
    // Security check: only navigate internally via React Router, never window.location/href.
    if (isSafeInternalLink(notification.link)) {
      navigate(notification.link);
    }
  }

  return (
    <div
      className={`group flex items-start gap-3 px-4 py-3 transition-colors hover:bg-velvet-elevated/75 ${
        notification.read ? "opacity-80" : "bg-velvet-lavender/5"
      }`}
    >
      <button
        type="button"
        onClick={handleClick}
        className="flex-1 min-w-0 flex items-start gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender rounded-xl"
      >
        <span className="mt-0.5 w-8 h-8 rounded-xl border border-velvet-line/16 bg-velvet-surface flex items-center justify-center shrink-0">
          <Icon className={`w-4 h-4 ${meta.tone}`} aria-hidden="true" />
        </span>

        <div className="flex-1 min-w-0 space-y-0.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-velvet-ink truncate">
              <span className="sr-only">{meta.label}: </span>
              {notification.title}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {!notification.read && (
                <span
                  className="w-2 h-2 rounded-full bg-velvet-rose"
                  aria-hidden="true"
                />
              )}
              {!notification.read && <span className="sr-only">Unread</span>}
            </div>
          </div>

          {notification.body && (
            <p className="text-xs text-velvet-muted line-clamp-2 wrap-break-word">
              {notification.body}
            </p>
          )}

          <time
            dateTime={notification.createdAt}
            title={fullTime}
            className="block font-mono text-[10px] text-velvet-faint pt-0.5"
          >
            {formatRelativeTime(notification.createdAt)}
          </time>
        </div>
      </button>

      {/* UI convenience only: server checks recipient === req.user._id on DELETE. */}
      {onDelete && (
        <button
          type="button"
          onClick={() => onDelete(notification._id)}
          aria-label={`Delete notification: ${notification.title}`}
          className="mt-1 rounded-full p-1.5 text-velvet-faint hover:text-velvet-rose hover:bg-velvet-rose/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-rose"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default NotificationItem;
