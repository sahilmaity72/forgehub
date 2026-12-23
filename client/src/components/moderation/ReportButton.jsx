import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Flag } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import ReportDialog from "./ReportDialog";

function ReportButton({ targetType, targetId, targetLabel, isOwn = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  if (isOwn) return null;

  function handleClick() {
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    setOpen(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/16 bg-velvet-surface hover:border-velvet-rose/35 hover:text-velvet-rose px-3 py-1.5 text-[11px] font-medium text-velvet-muted transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-rose"
      >
        <Flag className="w-3 h-3" aria-hidden="true" />
        <span>{user ? "Report" : "Log in to report"}</span>
      </button>

      <ReportDialog
        open={open}
        targetType={targetType}
        targetId={targetId}
        targetLabel={targetLabel}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

export default ReportButton;
