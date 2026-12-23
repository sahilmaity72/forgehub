import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, ArrowLeft, Loader2 } from "lucide-react";
import { getPreferences } from "../services/notificationService";
import PreferenceToggles from "../components/notifications/PreferenceToggles";

function NotificationSettings() {
  const [prefs, setPrefs] = useState(null);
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

    getPreferences({ signal: controller.signal })
      .then((data) => setPrefs(data))
      .catch((err) => {
        if (err.name === "CanceledError" || err.code === "ERR_CANCELED") return;
        setError(
          err.normalized?.message ||
            err.response?.data?.message ||
            "Could not load preferences."
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [reloadKey]);

  return (
    <main className="max-w-2xl mx-auto px-5 py-12 space-y-6">
      <Link
        to="/notifications"
        className="inline-flex items-center gap-1.5 text-xs text-velvet-muted hover:text-velvet-ink transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to notifications</span>
      </Link>

      <header className="space-y-1.5">
        <p className="font-mono text-xs uppercase tracking-widest text-velvet-subtle">
          Settings
        </p>
        <h1 className="text-3xl font-medium tracking-tight text-velvet-ink">
          Notification{" "}
          <span className="font-serif italic font-normal text-velvet-lavender">
            preferences
          </span>
        </h1>
        <p className="text-sm text-velvet-muted">
          Muting a category stops new notifications from being created. Existing notifications are not deleted.
        </p>
      </header>

      {loading ? (
        <div className="rounded-3xl border border-velvet-line/14 bg-velvet-card/65 p-10 flex items-center justify-center gap-2 text-xs text-velvet-muted">
          <Loader2 className="w-4 h-4 animate-spin text-velvet-lavender" aria-hidden="true" />
          <span>Loading preferences...</span>
        </div>
      ) : error || !prefs ? (
        <div
          role="alert"
          className="rounded-3xl border border-velvet-rose/35 bg-velvet-rose/10 p-8 text-center space-y-3"
        >
          <AlertCircle className="w-6 h-6 text-velvet-rose mx-auto" aria-hidden="true" />
          <p className="text-sm text-velvet-rose">{error}</p>
          <button
            type="button"
            onClick={() => setReloadKey((k) => k + 1)}
            className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
          >
            Try again
          </button>
        </div>
      ) : (
        <section className="rounded-3xl border border-velvet-line/16 bg-velvet-card/70 px-6 py-2">
          <PreferenceToggles initialPrefs={prefs} onChange={setPrefs} />
          <p className="py-4 border-t border-velvet-line/10 text-xs text-velvet-muted">
            Important account and moderation notices cannot be turned off.
          </p>
        </section>
      )}
    </main>
  );
}

export default NotificationSettings;
