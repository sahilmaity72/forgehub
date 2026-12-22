import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Bell, CheckCheck } from "lucide-react";
import { useNotifications } from "../../context/NotificationContext";
import NotificationList from "./NotificationList";

function NotificationBell() {
  const { items, unreadCount, unreadCapped, loading, markRead, markAllRead } =
    useNotifications();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    function handleOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    function handleKey(event) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const badgeText = unreadCapped || unreadCount >= 100 ? "99+" : String(unreadCount);
  const ariaLabel =
    unreadCount > 0
      ? `Notifications, ${badgeText} unread`
      : "Notifications";

  return (
    <div className="relative" ref={wrapperRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label={ariaLabel}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-velvet-line/18 bg-velvet-card/70 hover:bg-velvet-elevated text-velvet-muted hover:text-velvet-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        <Bell className="w-4 h-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-velvet-rose font-mono text-[10px] font-semibold text-velvet-bg flex items-center justify-center leading-none"
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Recent notifications"
          className="fixed inset-x-3 top-18 sm:inset-x-auto sm:absolute sm:right-0 sm:top-auto sm:mt-2 sm:w-96 rounded-3xl border border-velvet-line/18 bg-velvet-card/95 backdrop-blur-xl shadow-2xl shadow-black/60 overflow-hidden z-50"
        >
          <div className="px-4 py-3 border-b border-velvet-line/12 flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider font-mono text-velvet-subtle">
              Notifications
            </h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllRead()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-velvet-lavender hover:text-velvet-ink transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mark all as read</span>
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            <NotificationList
              notifications={items}
              loading={loading}
              onRead={markRead}
              onNavigate={() => setOpen(false)}
            />
          </div>

          <div className="px-4 py-2.5 border-t border-velvet-line/12 flex items-center justify-between text-xs bg-velvet-surface/70">
            <Link
              to="/settings/notifications"
              onClick={() => setOpen(false)}
              className="text-velvet-muted hover:text-velvet-ink transition-colors"
            >
              Preferences
            </Link>
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="font-medium text-velvet-lavender hover:text-velvet-ink transition-colors"
            >
              View all →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
