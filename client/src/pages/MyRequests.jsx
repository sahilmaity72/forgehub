import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { listMyRequests, withdrawRequest } from "../services/requestService";
import RequestStatusPill from "../components/collaboration/RequestStatusPill";
import RoleBadge from "../components/collaboration/RoleBadge";
import EmptyState from "../components/projects/EmptyState";
import Pagination from "../components/projects/Pagination";

const FILTERS = ["all", "pending", "accepted", "rejected", "withdrawn"];
const PAGE_LIMIT = 12;

function MyRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const params = { page, limit: PAGE_LIMIT };
    if (filter !== "all") params.status = filter;

    listMyRequests(params, { signal: controller.signal })
      .then((data) => {
        setRequests(data.requests || []);
        setMeta({
          page: data.page || page,
          total: data.total ?? (data.requests?.length || 0),
          totalPages: data.totalPages || 0,
        });
        setError("");
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load your requests."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [filter, page, reloadKey]);

  function handleFilterChange(nextFilter) {
    if (nextFilter === filter) return;
    setLoading(true);
    setError("");
    setFilter(nextFilter);
    setPage(1);
  }

  function handlePageChange(nextPage) {
    if (nextPage === page) return;
    setLoading(true);
    setError("");
    setPage(nextPage);
  }

  async function handleWithdraw(requestId) {
    setBusyId(requestId);
    try {
      const updated = await withdrawRequest(requestId);
      toast.success("Request withdrawn");
      if (filter === "pending") {
        setRequests((prev) => prev.filter((item) => item._id !== requestId));
        setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      } else {
        setRequests((prev) =>
          prev.map((item) =>
            item._id === requestId ? { ...item, status: updated.status } : item
          )
        );
      }
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not withdraw request."
      );
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Applications
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          My{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            requests
          </span>
        </h1>
        {!loading && !error && (
          <p className="text-xs font-mono text-velvet-subtle">
            {meta.total} request{meta.total === 1 ? "" : "s"}
          </p>
        )}
      </header>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
        {FILTERS.map((key) => {
          const active = filter === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => handleFilterChange(key)}
              aria-pressed={active}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium capitalize transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender ${
                active
                  ? "bg-velvet-lavender text-velvet-lavender-ink border-velvet-lavender"
                  : "border-velvet-line/16 bg-velvet-card/70 text-velvet-muted hover:text-velvet-ink"
              }`}
            >
              {key}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="py-20 flex flex-col items-center justify-center gap-3 text-velvet-muted">
          <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
          <p className="text-sm">Loading your requests...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
          <p className="text-sm text-velvet-rose">{error}</p>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setError("");
              setReloadKey((k) => k + 1);
            }}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
          >
            Try again
          </button>
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={
            filter === "all"
              ? "No join requests yet"
              : `No ${filter} requests`
          }
          description="Explore recruiting projects and send a request to join a team."
          action={
            <Link
              to="/projects"
              className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
            >
              Browse projects
            </Link>
          }
        />
      ) : (
        <div className="space-y-6">
          <ul className="space-y-4">
            {requests.map((reqItem) => {
              const proj = reqItem.project;
              const isBusy = busyId === reqItem._id;
              return (
                <li
                  key={reqItem._id}
                  className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
                >
                  <div className="space-y-2 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {proj ? (
                        <Link
                          to={`/projects/${proj._id}`}
                          className="text-base font-medium text-velvet-ink hover:text-velvet-lavender transition-colors"
                        >
                          {proj.name}
                        </Link>
                      ) : (
                        <span className="text-base font-medium text-velvet-muted">
                          Deleted project
                        </span>
                      )}
                      <RequestStatusPill status={reqItem.status} />
                      <RoleBadge role={reqItem.preferredRole} />
                    </div>
                    {reqItem.message && (
                      <p className="text-xs text-velvet-muted line-clamp-2">
                        {reqItem.message}
                      </p>
                    )}
                    {reqItem.decisionNote && reqItem.status === "rejected" && (
                      <p className="text-xs text-velvet-subtle">
                        Owner note: {reqItem.decisionNote}
                      </p>
                    )}
                  </div>

                  {reqItem.status === "pending" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleWithdraw(reqItem._id)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-4 py-1.5 text-xs font-medium text-velvet-body disabled:opacity-50 shrink-0 transition-colors"
                    >
                      {isBusy && <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />}
                      <span>Withdraw</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>

          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={handlePageChange}
          />
        </div>
      )}
    </main>
  );
}

export default MyRequests;
