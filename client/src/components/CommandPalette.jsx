import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bookmark,
  Compass,
  FolderGit2,
  Home,
  Inbox,
  LayoutDashboard,
  LogIn,
  Plus,
  Search,
  Sparkles,
  User,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const AUTH_COMMANDS = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard, keywords: "home overview tasks" },
  { label: "Public showcase", path: "/showcase", icon: Sparkles, keywords: "gallery completed shipped" },
  { label: "Bookmarks", path: "/bookmarks", icon: Bookmark, keywords: "saved favorites showcase" },
  { label: "Explore projects", path: "/projects", icon: Compass, keywords: "discover browse teams" },
  { label: "Best-matching projects", path: "/projects?sort=match", icon: Sparkles, keywords: "smart match compatibility" },
  { label: "Create new project", path: "/projects/new", icon: Plus, keywords: "new launch start" },
  { label: "My projects", path: "/my-projects", icon: FolderGit2, keywords: "owned joined teams" },
  { label: "My join requests", path: "/my-requests", icon: Inbox, keywords: "applications pending" },
  { label: "My profile", path: "/profile", icon: User, keywords: "skills bio avatar" },
  { label: "Edit profile", path: "/profile/edit", icon: User, keywords: "settings update skills" },
];

const PUBLIC_COMMANDS = [
  { label: "Home", path: "/", icon: Home, keywords: "landing" },
  { label: "Public showcase", path: "/showcase", icon: Sparkles, keywords: "gallery completed shipped" },
  { label: "Log in", path: "/login", icon: LogIn, keywords: "signin auth" },
  { label: "Sign up", path: "/register", icon: UserPlus, keywords: "create account register" },
];

function CommandPalette({ open, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  const commands = useMemo(
    () => (user ? AUTH_COMMANDS : PUBLIC_COMMANDS),
    [user]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands;
    return commands.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q) ||
        item.keywords.includes(q)
    );
  }, [commands, query]);

  const safeIndex =
    filtered.length > 0 ? Math.min(activeIndex, filtered.length - 1) : 0;

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement;
    inputRef.current?.focus();

    return () => {
      if (previouslyFocused && typeof previouslyFocused.focus === "function") {
        previouslyFocused.focus();
      }
    };
  }, [open]);

  function handleSelect(path) {
    onClose();
    setQuery("");
    setActiveIndex(0);
    navigate(path);
  }

  function handleKeyDown(event) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev + 1) % filtered.length : 0
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) =>
        filtered.length > 0 ? (prev - 1 + filtered.length) % filtered.length : 0
      );
      return;
    }
    if (event.key === "Enter" && filtered[safeIndex]) {
      event.preventDefault();
      handleSelect(filtered[safeIndex].path);
    }
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-20 sm:pt-28 bg-velvet-bg/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl border border-velvet-line/25 bg-velvet-card/95 backdrop-blur-xl shadow-2xl shadow-black/60 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-velvet-line/14">
          <Search className="w-4 h-4 text-velvet-lavender shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Jump to a page or action..."
            aria-label="Search commands"
            className="flex-1 min-w-0 bg-transparent text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="rounded-full p-1 text-velvet-muted hover:text-velvet-ink hover:bg-velvet-elevated transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <ul role="listbox" className="p-2 max-h-80 overflow-y-auto space-y-0.5">
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs text-velvet-muted">
              No matching pages for &ldquo;{query}&rdquo;
            </li>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === safeIndex;
              return (
                <li key={item.path} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleSelect(item.path)}
                    className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left text-xs font-medium transition-colors ${
                      active
                        ? "bg-velvet-lavender/15 text-velvet-ink"
                        : "text-velvet-body hover:bg-velvet-elevated"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Icon className="w-4 h-4 text-velvet-lavender shrink-0" aria-hidden="true" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    <span className="font-mono text-[10px] text-velvet-subtle shrink-0">
                      {item.path}
                    </span>
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="px-4 py-2 border-t border-velvet-line/12 flex items-center justify-between text-[11px] font-mono text-velvet-faint">
          <span>↑↓ Navigate · Enter Open</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}

export default CommandPalette;
