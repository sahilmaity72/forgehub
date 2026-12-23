import { useEffect, useState } from "react";
import { ServerOff, WifiOff } from "lucide-react";

// Displays a slim, non-blocking strip when offline or when the API server is unreachable.
// Clears automatically on the next successful API response.
function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );
  const [serverUnreachable, setServerUnreachable] = useState(false);

  useEffect(() => {
    function handleOffline() {
      setIsOffline(true);
    }
    function handleOnline() {
      setIsOffline(false);
    }
    function handleServerStatus(event) {
      setServerUnreachable(!event.detail?.reachable);
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("forgehub:server-status", handleServerStatus);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("forgehub:server-status", handleServerStatus);
    };
  }, []);

  if (!isOffline && !serverUnreachable) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full border-b border-velvet-rose/35 bg-velvet-rose/14 px-4 py-2 text-center text-xs text-velvet-rose flex items-center justify-center gap-2"
    >
      {isOffline ? (
        <>
          <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>You appear to be offline. Changes won&apos;t save until your connection returns.</span>
        </>
      ) : (
        <>
          <ServerOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Can&apos;t reach the server right now. Check your connection and try again.</span>
        </>
      )}
    </div>
  );
}

export default OfflineBanner;
