import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { withdrawRequest } from "../../services/requestService";
import JoinRequestDialog from "./JoinRequestDialog";

function JoinButton({ project, onViewerChange }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);

  const viewer = project?.viewer || {};
  const memberCount = project?.memberCount ?? project?.members?.length ?? 0;
  const isFull = memberCount >= (project?.maxTeamSize ?? 0);
  const latestReq = viewer.request;
  const requestCount = viewer.requestCount ?? 0;

  async function handleWithdraw() {
    if (!latestReq?._id) return;
    setWithdrawing(true);
    try {
      const updated = await withdrawRequest(latestReq._id);
      toast.success("Request withdrawn");
      onViewerChange({
        ...viewer,
        request: { _id: updated._id, status: updated.status },
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Could not withdraw request.");
    } finally {
      setWithdrawing(false);
    }
  }

  if (viewer.isOwner) {
    return (
      <span className="inline-flex items-center rounded-full border border-velvet-lavender/30 bg-velvet-lavender/12 px-4 py-1.5 font-mono text-xs text-velvet-lavender">
        You own this project
      </span>
    );
  }

  if (viewer.isMember) {
    return (
      <Link
        to={`/projects/${project._id}/workspace`}
        className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink transition-colors"
      >
        <span>You're on this team</span>
        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
      </Link>
    );
  }

  if (latestReq?.status === "pending") {
    return (
      <div className="flex flex-wrap items-center gap-2" aria-live="polite">
        <span className="rounded-full border border-velvet-rose/35 bg-velvet-rose/12 px-3.5 py-1.5 font-mono text-xs text-velvet-rose">
          Request pending
        </span>
        <button
          type="button"
          onClick={handleWithdraw}
          disabled={withdrawing}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-3.5 py-1.5 text-xs font-medium text-velvet-body disabled:opacity-50 transition-colors"
        >
          {withdrawing && <Loader2 className="w-3 h-3 animate-spin" />}
          <span>Withdraw</span>
        </button>
      </div>
    );
  }

  if (project.status !== "recruiting") {
    return (
      <span className="rounded-full border border-velvet-line/16 bg-velvet-surface px-4 py-1.5 font-mono text-xs text-velvet-muted">
        Not recruiting
      </span>
    );
  }

  if (isFull) {
    return (
      <span className="rounded-full border border-velvet-line/16 bg-velvet-surface px-4 py-1.5 font-mono text-xs text-velvet-muted">
        Team is full
      </span>
    );
  }

  if (latestReq?.status === "rejected" && requestCount >= 3) {
    return (
      <span className="rounded-full border border-velvet-line/16 bg-velvet-surface px-4 py-1.5 font-mono text-xs text-velvet-muted">
        Request limit reached (3/3)
      </span>
    );
  }

  const label =
    latestReq?.status === "rejected" ? "Request again" : "Request to join";

  return (
    <>
      <button
        type="button"
        onClick={() => setDialogOpen(true)}
        className="inline-flex items-center gap-2 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink shadow-lg shadow-velvet-glow/20 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
      >
        <span>{label}</span>
      </button>

      <JoinRequestDialog
        open={dialogOpen}
        project={project}
        onClose={() => setDialogOpen(false)}
        onSubmitted={(created) => {
          setDialogOpen(false);
          onViewerChange({
            ...viewer,
            request: { _id: created._id, status: created.status },
            requestCount: requestCount + 1,
          });
        }}
      />
    </>
  );
}

export default JoinButton;
