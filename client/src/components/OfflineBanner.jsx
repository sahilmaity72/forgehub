import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

// Displays a slim warning strip whenever the browser loses network connectivity.
function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false
  );

  useEffect(() => {
    function handleOffline() {
      setIsOffline(true);
    }
    function handleOnline() {
      setIsOffline(false);
    }

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full border-b border-velvet-rose/35 bg-velvet-rose/14 px-4 py-2 text-center text-xs text-velvet-rose flex items-center justify-center gap-2"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>You appear to be offline. Changes won&apos;t save until your connection returns.</span>
    </div>
  );
}

export default OfflineBanner;
