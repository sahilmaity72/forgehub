import { Loader2, WifiOff } from "lucide-react";

function ConnectionBanner({ status }) {
  if (status === "connected") return null;

  const isReconnecting = status === "reconnecting" || status === "connecting";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`px-4 py-2 text-xs flex items-center justify-center gap-2 border-b ${
        isReconnecting
          ? "border-velvet-lavender/20 bg-velvet-lavender/10 text-velvet-lavender"
          : "border-velvet-rose/30 bg-velvet-rose/12 text-velvet-rose"
      }`}
    >
      {isReconnecting ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>
        {status === "connecting"
          ? "Connecting to chat..."
          : status === "reconnecting"
          ? "Reconnecting..."
          : "You are offline. Messages cannot be sent."}
      </span>
    </div>
  );
}

export default ConnectionBanner;
