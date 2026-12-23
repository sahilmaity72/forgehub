import { useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { getAdminStats } from "../../services/adminService";
import StatCard from "../../components/admin/StatCard";

const TOOLTIP_STYLE = {
  backgroundColor: "var(--color-velvet-card)",
  border: "1px solid rgb(216 198 255 / 0.18)",
  borderRadius: "12px",
  color: "var(--color-velvet-ink)",
  fontSize: "12px",
};

function SeriesChart({ title, data = [], stroke, unit }) {
  const total = data.reduce((sum, d) => sum + (Number(d.count) || 0), 0);
  return (
    <section className="rounded-3xl border border-velvet-line/14 bg-velvet-card/70 p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          {title}
        </h2>
        <span className="font-mono text-xs text-velvet-lavender">
          {total} total (30d)
        </span>
      </div>
      <p className="sr-only">
        {title}: {total} {unit} over the last 30 UTC days.
      </p>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgb(216 198 255 / 0.08)" />
            <XAxis
              dataKey="date"
              tickFormatter={(v) => String(v).slice(5)}
              tick={{ fill: "var(--color-velvet-faint)", fontSize: 10 }}
              stroke="rgb(216 198 255 / 0.12)"
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: "var(--color-velvet-faint)", fontSize: 10 }}
              stroke="rgb(216 198 255 / 0.12)"
            />
            <Tooltip contentStyle={TOOLTIP_STYLE} />
            <Line
              type="monotone"
              dataKey="count"
              stroke={stroke}
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}

function DistChart({ title, data = [], fill }) {
  const summary = data.map((d) => `${d.key}: ${d.count}`).join(", ");
  return (
    <section className="rounded-3xl border border-velvet-line/14 bg-velvet-card/70 p-5 space-y-4">
      <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
        {title}
      </h2>
      {data.length === 0 ? (
        <p className="text-xs text-velvet-muted py-10 text-center">No data yet.</p>
      ) : (
        <>
          <p className="sr-only">
            {title}. {summary}.
          </p>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} margin={{ left: -16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgb(216 198 255 / 0.08)" />
                <XAxis
                  dataKey="key"
                  tick={{ fill: "var(--color-velvet-faint)", fontSize: 10 }}
                  stroke="rgb(216 198 255 / 0.12)"
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fill: "var(--color-velvet-faint)", fontSize: 10 }}
                  stroke="rgb(216 198 255 / 0.12)"
                />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Bar dataKey="count" fill={fill} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}

function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    getAdminStats({ signal: controller.signal })
      .then((data) => setStats(data))
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load admin stats.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  const counts = stats?.counts || {};
  const updatedLabel = stats?.generatedAt
    ? new Date(stats.generatedAt).toLocaleTimeString()
    : "";

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
            Administration
          </p>
          <h1 className="text-3xl font-medium text-velvet-ink">
            Platform{" "}
            <span className="font-serif italic font-normal text-velvet-lavender">
              overview
            </span>
          </h1>
          {updatedLabel && (
            <p className="font-mono text-[11px] text-velvet-faint">
              Updated {updatedLabel} (cached 60s)
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/20 bg-velvet-surface hover:bg-velvet-elevated px-4 py-2 text-xs font-medium text-velvet-body disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </header>

      {loading && !stats ? (
        <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/60 p-16 flex flex-col items-center gap-3 text-velvet-muted">
          <Loader2 className="w-6 h-6 animate-spin text-velvet-lavender" aria-hidden="true" />
          <p className="text-xs">Loading platform metrics...</p>
        </div>
      ) : error ? (
        <div role="alert" className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3">
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
          <p className="text-sm text-velvet-rose">{error}</p>
        </div>
      ) : (
        <>
          <section aria-label="Key metrics" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            <StatCard label="Total users" value={counts.totalUsers} hint={`${counts.newUsers7d || 0} new in 7d`} />
            <StatCard label="Active users (7d)" value={counts.activeUsers7d} tone="text-velvet-lavender" />
            <StatCard label="Suspended users" value={counts.suspendedUsers} tone="text-velvet-rose" />
            <StatCard label="Open reports" value={counts.openReports} tone={counts.openReports > 0 ? "text-velvet-rose" : "text-velvet-ink"} />
            <StatCard label="Projects" value={counts.totalProjects} />
            <StatCard label="Active teams" value={counts.activeTeams} tone="text-velvet-lavender" />
            <StatCard label="Completed projects" value={counts.completedProjects} />
            <StatCard label="Published showcases" value={counts.publishedShowcases} tone="text-velvet-lavender" />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <SeriesChart
              title="Signups (last 30 days)"
              data={stats?.series?.signups}
              stroke="var(--color-velvet-lavender)"
              unit="signups"
            />
            <SeriesChart
              title="Projects created (last 30 days)"
              data={stats?.series?.projectsCreated}
              stroke="var(--color-velvet-rose)"
              unit="projects"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <DistChart
              title="Projects by category"
              data={stats?.distributions?.projectsByCategory}
              fill="var(--color-velvet-lavender)"
            />
            <DistChart
              title="Projects by status"
              data={stats?.distributions?.projectsByStatus}
              fill="var(--color-velvet-glow)"
            />
            <DistChart
              title="Users by experience"
              data={stats?.distributions?.usersByExperience}
              fill="var(--color-velvet-rose)"
            />
            <DistChart
              title="Top skills"
              data={stats?.distributions?.topSkills}
              fill="var(--color-velvet-lavender)"
            />
          </div>
        </>
      )}
    </div>
  );
}

export default AdminOverview;
