import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  BarChart3,
  Flag,
  Layers,
  ScrollText,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getAdminStats } from "../../services/adminService";
import AdminErrorBoundary from "./AdminErrorBoundary";

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: BarChart3, end: true },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/reports", label: "Reports", icon: Flag, badgeKey: "openReports" },
  { to: "/admin/content", label: "Content", icon: Layers },
  { to: "/admin/audit", label: "Audit log", icon: ScrollText },
];

function AdminLayout() {
  const [openReports, setOpenReports] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getAdminStats({ signal: controller.signal })
      .then((data) => setOpenReports(data?.counts?.openReports || 0))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-5 py-8 flex flex-col lg:flex-row gap-8">
      <aside
        aria-label="Admin navigation"
        className="w-full lg:w-60 shrink-0 space-y-4"
      >
        <div className="inline-flex items-center gap-2 rounded-full border border-velvet-rose/35 bg-velvet-rose/12 px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-velvet-rose">
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Admin mode</span>
        </div>

        <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const badge = item.badgeKey === "openReports" ? openReports : 0;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center justify-between gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender ${
                    isActive
                      ? "bg-velvet-lavender/16 text-velvet-ink border border-velvet-lavender/25"
                      : "text-velvet-muted hover:text-velvet-ink hover:bg-velvet-card/70 border border-transparent"
                  }`
                }
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4 text-velvet-lavender shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {badge > 0 && (
                  <span className="rounded-full bg-velvet-rose px-1.5 py-0.5 font-mono text-[10px] font-semibold text-velvet-bg leading-none">
                    {badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </aside>

      <main className="flex-1 min-w-0">
        <AdminErrorBoundary>
          <Outlet />
        </AdminErrorBoundary>
      </main>
    </div>
  );
}

export default AdminLayout;
