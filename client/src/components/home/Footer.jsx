import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const linkClass =
  "text-sm text-velvet-subtle hover:text-velvet-ink transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender/50 focus-visible:ring-offset-2 focus-visible:ring-offset-velvet-bg";

function Footer() {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-velvet-line/10 px-5 py-12">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-velvet-ink">
            Forge<span className="text-velvet-lavender">Hub</span>
          </p>
          <p className="mt-1 text-xs text-velvet-faint">
            Discover · Match · Form Teams · Build · Manage · Showcase
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
          <Link to="/" className={linkClass}>
            Home
          </Link>
          <Link to="/showcase" className={linkClass}>
            Showcase
          </Link>
          {user ? (
            <Link to="/dashboard" className={linkClass}>
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className={linkClass}>
                Sign in
              </Link>
              <Link to="/register" className={linkClass}>
                Get Started
              </Link>
            </>
          )}
          <span className="font-mono text-xs text-velvet-faint">
            © {year} ForgeHub
          </span>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
