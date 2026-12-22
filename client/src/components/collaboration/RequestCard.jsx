import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  GitBranch,
  Loader2,
  X,
} from "lucide-react";
import { getInitials } from "../../utils/profileUtils";
import { TEAM_ROLES } from "../../utils/teamUtils";
import CompatibilityBadge from "../matching/CompatibilityBadge";
import MatchBreakdown from "../matching/MatchBreakdown";
import RoleBadge from "./RoleBadge";
import RequestStatusPill from "./RequestStatusPill";

function RequestCard({ request, onAccept, onReject, busyId }) {
  const applicant = request.applicant || {};
  const isBusy = busyId === request._id;
  const [expanded, setExpanded] = useState(false);
  const [acceptOpen, setAcceptOpen] = useState(false);
  const [chosenRole, setChosenRole] = useState(request.preferredRole || "other");
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  async function confirmAccept() {
    const ok = await onAccept(request._id, chosenRole);
    if (ok) setAcceptOpen(false);
  }

  async function confirmReject() {
    const ok = await onReject(request._id, rejectNote.trim());
    if (ok) {
      setRejectOpen(false);
      setRejectNote("");
    }
  }

  return (
    <article className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 backdrop-blur-md p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-12 h-12 rounded-full overflow-hidden border border-velvet-line/30 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
            {applicant.avatar ? (
              <img src={applicant.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="font-mono text-sm font-semibold text-velvet-lavender">
                {getInitials(applicant.name)}
              </span>
            )}
          </span>
          <div className="min-w-0">
            <Link
              to={`/developers/${applicant._id}`}
              className="text-base font-medium text-velvet-ink hover:text-velvet-lavender transition-colors"
            >
              {applicant.name || "Developer"}
            </Link>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-velvet-muted capitalize">
              <span>{applicant.experienceLevel || "beginner"}</span>
              <span>· {applicant.availability || "available"}</span>
              {applicant.githubUsername && (
                <a
                  href={`https://github.com/${encodeURIComponent(applicant.githubUsername)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-velvet-lavender hover:text-velvet-ink normal-case"
                >
                  <GitBranch className="w-3 h-3" aria-hidden="true" />
                  @{applicant.githubUsername}
                  <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <RoleBadge role={request.preferredRole} />
          <RequestStatusPill status={request.status} />
          {request.compatibility && (
            <CompatibilityBadge score={request.compatibility.score} />
          )}
        </div>
      </div>

      {applicant.skills?.length > 0 && (
        <ul className="flex flex-wrap gap-1.5">
          {applicant.skills.slice(0, 8).map((skill) => (
            <li
              key={skill}
              className="rounded-full border border-velvet-line/16 bg-velvet-bg/70 px-2.5 py-0.5 font-mono text-[11px] text-velvet-body"
            >
              {skill}
            </li>
          ))}
        </ul>
      )}

      {request.message && (
        <p className="rounded-xl border border-velvet-line/12 bg-velvet-surface/75 px-4 py-3 text-sm leading-relaxed text-velvet-body whitespace-pre-line">
          {request.message}
        </p>
      )}

      {request.decisionNote && request.status === "rejected" && (
        <p className="text-xs text-velvet-muted">
          Decision note: <span className="text-velvet-body">{request.decisionNote}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-velvet-line/10">
        {request.compatibility ? (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors"
          >
            {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            <span>{expanded ? "Hide breakdown" : "Show match breakdown"}</span>
          </button>
        ) : (
          <span />
        )}

        {/* Owner decision buttons are UI convenience; server enforces 403 for non-owners. */}
        {request.status === "pending" && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setAcceptOpen((prev) => !prev);
                setRejectOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50 transition-colors"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Accept</span>
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => {
                setRejectOpen((prev) => !prev);
                setAcceptOpen(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/35 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-4 py-1.5 text-xs font-medium text-velvet-rose disabled:opacity-50 transition-colors"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reject</span>
            </button>
          </div>
        )}
      </div>

      {acceptOpen && (
        <div className="rounded-2xl border border-velvet-lavender/25 bg-velvet-surface p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs">
            <label htmlFor={`role-${request._id}`} className="text-velvet-body font-medium">
              Assign role
            </label>
            <select
              id={`role-${request._id}`}
              value={chosenRole}
              onChange={(e) => setChosenRole(e.target.value)}
              className="rounded-lg border border-velvet-line/20 bg-velvet-bg px-3 py-1.5 text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender"
            >
              {TEAM_ROLES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAcceptOpen(false)}
              className="rounded-full border border-velvet-line/20 px-3.5 py-1.5 text-xs text-velvet-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={confirmAccept}
              className="inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender px-4 py-1.5 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
            >
              {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
              Confirm accept
            </button>
          </div>
        </div>
      )}

      {rejectOpen && (
        <div className="rounded-2xl border border-velvet-rose/25 bg-velvet-surface p-4 space-y-3">
          <label htmlFor={`note-${request._id}`} className="block text-xs font-medium text-velvet-body">
            Optional note to applicant (max 300 chars)
          </label>
          <textarea
            id={`note-${request._id}`}
            rows={2}
            maxLength={300}
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
            placeholder="Thanks for applying! We've filled this role for now."
            className="w-full rounded-xl border border-velvet-line/20 bg-velvet-bg px-3 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-rose"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectOpen(false)}
              className="rounded-full border border-velvet-line/20 px-3.5 py-1.5 text-xs text-velvet-muted"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={confirmReject}
              className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/40 bg-velvet-rose/18 px-4 py-1.5 text-xs font-semibold text-velvet-rose disabled:opacity-50"
            >
              {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
              Confirm reject
            </button>
          </div>
        </div>
      )}

      {expanded && request.compatibility && (
        <MatchBreakdown compatibility={request.compatibility} />
      )}
    </article>
  );
}

export default RequestCard;
