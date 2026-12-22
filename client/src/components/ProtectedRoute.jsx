import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Wait until AuthContext finishes verifying any saved token before redirecting.
  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
        <p className="text-sm">Restoring your session...</p>
      </div>
    );
  }

  // Remember the page the user tried to visit so Login can send them back there.
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default ProtectedRoute;
