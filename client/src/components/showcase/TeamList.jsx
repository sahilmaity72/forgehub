import { getInitials } from "../../utils/profileUtils";
import RoleBadge from "../collaboration/RoleBadge";

function TeamList({ members = [] }) {
  if (!Array.isArray(members) || members.length === 0) {
    return (
      <section className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-2">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Built by
        </h2>
        <p className="text-xs text-velvet-muted">
          Team members chose not to display their profiles publicly.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-velvet-line/14 bg-velvet-card/65 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Built by
        </h2>
        <span className="font-mono text-[11px] text-velvet-subtle">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
      </div>

      <ul className="divide-y divide-velvet-line/10">
        {members.map((member) => (
          <li
            key={member._id || member.name}
            className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-9 h-9 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
                {member.avatar ? (
                  <img
                    src={member.avatar}
                    alt=""
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-[11px] font-semibold text-velvet-lavender">
                    {getInitials(member.name)}
                  </span>
                )}
              </span>
              <span className="text-sm font-medium text-velvet-ink truncate">
                {member.name}
              </span>
            </div>
            <RoleBadge role={member.role || "other"} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default TeamList;
