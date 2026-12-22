import { formatTeamRole } from "../../utils/teamUtils";

function RoleBadge({ role }) {
  return (
    <span className="inline-flex items-center rounded-full border border-velvet-line/20 bg-velvet-lavender/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-velvet-lavender whitespace-nowrap">
      {formatTeamRole(role)}
    </span>
  );
}

export default RoleBadge;
