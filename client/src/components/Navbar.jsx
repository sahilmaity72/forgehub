import { Link, useNavigate } from "react-router-dom";
import { LogOut, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

function Navbar() {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    toast.success("Logged out");
    navigate("/login");
  }

  return (
    <nav className="bg-slate-900 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="text-xl font-bold text-indigo-400 shrink-0">
          ForgeHub
        </Link>

        {/* Avoid flashing Login/Sign up while checking a saved token on refresh. */}
        {!loading && (
          <div className="flex items-center gap-3 sm:gap-4 text-sm min-w-0">
            {user ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-300 max-w-[160px] truncate">
                  <User className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="truncate">{user.name}</span>
                </span>
                <Link
                  to="/dashboard"
                  className="text-slate-300 hover:text-white transition-colors shrink-0"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg transition-colors shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-slate-300 hover:text-white transition-colors"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-indigo-500 hover:bg-indigo-400 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  Sign up
                </Link>
              </>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}

export default Navbar;
