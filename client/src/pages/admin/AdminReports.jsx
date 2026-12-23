import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ExternalLink, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import {
  getAdminReport,
  listAdminReports,
  resolveAdminReport,
} from "../../services/adminService";
import { formatRelativeTime } from "../../utils/notificationUtils";
import AdminStatusPill from "../../components/admin/AdminStatusPill";
import Pagination from "../../components/projects/Pagination";

const ACTIONS_BY_TYPE = {
  showcase: [
    { value: "none", label: "Dismiss (no action)" },
    { value: "hide-showcase", label: "Hide showcase" },
  ],
  project: [
    { value: "none", label: "Dismiss (no action)" },
    { value: "delete-project", label: "Delete project permanently" },
  ],
  user: [
    { value: "none", label: "Dismiss (no action)" },
    { value: "suspend-user", label: "Suspend user" },
  ],
};

function targetUrl(report) {
  if (report.targetType === "showcase" && report.snapshot?.slug) {
    return `/showcase/${encodeURIComponent(report.snapshot.slug)}`;
  }
  if (report.targetType === "project") return `/projects/${report.targetId}`;
  if (report.targetType === "user") return `/developers/${report.targetId}`;
  return null;
}

function AdminReports() {
  const [status, setStatus] = useState("open");
  const [targetType, setTargetType] = useState("");
  const [reason, setReason] = useState("");
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState("none");
  const [note, setNote] = useState("");
  const [applyToAll, setApplyToAll] = useState(false);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    const params = { status, page, limit: 20 };
    if (targetType) params.targetType = targetType;
    if (reason) params.reason = reason;

    listAdminReports(params, { signal: controller.signal })
      .then((data) => {
        setItems(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load reports.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [status, targetType, reason, page, reloadKey]);

  async function openDetail(reportId) {
    try {
      const data = await getAdminReport(reportId);
      setSelected(data);
      setAction("none");
      setNote("");
      setApplyToAll(false);
    } catch (err) {
      toast.error(err.normalized?.message || "Could not load report details.");
    }
  }

  async function handleResolve(e) {
    e.preventDefault();
    if (!selected?.report) return;
    setResolving(true);
    try {
      const res = await resolveAdminReport(selected.report._id, {
        action,
        note: note.trim(),
        applyToAll,
      });
      toast.success(`Resolved ${res.resolvedCount || 1} report(s)`);
      setSelected(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      if (err.response?.status === 409 && /already resolved/i.test(err.normalized?.message || "")) {
        toast("This report was already resolved by another admin.");
        setSelected(null);
        setReloadKey((k) => k + 1);
      } else {
        toast.error(err.normalized?.message || "Could not resolve report.");
      }
    } finally {
      setResolving(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Moderation queue
        </p>
        <h1 className="text-3xl font-medium text-velvet-ink">
          Review{" "}
          <span className="font-serif italic font-normal text-velvet-rose">
            reports
          </span>
        </h1>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex gap-2">
          {["open", "resolved"].map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={status === tab}
              onClick={() => { setStatus(tab); setPage(1); }}
              className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize ${
                status === tab
                  ? "bg-velvet-lavender text-velvet-lavender-ink font-semibold"
                  : "border border-velvet-line/16 bg-velvet-surface text-velvet-muted"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={targetType}
            onChange={(e) => { setTargetType(e.target.value); setPage(1); }}
            aria-label="Filter by target type"
            className="rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3 py-1.5 text-xs text-velvet-ink"
          >
            <option value="">All types</option>
            <option value="showcase">Showcase</option>
            <option value="project">Project</option>
            <option value="user">User</option>
          </select>
          <select
            value={reason}
            onChange={(e) => { setReason(e.target.value); setPage(1); }}
            aria-label="Filter by reason"
            className="rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3 py-1.5 text-xs text-velvet-ink"
          >
            <option value="">All reasons</option>
            {["spam", "inappropriate", "harassment", "copyright", "misleading", "other"].map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
      </div>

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
          No {status} reports right now.
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((rep) => (
              <li key={rep._id}>
                <button
                  type="button"
                  onClick={() => openDetail(rep._id)}
                  className="w-full text-left rounded-2xl border border-velvet-line/14 bg-velvet-card/70 hover:border-velvet-lavender/35 p-4 flex flex-wrap items-center justify-between gap-3 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <AdminStatusPill value={rep.targetType} />
                      <span className="text-sm font-medium text-velvet-ink truncate">
                        {rep.snapshot?.label || "Untitled target"}
                      </span>
                      <span className="font-mono text-[11px] text-velvet-rose">
                        {rep.reason}
                      </span>
                    </div>
                    <p className="text-xs text-velvet-muted">
                      Reported by {rep.reporter?.name || "Unknown"} · {formatRelativeTime(rep.createdAt)}
                    </p>
                  </div>
                  <AdminStatusPill value={rep.status} />
                </button>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
        </>
      )}

      {selected?.report && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Report details"
          onClick={() => !resolving && setSelected(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-velvet-bg/80 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-velvet-line/20 bg-velvet-card p-6 space-y-5 shadow-2xl shadow-black/70"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <AdminStatusPill value={selected.report.targetType} />
                <h2 className="text-xl font-medium text-velvet-ink">
                  {selected.report.snapshot?.label}
                </h2>
                <p className="text-xs text-velvet-muted">
                  Reason: <span className="text-velvet-rose">{selected.report.reason}</span>
                  {selected.otherOpenCount > 0 && ` · +${selected.otherOpenCount} more open`}
                </p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close" className="p-1 text-velvet-muted hover:text-velvet-ink">
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            {selected.report.details && (
              <div className="rounded-xl border border-velvet-line/14 bg-velvet-surface p-3.5 text-xs text-velvet-body whitespace-pre-wrap wrap-break-word">
                {selected.report.details}
              </div>
            )}

            {targetUrl(selected.report) && (
              <Link
                to={targetUrl(selected.report)}
                className="inline-flex items-center gap-1.5 text-xs text-velvet-lavender hover:underline"
              >
                <span>Open current target</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            )}

            {selected.report.status === "open" ? (
              <form onSubmit={handleResolve} className="space-y-4 border-t border-velvet-line/12 pt-4">
                <div className="space-y-1.5">
                  <label htmlFor="report-action" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                    Resolution action
                  </label>
                  <select
                    id="report-action"
                    value={action}
                    onChange={(e) => setAction(e.target.value)}
                    className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink"
                  >
                    {(ACTIONS_BY_TYPE[selected.report.targetType] || []).map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="report-note" className="block font-mono text-[11px] uppercase tracking-wider text-velvet-subtle">
                    Internal note (optional, never shown to reporter)
                  </label>
                  <textarea
                    id="report-note"
                    rows={2}
                    maxLength={300}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink"
                  />
                </div>

                {selected.otherOpenCount > 0 && (
                  <label className="flex items-center gap-2 text-xs text-velvet-body">
                    <input
                      type="checkbox"
                      checked={applyToAll}
                      onChange={(e) => setApplyToAll(e.target.checked)}
                    />
                    <span>Apply to all {selected.otherOpenCount + 1} open reports for this target</span>
                  </label>
                )}

                <button
                  type="submit"
                  disabled={resolving}
                  className="w-full rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
                >
                  {resolving ? "Resolving..." : "Confirm resolution"}
                </button>
              </form>
            ) : (
              <div className="border-t border-velvet-line/12 pt-4 text-xs text-velvet-muted space-y-1">
                <p>Outcome: <span className="text-velvet-ink">{selected.report.actionTaken}</span> ({selected.report.resolution})</p>
                {selected.report.resolutionNote && <p>Note: {selected.report.resolutionNote}</p>}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminReports;
