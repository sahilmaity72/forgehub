import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { AlertCircle, Loader2, Search } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import {
  listAdminUsers,
  suspendAdminUser,
  unsuspendAdminUser,
} from "../../services/adminService";
import { formatRelativeTime } from "../../utils/notificationUtils";
import AdminTable from "../../components/admin/AdminTable";
import AdminStatusPill from "../../components/admin/AdminStatusPill";
import ReasonDialog from "../../components/admin/ReasonDialog";
import ConfirmDialog from "../../components/projects/ConfirmDialog";
import Pagination from "../../components/projects/Pagination";

function AdminUsers() {
  const { user: currentAdmin } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = useMemo(() => {
    const rawPage = Number(searchParams.get("page"));
    return {
      q: searchParams.get("q") || "",
      role: searchParams.get("role") || "",
      status: searchParams.get("status") || "",
      sort: searchParams.get("sort") || "newest",
      page: Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1,
    };
  }, [searchParams]);

  const [searchInput, setSearchInput] = useState(filters.q);
  const [prevQ, setPrevQ] = useState(filters.q);
  if (filters.q !== prevQ) {
    setPrevQ(filters.q);
    setSearchInput(filters.q);
  }

  const [items, setItems] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [suspendTarget, setSuspendTarget] = useState(null);
  const [unsuspendTarget, setUnsuspendTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  function updateParams(patch) {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (!v || (k === "page" && v <= 1) || (k === "sort" && v === "newest")) {
            next.delete(k);
          } else {
            next.set(k, String(v));
          }
        }
        return next;
      },
      { replace: true }
    );
  }

  useEffect(() => {
    if (searchInput === filters.q) return undefined;
    const timer = setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const clean = searchInput.trim();
          if (clean.length >= 2) next.set("q", clean);
          else next.delete("q");
          next.delete("page");
          return next;
        },
        { replace: true }
      );
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, filters.q, setSearchParams]);

  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) {
        setLoading(true);
        setError("");
      }
    });

    const params = { page: filters.page, limit: 20, sort: filters.sort };
    if (filters.q) params.q = filters.q;
    if (filters.role) params.role = filters.role;
    if (filters.status) params.status = filters.status;

    listAdminUsers(params, { signal: controller.signal })
      .then((data) => {
        setItems(data.items || []);
        setTotalPages(data.totalPages || 1);
      })
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(err.normalized?.message || "Could not load users.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [filters, reloadKey]);

  async function handleSuspend(reason) {
    if (!suspendTarget) return;
    setBusy(true);
    try {
      await suspendAdminUser(suspendTarget._id, reason);
      toast.success(`${suspendTarget.name} suspended`);
      setSuspendTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.normalized?.message || "Could not suspend user.");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnsuspend() {
    if (!unsuspendTarget) return;
    setBusy(true);
    try {
      await unsuspendAdminUser(unsuspendTarget._id);
      toast.success(`${unsuspendTarget.name} unsuspended`);
      setUnsuspendTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toast.error(err.normalized?.message || "Could not unsuspend user.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Moderation
        </p>
        <h1 className="text-3xl font-medium text-velvet-ink">
          Manage{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            users
          </span>
        </h1>
      </header>

      <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/65 p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="relative sm:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-velvet-faint" aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email prefix..."
            aria-label="Search users"
            className="w-full rounded-full bg-velvet-bg/80 border border-velvet-line/20 pl-9 pr-3.5 py-2 text-xs text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender"
          />
        </div>
        <select
          value={filters.role}
          onChange={(e) => updateParams({ role: e.target.value, page: 1 })}
          aria-label="Filter by role"
          className="sm:col-span-2 rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink"
        >
          <option value="">All roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <select
          value={filters.status}
          onChange={(e) => updateParams({ status: e.target.value, page: 1 })}
          aria-label="Filter by status"
          className="sm:col-span-2 rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <select
          value={filters.sort}
          onChange={(e) => updateParams({ sort: e.target.value, page: 1 })}
          aria-label="Sort users"
          className="sm:col-span-3 rounded-full bg-velvet-bg/80 border border-velvet-line/20 px-3 py-2 text-xs text-velvet-ink"
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="active">Recently active</option>
        </select>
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
          No users match these filters.
        </p>
      ) : (
        <>
          <AdminTable
            caption="ForgeHub users"
            columns={["Name", "Email", "Role", "Status", "Joined", "Last active", "Actions"]}
          >
            {items.map((u) => {
              const isSelf = String(u._id) === String(currentAdmin?._id);
              const isProtectedAdmin = u.role === "admin";
              const disabledReason = isSelf
                ? "You cannot suspend yourself"
                : isProtectedAdmin
                ? "Admin accounts cannot be suspended"
                : "";
              return (
                <tr key={u._id} className="hover:bg-velvet-elevated/40">
                  <td className="px-4 py-3 font-medium text-velvet-ink whitespace-nowrap">{u.name}</td>
                  <td className="px-4 py-3 font-mono text-velvet-muted whitespace-nowrap">{u.email}</td>
                  <td className="px-4 py-3"><AdminStatusPill value={u.role} /></td>
                  <td className="px-4 py-3"><AdminStatusPill value={u.status} /></td>
                  <td className="px-4 py-3 font-mono text-velvet-faint whitespace-nowrap">
                    {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3 font-mono text-velvet-faint whitespace-nowrap">
                    {u.lastActiveAt ? formatRelativeTime(u.lastActiveAt) : "Never"}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {u.status === "suspended" ? (
                      <button
                        type="button"
                        onClick={() => setUnsuspendTarget(u)}
                        className="rounded-full border border-velvet-lavender/35 bg-velvet-lavender/12 px-3 py-1 text-[11px] font-medium text-velvet-lavender hover:bg-velvet-lavender/20"
                      >
                        Unsuspend
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isSelf || isProtectedAdmin}
                        title={disabledReason || "Suspend user"}
                        onClick={() => setSuspendTarget(u)}
                        className="rounded-full border border-velvet-rose/35 bg-velvet-rose/10 px-3 py-1 text-[11px] font-medium text-velvet-rose hover:bg-velvet-rose/20 disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        Suspend
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
          </AdminTable>

          <Pagination
            page={filters.page}
            totalPages={totalPages}
            onPageChange={(next) => updateParams({ page: next })}
          />
        </>
      )}

      <ReasonDialog
        open={Boolean(suspendTarget)}
        title={`Suspend ${suspendTarget?.name || "user"}?`}
        description="They will be signed out immediately and cannot log in until unsuspended."
        confirmLabel="Suspend user"
        busy={busy}
        onConfirm={handleSuspend}
        onCancel={() => setSuspendTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(unsuspendTarget)}
        title={`Unsuspend ${unsuspendTarget?.name || "user"}?`}
        description="They will immediately regain access to their ForgeHub account."
        confirmLabel={busy ? "Working..." : "Unsuspend"}
        busy={busy}
        onConfirm={handleUnsuspend}
        onCancel={() => setUnsuspendTarget(null)}
      />
    </div>
  );
}

export default AdminUsers;
