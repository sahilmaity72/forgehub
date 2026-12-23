import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Loader2, LogOut, ShieldAlert, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { resendVerification } from "../services/authService";
import {
  changePassword,
  deleteMyAccount,
  logoutAllSessions,
  updateEmail,
  updateUsername,
} from "../services/userService";

const inputClass =
  "w-full rounded-xl bg-velvet-bg/80 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender";

function AccountSettings() {
  const { user, updateUser, updateToken, logout } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState(user?.username || "");
  const [prevUserUsername, setPrevUserUsername] = useState(user?.username || "");
  const [newEmail, setNewEmail] = useState(user?.email || "");
  const [prevUserEmail, setPrevUserEmail] = useState(user?.email || "");

  // Adjust inputs during render if auth profile hydrates after initial mount.
  if ((user?.username || "") !== prevUserUsername) {
    setPrevUserUsername(user?.username || "");
    setUsername(user?.username || "");
  }
  if ((user?.email || "") !== prevUserEmail) {
    setPrevUserEmail(user?.email || "");
    setNewEmail(user?.email || "");
  }
  const [emailPw, setEmailPw] = useState("");
  const [currPw, setCurrPw] = useState("");
  const [nextPw, setNextPw] = useState("");
  const [delPw, setDelPw] = useState("");
  const [delConfirm, setDelConfirm] = useState("");
  const [busy, setBusy] = useState("");

  async function run(name, fn) {
    setBusy(name);
    try { await fn(); }
    catch (err) { toast.error(err.normalized?.message || "Action failed."); }
    finally { setBusy(""); }
  }

  return (
    <main className="max-w-3xl mx-auto px-5 py-12 space-y-8">
      <header className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Settings</p>
        <h1 className="text-3xl sm:text-4xl font-medium text-velvet-ink">
          Account{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">security</span>
        </h1>
      </header>

      <section className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-medium text-velvet-ink">Email verification</p>
          <p className="text-xs text-velvet-muted">
            {user?.emailVerified ? (
              <span className="inline-flex items-center gap-1.5 text-velvet-lavender">
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                Verified ({user.email})
              </span>
            ) : (
              `Not verified yet (${user?.email || ""}).`
            )}
          </p>
        </div>
        {!user?.emailVerified && (
          <button
            type="button"
            disabled={busy === "verify"}
            onClick={() => run("verify", async () => {
              const res = await resendVerification();
              toast.success(res.message || "Verification email sent");
            })}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-4 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50"
          >
            {busy === "verify" ? "Sending..." : "Resend link"}
          </button>
        )}
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("username", async () => {
            const updated = await updateUsername(username.trim());
            updateUser(updated);
            toast.success("Username updated");
          });
        }}
        className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 space-y-4"
      >
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Username</h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. asha_dev" aria-label="Username" className={inputClass} />
          <button type="submit" disabled={busy === "username"} className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink shrink-0 disabled:opacity-50">
            Save
          </button>
        </div>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("email", async () => {
            const updated = await updateEmail(newEmail.trim(), emailPw);
            updateUser(updated);
            setEmailPw("");
            toast.success("Email updated — check console/inbox to verify.");
          });
        }}
        className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 space-y-4"
      >
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Update email</h2>
        <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} aria-label="New email address" className={inputClass} />
        <input type="password" value={emailPw} onChange={(e) => setEmailPw(e.target.value)} placeholder="Current password to confirm" aria-label="Current password for email update" className={inputClass} />
        <button type="submit" disabled={busy === "email"} className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50">
          Update email
        </button>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("password", async () => {
            const res = await changePassword(currPw, nextPw);
            if (res.token) updateToken(res.token);
            setCurrPw("");
            setNextPw("");
            toast.success(res.message || "Password updated");
          });
        }}
        className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 space-y-4"
      >
        <h2 className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">Change password</h2>
        <input type="password" value={currPw} onChange={(e) => setCurrPw(e.target.value)} placeholder="Current password" aria-label="Current password" className={inputClass} />
        <input type="password" value={nextPw} onChange={(e) => setNextPw(e.target.value)} placeholder="New password (min 8 characters)" aria-label="New password" className={inputClass} />
        <button type="submit" disabled={busy === "password"} className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink disabled:opacity-50">
          Update password
        </button>
      </form>

      <section className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-sm font-medium text-velvet-ink">Active sessions</h2>
          <p className="text-xs text-velvet-muted">Revoke every JWT issued to your account across all devices.</p>
        </div>
        <button
          type="button"
          disabled={busy === "logoutAll"}
          onClick={() => run("logoutAll", async () => {
            await logoutAllSessions();
            toast.success("Signed out of all sessions");
            logout();
            navigate("/login", { replace: true });
          })}
          className="inline-flex items-center gap-1.5 rounded-full border border-velvet-line/25 bg-velvet-elevated hover:bg-velvet-bg px-4 py-2 text-xs font-medium text-velvet-ink disabled:opacity-50"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Log out all sessions</span>
        </button>
      </section>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("delete", async () => {
            await deleteMyAccount(delPw, delConfirm.trim());
            toast.success("Your account has been deleted");
            logout();
            navigate("/", { replace: true });
          });
        }}
        className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/8 p-6 space-y-4"
      >
        <div className="flex items-center gap-2 text-velvet-rose">
          <ShieldAlert className="w-4 h-4" aria-hidden="true" />
          <h2 className="font-mono text-xs uppercase tracking-widest">Danger zone · Delete account</h2>
        </div>
        <p className="text-xs text-velvet-body">
          Permanently deletes your account and projects you own. Teammates&apos; projects are not deleted.
        </p>
        <input type="password" value={delPw} onChange={(e) => setDelPw(e.target.value)} placeholder="Current password" aria-label="Password to delete account" className={inputClass} />
        <input type="text" value={delConfirm} onChange={(e) => setDelConfirm(e.target.value)} placeholder='Type DELETE to confirm' aria-label="Type DELETE to confirm" className={inputClass} />
        <button type="submit" disabled={busy === "delete" || delConfirm.trim() !== "DELETE"} className="inline-flex items-center gap-1.5 rounded-full border border-velvet-rose/45 bg-velvet-rose/18 hover:bg-velvet-rose/28 px-5 py-2 text-xs font-semibold text-velvet-rose disabled:opacity-45">
          {busy === "delete" ? <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" /> : <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />}
          <span>Delete account permanently</span>
        </button>
      </form>
    </main>
  );
}

export default AccountSettings;
