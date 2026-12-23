import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { Bell, Bookmark, ChevronDown, LayoutDashboard, LogOut, Search, Settings, ShieldCheck, User } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { getPendingCount } from "../services/requestService";
import { getInitials } from "../utils/profileUtils";
import NotificationBell from "./notifications/NotificationBell";

function Navbar({ onOpenCommandPalette }) {
  const { user, loading, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const menuRef = useRef(null);

  // Fetch pending owner request count on login and route changes (no polling).
  useEffect(() => {
    if (!user) return;
    let isActive = true;
    getPendingCount()
      .then((data) => {
        if (isActive) setPendingCount(data.count || 0);
      })
      .catch(() => {});
    return () => {
      isActive = false;
    };
  }, [user, location.pathname]);

  const badgeCount = user ? pendingCount : 0;

  useEffect(() => {
    if (!menuOpen) return;

    function handleOutsideClick(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleEscape(event) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [menuOpen]);

  function handleLogout() {
    setMenuOpen(false);
    logout();
    toast.success("Logged out");
    navigate("/login");
  }

  return (
    <nav aria-label="Primary navigation" className="sticky top-0 z-50 bg-velvet-bg/70 backdrop-blur-xl border-b border-velvet-line/10">
      <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
        <Link
          to="/"
          className="text-[15px] font-semibold tracking-tight text-velvet-ink shrink-0 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/50"
        >
          Forge<span className="text-velvet-lavender">Hub</span>
        </Link>

        {/* Avoid flashing Login/Sign up while checking a saved token on refresh. */}
        {!loading && (
          <div className="flex items-center gap-3 sm:gap-4 text-sm min-w-0">
            {typeof onOpenCommandPalette === "function" && (
              <button
                type="button"
                onClick={onOpenCommandPalette}
                aria-label="Open quick jump menu (Ctrl+K)"
                className="inline-flex items-center gap-2 rounded-full border border-velvet-line/16 bg-velvet-card/70 hover:bg-velvet-elevated px-2.5 sm:px-3 py-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/50"
              >
                <Search className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden md:inline">Jump</span>
                <kbd className="hidden md:inline rounded border border-velvet-line/18 bg-velvet-bg px-1.5 py-0.5 font-mono text-[10px] text-velvet-subtle leading-none">
                  Ctrl K
                </kbd>
              </button>
            )}
            {user ? (
              <>
                <div className="hidden sm:flex items-center gap-1">
                  {[
                    { to: "/showcase", label: "Showcase" },
                    { to: "/projects", label: "Projects" },
                    { to: "/my-projects", label: "My projects" },
                    { to: "/my-requests", label: "Requests", badge: badgeCount },
                  ].map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      className={({ isActive }) =>
                        `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/50 ${
                          isActive
                            ? "bg-velvet-lavender/14 text-velvet-ink"
                            : "text-velvet-muted hover:text-velvet-ink"
                        }`
                      }
                    >
                      <span>{item.label}</span>
                      {item.badge > 0 && (
                        <span className="rounded-full bg-velvet-rose px-1.5 py-0.5 font-mono text-[10px] font-semibold text-velvet-bg leading-none">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>

                <NotificationBell />

                <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Account menu"
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-2.5 rounded-full border border-velvet-line/20 bg-velvet-card/70 hover:bg-velvet-elevated pl-1.5 pr-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/60"
                >
                  <span className="w-7 h-7 rounded-full overflow-hidden border border-velvet-line/30 bg-velvet-lavender/15 flex items-center justify-center shrink-0">
                    {user.avatar ? (
                      <img
                        src={user.avatar}
                        alt=""
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-[10px] font-semibold text-velvet-lavender">
                        {getInitials(user.name)}
                      </span>
                    )}
                  </span>
                  <span className="hidden sm:inline max-w-32 truncate text-xs font-medium text-velvet-ink">
                    {user.name}
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-velvet-muted transition-transform ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-2xl border border-velvet-line/16 bg-velvet-card/95 backdrop-blur-xl p-1.5 shadow-2xl shadow-black/50"
                  >
                    <Link
                      role="menuitem"
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <User className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
                      <span>Profile</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <LayoutDashboard className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
                      <span>Dashboard</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/bookmarks"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <Bookmark className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
                      <span>Bookmarks</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/settings/account"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <Settings className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
                      <span>Account settings</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/settings/notifications"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <Bell className="w-3.5 h-3.5 text-velvet-lavender" aria-hidden="true" />
                      <span>Notification settings</span>
                    </Link>
                    {/* UI convenience only: real admin access is enforced by protect + requireAdmin on the server. */}
                    {user.role === "admin" && (
                      <Link
                        role="menuitem"
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-rose hover:bg-velvet-rose/10 transition-colors"
                      >
                        <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Admin</span>
                      </Link>
                    )}
                    <Link
                      role="menuitem"
                      to="/showcase"
                      onClick={() => setMenuOpen(false)}
                      className="sm:hidden flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <span>Showcase</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/projects"
                      onClick={() => setMenuOpen(false)}
                      className="sm:hidden flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <span>Projects</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/my-projects"
                      onClick={() => setMenuOpen(false)}
                      className="sm:hidden flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <span>My projects</span>
                    </Link>
                    <Link
                      role="menuitem"
                      to="/my-requests"
                      onClick={() => setMenuOpen(false)}
                      className="sm:hidden flex items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-body hover:bg-velvet-elevated hover:text-velvet-ink transition-colors"
                    >
                      <span>Requests</span>
                      {badgeCount > 0 && (
                        <span className="rounded-full bg-velvet-rose px-1.5 py-0.5 font-mono text-[10px] font-semibold text-velvet-bg leading-none">
                          {badgeCount}
                        </span>
                      )}
                    </Link>
                    <div className="my-1 h-px bg-velvet-line/12" />
                    <button
                      role="menuitem"
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-velvet-rose hover:bg-velvet-rose/10 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Logout</span>
                    </button>
                  </div>
                )}
              </div>
              </>
            ) : (
              <>
                <Link
                  to="/showcase"
                  className="text-velvet-muted hover:text-velvet-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/50"
                >
                  Showcase
                </Link>
                <Link
                  to="/login"
                  className="text-velvet-muted hover:text-velvet-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/50"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="bg-velvet-lavender hover:bg-velvet-lavender-hover text-velvet-lavender-ink px-4 py-1.5 rounded-full text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-bg"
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
