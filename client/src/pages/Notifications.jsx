import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AlertCircle, CheckCheck, Loader2, Settings } from "lucide-react";
import toast from "react-hot-toast";
import {
  deleteNotification,
  listNotifications,
} from "../services/notificationService";
import { useNotifications } from "../context/NotificationContext";
import NotificationList from "../components/notifications/NotificationList";

const PAGE_LIMIT = 20;

function Notifications() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { unreadCount, markRead, markAllRead, refresh } = useNotifications();
  const activeTab = searchParams.get("tab") === "unread" ? "unread" : "all";

  const [items, setItems] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch notifications whenever tab or reloadKey changes; AbortController guards races.
  useEffect(() => {
    const controller = new AbortController();
    const params = { limit: PAGE_LIMIT };
    if (activeTab === "unread") params.unread = "true";

    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    listNotifications(params, { signal: controller.signal })
      .then((data) => {
        setItems(data.notifications || []);
        setHasMore(Boolean(data.hasMore));
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load notifications."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [activeTab, reloadKey]);

  function switchTab(next) {
    const params = new URLSearchParams(searchParams);
    if (next === "unread") params.set("tab", "unread");
    else params.delete("tab");
    setSearchParams(params, { replace: true });
  }

  async function handleLoadMore() {
    const oldestId = items[items.length - 1]?._id;
    if (!oldestId || loadingMore || !hasMore) return;

    setLoadingMore(true);
    try {
      const params = { limit: PAGE_LIMIT, before: oldestId };
      if (activeTab === "unread") params.unread = "true";
      const data = await listNotifications(params);
      setItems((prev) => {
        const seen = new Set(prev.map((n) => String(n._id)));
        const fresh = (data.notifications || []).filter((n) => !seen.has(String(n._id)));
        return [...prev, ...fresh];
      });
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      toast.error(err.normalized?.message || "Could not load more notifications.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function handleRead(id) {
    setItems((prev) =>
      activeTab === "unread"
        ? prev.filter((n) => String(n._id) !== String(id))
        : prev.map((n) => (String(n._id) === String(id) ? { ...n, read: true } : n))
    );
    await markRead(id);
  }

  async function handleMarkAllRead() {
    setItems((prev) =>
      activeTab === "unread" ? [] : prev.map((n) => ({ ...n, read: true }))
    );
    await markAllRead();
  }

  async function handleDelete(id) {
    const previous = items;
    setItems((prev) => prev.filter((n) => String(n._id) !== String(id)));
    try {
      await deleteNotification(id);
      refresh();
      toast.success("Notification deleted");
    } catch (err) {
      setItems(previous);
      toast.error(err.normalized?.message || "Could not delete notification.");
    }
  }

  return (
    <main className="max-w-3xl mx-auto px-5 py-12 space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Inbox
          </p>
          <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
            Your{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              notifications
            </span>
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-4 py-2 text-xs font-medium text-velvet-ink transition-colors"
            >
              <CheckCheck className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
              <span>Mark all as read</span>
            </button>
          )}
          <Link
            to="/settings/notifications"
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/18 bg-velvet-surface hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body transition-colors"
          >
            <Settings className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Preferences</span>
          </Link>
        </div>
      </header>

      <div
        role="tablist"
        aria-label="Filter notifications"
        className="inline-flex rounded-full border border-velvet-line/16 bg-velvet-card/70 p-1"
      >
        {[
          { key: "all", label: "All" },
          { key: "unread", label: "Unread" },
        ].map((tab) => {
          const selected = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => switchTab(tab.key)}
              className={`rounded-full px-4 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender ${
                selected
                  ? "bg-velvet-lavender text-velvet-lavender-ink"
                  : "text-velvet-muted hover:text-velvet-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
          <p className="text-sm text-velvet-rose">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 overflow-hidden">
          <NotificationList
            notifications={items}
            loading={loading}
            onRead={handleRead}
            onDelete={handleDelete}
            emptyTitle="You're all caught up"
            emptyDescription={
              activeTab === "unread"
                ? "You have no unread notifications."
                : "New activity across your projects will appear here."
            }
          />
        </section>
      )}

      {hasMore && !loading && !error && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={loadingMore}
            onClick={handleLoadMore}
            className="inline-flex items-center gap-2 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-5 py-2 text-xs font-medium text-velvet-ink disabled:opacity-50"
          >
            {loadingMore && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
            <span>{loadingMore ? "Loading..." : "Load more"}</span>
          </button>
        </div>
      )}
    </main>
  );
}

export default Notifications;
