import { Link, Navigate, useLocation } from "react-router-dom";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAuth } from "../context/AuthContext";

// UI convenience only: hides admin pages from non-admins.
// Real security is enforced on the server by `protect` + `requireAdmin` (401/403),
// which read role directly from MongoDB on every request.
function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[calc(100vh-4rem)] flex flex-col items-center justify-center gap-3 text-velvet-muted">
        <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
        <p className="text-sm">Checking access...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== "admin") {
    return (
      <main className="max-w-lg mx-auto px-5 py-24 text-center space-y-4">
        <ShieldAlert className="w-10 h-10 text-velvet-rose mx-auto" aria-hidden="true" />
        <h1 className="font-serif italic text-3xl text-velvet-ink">
          You don&apos;t have access
        </h1>
        <p className="text-sm text-velvet-muted">
          This area is restricted to ForgeHub administrators.
        </p>
        <Link
          to="/dashboard"
          className="inline-block rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Back to Dashboard
        </Link>
      </main>
    );
  }

  return children;
}

export default AdminRoute;
