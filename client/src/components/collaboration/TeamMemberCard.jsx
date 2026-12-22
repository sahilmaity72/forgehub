import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, LogOut, Trash2 } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";
import { TEAM_ROLES } from "../../utils/teamUtils";
import RoleBadge from "./RoleBadge";
import PresenceDot from "../chat/PresenceDot";

function TeamMemberCard({
  member,
  currentUserId,
  viewerIsOwner,
  online = false,
  onRoleChange,
  onRemove,
  busy = false,
}) {
  const isSelf = String(member._id) === String(currentUserId);
  // UI convenience only: real authorization is enforced on the server (403).
  const canChangeRole = viewerIsOwner || isSelf;
  const canRemove = viewerIsOwner ? !member.isOwner : isSelf && !member.isOwner;
  const [editingRole, setEditingRole] = useState(false);

  async function handleRoleSelect(event) {
    const nextRole = event.target.value;
    if (nextRole === member.role) {
      setEditingRole(false);
      return;
    }
    const ok = await onRoleChange(member._id, nextRole);
    if (ok) setEditingRole(false);
  }

  return (
    <article className="rounded-2xl border border-velvet-line/14 bg-velvet-card/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="relative shrink-0">
          <span className="w-11 h-11 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center">
            {member.avatar ? (
              <img src={member.avatar} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="font-mono text-xs font-semibold text-velvet-lavender">
                {getInitials(member.name)}
              </span>
            )}
          </span>
          <PresenceDot online={online} className="absolute -bottom-0.5 -right-0.5" />
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/developers/${member._id}`}
              className="text-sm font-medium text-velvet-ink hover:text-velvet-lavender transition-colors truncate"
            >
              {member.name}
            </Link>
            {member.isOwner && (
              <span className="rounded-full border border-velvet-rose/30 bg-velvet-rose/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-velvet-rose">
                Owner
              </span>
            )}
            {isSelf && !member.isOwner && (
              <span className="font-mono text-[10px] text-velvet-subtle">(you)</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {editingRole ? (
              <select
                aria-label={`Select role for ${member.name}`}
                defaultValue={member.role}
                disabled={busy}
                onChange={handleRoleSelect}
                onBlur={() => setEditingRole(false)}
                autoFocus
                className="rounded-lg border border-velvet-line/25 bg-velvet-bg px-2.5 py-1 font-mono text-xs text-velvet-ink focus:outline-none focus:border-velvet-lavender"
              >
                {TEAM_ROLES.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            ) : (
              <RoleBadge role={member.role} />
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {canChangeRole && !editingRole && (
          <button
            type="button"
            disabled={busy}
            onClick={() => setEditingRole(true)}
            className="rounded-full border border-velvet-line/20 bg-velvet-elevated hover:bg-velvet-bg px-3.5 py-1.5 text-xs font-medium text-velvet-body disabled:opacity-50 transition-colors"
          >
            Change role
          </button>
        )}

        {canRemove && (
          <button
            type="button"
            disabled={busy}
            onClick={() => onRemove(member)}
            className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/30 bg-velvet-rose/10 hover:bg-velvet-rose/20 px-3.5 py-1.5 text-xs font-medium text-velvet-rose disabled:opacity-50 transition-colors"
          >
            {busy ? (
              <Loader2 className="w-3 h-3 animate-spin" />
            ) : isSelf ? (
              <LogOut className="w-3 h-3" aria-hidden="true" />
            ) : (
              <Trash2 className="w-3 h-3" aria-hidden="true" />
            )}
            <span>{isSelf ? "Leave team" : "Remove"}</span>
          </button>
        )}
      </div>
    </article>
  );
}

export default TeamMemberCard;
