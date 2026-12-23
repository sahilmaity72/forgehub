import { useEffect, useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { getAuditLog } from "../../services/adminService";
import { formatRelativeTime } from "../../utils/notificationUtils";
import AdminTable from "../../components/admin/AdminTable";

const ACTIONS = [
  "user.suspend",
  "user.unsuspend",
  "showcase.hide",
  "showcase.restore",
  "showcase.feature",
  "showcase.unfeature",
  "project.delete",
  "report.resolve",
  "role.change.cli",
];

function AdminAudit() {
  const [action, setAction] = useState("");
  const [items, setItems] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    const params = { limit: 25 };
    if (action) params.action = action;

    getAuditLog(params, { signal: controller.signal })
      .then((data) => {
        setItems(data.items || []);
        setCursor(data.nextCursor || null);
        setHasMore(Boolean(data.hasMore));
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load audit log.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [action]);

  async function handleLoadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = { limit: 25, before: cursor };
      if (action) params.action = action;
      const data = await getAuditLog(params);
      setItems((prev) => [...prev, ...(data.items || [])]);
      setCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setError(err.normalized?.message || "Could not load more entries.");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Read-only · Append-only
          </p>
          <h1 className="text-3xl font-medium text-velvet-ink">
            Audit{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              log
            </span>
          </h1>
        </div>

        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          aria-label="Filter by audit action"
          className="rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2 text-xs text-velvet-ink"
        >
          <option value="">All actions</option>
          {ACTIONS.map((a) => (
            <option key={a} value={a}>{a}</option>
          ))}
        </select>
      </header>

      {loading ? (
        <div className="p-12 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-velvet-lavender" aria-hidden="true" />
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 flex items-center gap-2 text-xs text-velvet-rose">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-velvet-line/14 bg-velvet-card/55 p-8 text-center text-xs text-velvet-muted">
          No audit entries recorded yet.
        </p>
      ) : (
        <>
          <AdminTable
            caption="Immutable audit log"
            columns={["Action", "Summary", "Actor", "When"]}
          >
            {items.map((entry) => (
              <tr key={entry._id} className="hover:bg-velvet-elevated/40">
                <td className="px-4 py-3 font-mono text-velvet-lavender whitespace-nowrap">
                  {entry.action}
                </td>
                <td className="px-4 py-3 text-velvet-body">{entry.summary}</td>
                <td className="px-4 py-3 text-velvet-muted whitespace-nowrap">
                  {entry.actor?.name || "CLI script"}
                </td>
                <td className="px-4 py-3 font-mono text-velvet-faint whitespace-nowrap">
                  <time
                    dateTime={entry.createdAt}
                    title={entry.createdAt ? new Date(entry.createdAt).toLocaleString() : ""}
                  >
                    {formatRelativeTime(entry.createdAt)}
                  </time>
                </td>
              </tr>
            ))}
          </AdminTable>

          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={handleLoadMore}
                className="rounded-full border border-velvet-line/20 bg-velvet-surface hover:bg-velvet-elevated px-5 py-2 text-xs font-medium text-velvet-body disabled:opacity-50"
              >
                {loadingMore ? "Loading..." : "Load more"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default AdminAudit;
