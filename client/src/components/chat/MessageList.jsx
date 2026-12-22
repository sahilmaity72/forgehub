import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AlertCircle, ArrowDown, Loader2, MessageSquare } from "lucide-react";
import MessageBubble from "./MessageBubble";

function getDayKey(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "unknown";
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function formatDayLabel(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestKey = `${yest.getFullYear()}-${yest.getMonth()}-${yest.getDate()}`;
  const key = getDayKey(iso);
  if (key === todayKey) return "Today";
  if (key === yestKey) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

function MessageList({
  messages,
  currentUserId,
  loading,
  loadingOlder,
  hasMore,
  error,
  onLoadOlder,
  onRetryMessage,
  onRetryLoad,
}) {
  const containerRef = useRef(null);
  const nearBottomRef = useRef(true);
  const pendingScrollRestoreRef = useRef(null);
  const prevCountRef = useRef(0);
  const [hasNewBelow, setHasNewBelow] = useState(false);

  const scrollToBottom = () => {
    const el = containerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
    nearBottomRef.current = true;
    setHasNewBelow(false);
  };

  // Preserve scroll offset when older messages are prepended above the viewport.
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    if (pendingScrollRestoreRef.current !== null) {
      el.scrollTop = el.scrollHeight - pendingScrollRestoreRef.current;
      pendingScrollRestoreRef.current = null;
      prevCountRef.current = messages.length;
      return;
    }

    const prevCount = prevCountRef.current;
    prevCountRef.current = messages.length;
    if (messages.length <= prevCount) return;

    if (prevCount === 0 || nearBottomRef.current) {
      el.scrollTop = el.scrollHeight;
    } else {
      queueMicrotask(() => setHasNewBelow(true));
    }
  }, [messages.length]);

  useEffect(() => {
    if (!loading && messages.length > 0 && prevCountRef.current === messages.length) {
      const el = containerRef.current;
      if (el && nearBottomRef.current) el.scrollTop = el.scrollHeight;
    }
  }, [loading, messages.length]);

  async function triggerLoadOlder() {
    const el = containerRef.current;
    if (!el || loadingOlder || !hasMore) return;
    pendingScrollRestoreRef.current = el.scrollHeight - el.scrollTop;
    const count = await onLoadOlder();
    if (!count) pendingScrollRestoreRef.current = null;
  }

  function handleScroll() {
    const el = containerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    nearBottomRef.current = distFromBottom < 80;
    if (nearBottomRef.current && hasNewBelow) setHasNewBelow(false);

    if (el.scrollTop < 48 && hasMore && !loadingOlder) {
      triggerLoadOlder();
    }
  }

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 text-velvet-muted p-8">
        <Loader2 className="w-5 h-5 animate-spin text-velvet-lavender" aria-hidden="true" />
        <p className="text-xs">Loading conversation...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="flex-1 flex flex-col items-center justify-center gap-3 p-8 text-center">
        <AlertCircle className="w-6 h-6 text-velvet-rose" aria-hidden="true" />
        <p className="text-sm text-velvet-rose">{error}</p>
        <button
          type="button"
          onClick={onRetryLoad}
          className="rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-5 py-2 text-xs font-semibold text-velvet-lavender-ink"
        >
          Try again
        </button>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2 p-8 text-center">
        <span className="w-11 h-11 rounded-2xl border border-velvet-line/16 bg-velvet-elevated flex items-center justify-center">
          <MessageSquare className="w-5 h-5 text-velvet-lavender" aria-hidden="true" />
        </span>
        <p className="text-sm font-medium text-velvet-ink">Say hello to your team</p>
        <p className="text-xs text-velvet-muted">
          Messages sent here appear live for everyone on this project.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        aria-label="Team chat messages"
        className="h-full overflow-y-auto px-4 py-4 space-y-2.5"
      >
        {loadingOlder && (
          <div className="py-2 flex items-center justify-center gap-2 text-xs text-velvet-subtle">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-velvet-lavender" aria-hidden="true" />
            <span>Loading earlier messages...</span>
          </div>
        )}

        {messages.map((msg, idx) => {
          const prev = messages[idx - 1];
          const dayKey = getDayKey(msg.createdAt);
          const showDay = !prev || getDayKey(prev.createdAt) !== dayKey;
          const isMine = String(msg.sender?._id) === String(currentUserId);
          const sameSender =
            prev &&
            !showDay &&
            String(prev.sender?._id) === String(msg.sender?._id);

          return (
            <div key={msg._id || msg.clientId} className={sameSender ? "mt-1" : "mt-3"}>
              {showDay && (
                <div className="my-3 flex items-center gap-3">
                  <span className="h-px flex-1 bg-velvet-line/12" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-velvet-subtle">
                    {formatDayLabel(msg.createdAt)}
                  </span>
                  <span className="h-px flex-1 bg-velvet-line/12" />
                </div>
              )}
              <MessageBubble
                message={msg}
                isMine={isMine}
                showHeader={!sameSender}
                onRetry={onRetryMessage}
              />
            </div>
          );
        })}
      </div>

      {hasNewBelow && (
        <button
          type="button"
          onClick={scrollToBottom}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover px-3.5 py-1.5 text-xs font-semibold text-velvet-lavender-ink shadow-lg shadow-black/40"
        >
          <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
          <span>New messages</span>
        </button>
      )}
    </div>
  );
}

export default MessageList;
