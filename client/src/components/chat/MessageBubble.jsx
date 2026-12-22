import { RotateCcw } from "lucide-react";
import { getInitials } from "../../utils/profileUtils";

function formatRelativeTime(iso) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

function MessageBubble({ message, isMine, showHeader, onRetry }) {
  const fullTime = message.createdAt
    ? new Date(message.createdAt).toLocaleString()
    : "";
  const senderName = message.sender?.name || "Member";

  return (
    <div className={`flex gap-2.5 ${isMine ? "justify-end" : "justify-start"}`}>
      {!isMine && (
        <div className="w-8 shrink-0">
          {showHeader && (
            <span className="w-8 h-8 rounded-full overflow-hidden border border-velvet-line/25 bg-velvet-lavender/15 flex items-center justify-center">
              {message.sender?.avatar ? (
                <img src={message.sender.avatar} alt="" className="w-full h-full object-cover" />
              ) : (
                <span className="font-mono text-[10px] font-semibold text-velvet-lavender">
                  {getInitials(senderName)}
                </span>
              )}
            </span>
          )}
        </div>
      )}

      <div className={`max-w-[82%] sm:max-w-[70%] space-y-1 ${isMine ? "items-end flex flex-col" : ""}`}>
        {showHeader && (
          <div className={`flex items-baseline gap-2 px-1 ${isMine ? "flex-row-reverse" : ""}`}>
            <span className="text-xs font-medium text-velvet-body">
              {isMine ? "You" : senderName}
            </span>
            <time
              dateTime={message.createdAt}
              title={fullTime}
              className="font-mono text-[10px] text-velvet-faint"
            >
              {formatRelativeTime(message.createdAt)}
            </time>
          </div>
        )}

        {/* Always render text as plain text with whitespace-pre-wrap (never dangerouslySetInnerHTML). */}
        <p
          title={fullTime}
          className={`rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap wrap-break-word ${
            isMine
              ? "bg-velvet-lavender text-velvet-lavender-ink rounded-tr-md"
              : "border border-velvet-line/16 bg-velvet-elevated text-velvet-ink rounded-tl-md"
          } ${message.status === "sending" ? "opacity-75" : ""} ${
            message.status === "failed" ? "border border-velvet-rose/50 bg-velvet-rose/12 text-velvet-rose" : ""
          }`}
        >
          {message.text}
        </p>

        {isMine && message.status === "sending" && (
          <span className="px-1 font-mono text-[10px] text-velvet-subtle">
            Sending...
          </span>
        )}

        {isMine && message.status === "failed" && (
          <div className="px-1 flex items-center gap-2 text-[11px] text-velvet-rose">
            <span>{message.error || "Failed to send"}</span>
            <button
              type="button"
              onClick={() => onRetry?.(message.clientId)}
              className="inline-flex items-center gap-1 font-medium underline underline-offset-2 hover:text-velvet-ink"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Retry
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
