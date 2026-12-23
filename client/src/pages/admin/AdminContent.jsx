import { useEffect, useState } from "react";
import { AlertCircle, Loader2, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import {
  deleteAdminProject,
  featureAdminShowcase,
  hideAdminShowcase,
  listAdminProjects,
  listAdminShowcases,
  restoreAdminShowcase,
  unfeatureAdminShowcase,
} from "../../services/adminService";
import AdminTable from "../../components/admin/AdminTable";
import AdminStatusPill from "../../components/admin/AdminStatusPill";
import ReasonDialog from "../../components/admin/ReasonDialog";
import Pagination from "../../components/projects/Pagination";

const MAX_FEATURED = 12;

function AdminContent() {
  const [tab, setTab] = useState("showcases");
  const [statusFilter, setStatusFilter] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [featuredCount, setFeaturedCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [hideTarget, setHideTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    const params = { page, limit: 20 };
    if (statusFilter) params.status = statusFilter;
    if (tab === "showcases" && featuredOnly) params.featured = "true";

    const req = tab === "showcases"
      ? listAdminShowcases(params, { signal: controller.signal })
      : listAdminProjects(params, { signal: controller.signal });

    req
      .then((data) => {
        setItems(data.items || []);
        setTotalPages(data.totalPages || 1);
        if (typeof data.featuredCount === "number") {
          setFeaturedCount(data.featuredCount);
        }
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load content.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [tab, statusFilter, featuredOnly, page, reloadKey]);

  async function runShowcaseAction(fn, successMsg) {
    setBusy(true);
    try {
      await fn();
      toast.success(successMsg);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.normalized?.message || "Action failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Moderation
        </p>
        <h1 className="text-3xl font-medium text-velvet-ink">
          Manage{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            content
          </span>
        </h1>
        <p className="inline-flex items-center gap-2 rounded-xl border border-velvet-line/14 bg-velvet-surface px-3.5 py-2 text-xs text-velvet-muted">
          <ShieldAlert className="w-3.5 h-3.5 text-velvet-lavender shrink-0" aria-hidden="true" />
          <span>Admins cannot see private workspaces (chat and tasks).</span>
        </p>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex gap-2">
          {["showcases", "projects"].map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => {
                setTab(key);
                setStatusFilter("");
                setFeaturedOnly(false);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize ${
                tab === key
                  ? "bg-velvet-lavender text-velvet-lavender-ink font-semibold"
                  : "border border-velvet-line/16 bg-velvet-surface text-velvet-muted"
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            aria-label="Filter by status"
            className="rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3 py-1.5 text-xs text-velvet-ink"
          >
            <option value="">All statuses</option>
            {(tab === "showcases"
              ? ["draft", "published", "hidden"]
              : ["recruiting", "in-progress", "completed"]
            ).map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </select>

          {tab === "showcases" && (
            <label className="inline-flex items-center gap-2 text-xs text-velvet-body">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => { setFeaturedOnly(e.target.checked); setPage(1); }}
              />
              <span>Featured only</span>
            </label>
          )}
        </div>
      </div>

      {loading ? (
        <div className="p-12 flex justify-center">
          <Loader2 className="w-5 h-5 animate-spin text-velvet-lavender" aria-hidden="true" />
        </div>
      ) : error ? (
        <div role="alert" className="rounded-2xl border border-velvet-rose/35 bg-velvet-rose/10 p-6 flex items-center gap-2 text-xs text-velvet-rose">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : items.length === 0 ? (
        <p className="rounded-2xl border border-velvet-line/14 bg-velvet-card/55 p-8 text-center text-xs text-velvet-muted">
          No {tab} found.
        </p>
      ) : tab === "showcases" ? (
        <AdminTable
          caption="Showcases"
          columns={["Title", "Owner", "Status", "Featured", "Likes", "Reports", "Actions"]}
        >
          {items.map((sc) => (
            <tr key={sc._id} className="hover:bg-velvet-elevated/40">
              <td className="px-4 py-3 font-medium text-velvet-ink">{sc.title}</td>
              <td className="px-4 py-3 text-velvet-muted">{sc.owner?.name || "—"}</td>
              <td className="px-4 py-3"><AdminStatusPill value={sc.status} /></td>
              <td className="px-4 py-3">{sc.featured ? <AdminStatusPill value="featured" label="Featured" /> : "—"}</td>
              <td className="px-4 py-3 font-mono text-velvet-body">{sc.likeCount}</td>
              <td className="px-4 py-3 font-mono text-velvet-rose">{sc.openReports || 0}</td>
              <td className="px-4 py-3 whitespace-nowrap space-x-2">
                {sc.status === "hidden" ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runShowcaseAction(() => restoreAdminShowcase(sc._id), "Showcase restored")}
                    className="rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 px-3 py-1 text-[11px] text-velvet-lavender"
                  >
                    Restore
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setHideTarget(sc)}
                    className="rounded-full border border-velvet-rose/35 bg-velvet-rose/10 px-3 py-1 text-[11px] text-velvet-rose"
                  >
                    Hide
                  </button>
                )}
                {sc.featured ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runShowcaseAction(() => unfeatureAdminShowcase(sc._id), "Removed from featured")}
                    className="rounded-full border border-velvet-line/25 bg-velvet-elevated px-3 py-1 text-[11px] text-velvet-body"
                  >
                    Unfeature
                  </button>
                ) : sc.status === "published" ? (
                  <button
                    type="button"
                    disabled={busy || featuredCount >= MAX_FEATURED}
                    title={featuredCount >= MAX_FEATURED ? `Max ${MAX_FEATURED} featured reached` : "Feature showcase"}
                    onClick={() => runShowcaseAction(() => featureAdminShowcase(sc._id), "Showcase featured")}
                    className="rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 px-3 py-1 text-[11px] text-velvet-lavender disabled:opacity-40"
                  >
                    Feature
                  </button>
                ) : null}
              </td>
            </tr>
          ))}
        </AdminTable>
      ) : (
        <AdminTable
          caption="Projects"
          columns={["Name", "Owner", "Status", "Members", "Reports", "Actions"]}
        >
          {items.map((p) => (
            <tr key={p._id} className="hover:bg-velvet-elevated/40">
              <td className="px-4 py-3 font-medium text-velvet-ink">{p.name}</td>
              <td className="px-4 py-3 text-velvet-muted">{p.owner?.name || "—"}</td>
              <td className="px-4 py-3"><AdminStatusPill value={p.status} /></td>
              <td className="px-4 py-3 font-mono text-velvet-body">{p.memberCount} / {p.maxTeamSize}</td>
              <td className="px-4 py-3 font-mono text-velvet-rose">{p.openReports || 0}</td>
              <td className="px-4 py-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDeleteTarget(p)}
                  className="rounded-full border border-velvet-rose/35 bg-velvet-rose/10 px-3 py-1 text-[11px] text-velvet-rose"
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}

      <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />

      <ReasonDialog
        open={Boolean(hideTarget)}
        title={`Hide "${hideTarget?.title || "showcase"}"?`}
        description="The showcase will disappear from the public gallery and the owner will receive your reason."
        confirmLabel="Hide showcase"
        busy={busy}
        onConfirm={(reason) => {
          const id = hideTarget._id;
          runShowcaseAction(async () => {
            await hideAdminShowcase(id, reason);
            setHideTarget(null);
          }, "Showcase hidden");
        }}
        onCancel={() => setHideTarget(null)}
      />

      <ReasonDialog
        open={Boolean(deleteTarget)}
        title={`Delete "${deleteTarget?.name || "project"}"?`}
        description="Permanently deletes this project along with its requests, tasks, messages, notifications, and showcase."
        confirmLabel="Delete project"
        confirmMatch={deleteTarget?.name || ""}
        busy={busy}
        onConfirm={(reason) => {
          const id = deleteTarget._id;
          runShowcaseAction(async () => {
            await deleteAdminProject(id, reason);
            setDeleteTarget(null);
          }, "Project deleted");
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

export default AdminContent;
