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
    <nav className="sticky top-0 z-50 bg-[#0e0c15]/70 backdrop-blur-xl border-b border-[#d8c6ff]/10">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="text-[15px] font-semibold tracking-[-0.02em] text-[#f7f4fc] shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff]/50"
        >
          Forge<span className="text-[#dfd2ff]">Hub</span>
        </Link>

        {/* Avoid flashing Login/Sign up while checking a saved token on refresh. */}
        {!loading && (
          <div className="flex items-center gap-4 sm:gap-5 text-sm min-w-0">
            {user ? (
              <>
                <span className="hidden sm:inline-flex items-center gap-1.5 text-[#aea5c4] max-w-40 truncate">
                  <User className="w-3.5 h-3.5 text-[#dfd2ff] shrink-0" />
                  <span className="truncate">{user.name}</span>
                </span>
                <Link
                  to="/dashboard"
                  className="text-[#aea5c4] hover:text-[#f7f4fc] transition-colors shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff]/50"
                >
                  Dashboard
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 border border-[#d8c6ff]/20 bg-[#1c1729]/60 hover:bg-[#272038] text-[#e9e0ff] px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff]/50"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="text-[#aea5c4] hover:text-[#f7f4fc] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff]/50"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-[#dfd2ff] hover:bg-[#ece4ff] text-[#161124] px-4 py-1.5 rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0c15]"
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
