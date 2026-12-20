import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

const linkClass =
  "text-sm text-[#9b90b5] hover:text-[#f7f4fc] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#dfd2ff]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0e0c15]";

function Footer() {
  const { user } = useAuth();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[#d8c6ff]/8 px-5 py-12">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
        <div>
          <p className="text-[15px] font-semibold tracking-[-0.02em] text-[#f7f4fc]">
            Forge<span className="text-[#dfd2ff]">Hub</span>
          </p>
          <p className="mt-1 text-xs text-[#7a7091]">
            Discover · Match · Form Teams · Build · Manage · Showcase
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
          <Link to="/" className={linkClass}>
            Home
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
          <span className="font-mono text-xs text-[#7a7091]">
            © {year} ForgeHub
          </span>
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
