import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, Inbox, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import {
  acceptRequest,
  listProjectRequests,
  rejectRequest,
} from "../services/requestService";
import { getProject } from "../services/projectService";
import RequestCard from "../components/collaboration/RequestCard";
import Pagination from "../components/projects/Pagination";
import EmptyState from "../components/projects/EmptyState";

const STATUS_TABS = [
  { key: "pending", label: "Pending" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
];

function RequestSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-3xl border border-velvet-line/12 bg-velvet-card/55 p-6 space-y-4"
    >
      <div className="flex justify-between">
        <div className="h-10 w-44 rounded-full bg-velvet-elevated" />
        <div className="h-6 w-24 rounded-full bg-velvet-elevated" />
      </div>
      <div className="h-12 w-full rounded-xl bg-velvet-elevated/70" />
    </div>
  );
}

function ProjectRequests() {
  const { id } = useParams();
  const [projectName, setProjectName] = useState("");
  const [statusTab, setStatusTab] = useState("pending");
  const [page, setPage] = useState(1);
  const [requests, setRequests] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [statusCode, setStatusCode] = useState(null);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let isActive = true;
    getProject(id)
      .then((data) => {
        if (isActive) setProjectName(data.name || "");
      })
      .catch(() => {});
    return () => {
      isActive = false;
    };
  }, [id]);

  useEffect(() => {
    const controller = new AbortController();
    listProjectRequests(id, { status: statusTab, page, limit: 10 }, { signal: controller.signal })
      .then((data) => {
        setRequests(data.requests || []);
        setMeta({
          page: data.page || 1,
          total: data.total || 0,
          totalPages: data.totalPages || 0,
        });
        setError("");
        setStatusCode(null);
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setStatusCode(err.response?.status || null);
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load requests."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id, statusTab, page, reloadKey]);

  function switchTab(nextStatus) {
    if (nextStatus === statusTab) return;
    setLoading(true);
    setError("");
    setStatusTab(nextStatus);
    setPage(1);
  }

  async function handleAccept(requestId, role) {
    setBusyId(requestId);
    try {
      await acceptRequest(requestId, role);
      toast.success("Applicant accepted onto the team");
      // Remove from the pending list locally without a full page reload.
      setRequests((prev) => prev.filter((item) => item._id !== requestId));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      return true;
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not accept request."
      );
      return false;
    } finally {
      setBusyId(null);
    }
  }

  async function handleReject(requestId, note) {
    setBusyId(requestId);
    try {
      await rejectRequest(requestId, note);
      toast.success("Request rejected");
      setRequests((prev) => prev.filter((item) => item._id !== requestId));
      setMeta((prev) => ({ ...prev, total: Math.max(0, prev.total - 1) }));
      return true;
    } catch (err) {
      toast.error(
        err.normalized?.message ||
          err.response?.data?.message ||
          "Could not reject request."
      );
      return false;
    } finally {
      setBusyId(null);
    }
  }

  if (statusCode === 403) {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-velvet-rose mx-auto" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          Owner access only
        </h1>
        <p className="text-sm text-velvet-muted">
          Only the project owner can review join requests.
        </p>
        <Link
          to={`/projects/${id}`}
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Back to project
        </Link>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto px-5 py-12 space-y-8">
      <Link
        to={`/projects/${id}`}
        className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to {projectName || "project"}</span>
      </Link>

      <header className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Requests
        </p>
        <h1 className="text-3xl sm:text-4xl font-medium tracking-tight text-velvet-ink">
          Join requests{" "}
          {projectName && (
            <span className="font-serif italic font-normal text-velvet-lavender">
              · {projectName}
            </span>
          )}
        </h1>
      </header>

      <div
        role="tablist"
        aria-label="Request status"
        className="inline-flex rounded-full border border-velvet-line/16 bg-velvet-card/70 p-1"
      >
        {STATUS_TABS.map((tab) => {
          const selected = statusTab === tab.key;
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
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" />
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
      ) : loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <RequestSkeleton key={idx} />
          ))}
        </div>
      ) : requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={`No ${statusTab} requests`}
          description={
            statusTab === "pending"
              ? "When developers request to join your project, they will appear here with their match score."
              : `No requests with status "${statusTab}" yet.`
          }
        />
      ) : (
        <div className="space-y-4" aria-live="polite">
          {requests.map((reqItem) => (
            <RequestCard
              key={reqItem._id}
              request={reqItem}
              onAccept={handleAccept}
              onReject={handleReject}
              busyId={busyId}
            />
          ))}
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onPageChange={(nextPage) => {
              setLoading(true);
              setPage(nextPage);
            }}
          />
        </div>
      )}
    </main>
  );
}

export default ProjectRequests;
