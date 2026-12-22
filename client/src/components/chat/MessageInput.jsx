import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";

const MAX_LENGTH = 2000;
const SHOW_COUNTER_AT = 1600;
const TYPING_START_THROTTLE_MS = 2000;
const TYPING_STOP_IDLE_MS = 3000;

function MessageInput({ disabled, onSend, onTypingStart, onTypingStop }) {
  const [text, setText] = useState("");
  const lastTypingSentRef = useRef(0);
  const stopTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    };
  }, []);

  function stopTypingNow() {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    lastTypingSentRef.current = 0;
    onTypingStop?.();
  }

  function handleChange(event) {
    const next = event.target.value;
    setText(next);

    if (disabled || !next.trim()) return;

    const now = Date.now();
    if (now - lastTypingSentRef.current >= TYPING_START_THROTTLE_MS) {
      lastTypingSentRef.current = now;
      onTypingStart?.();
    }

    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(() => {
      onTypingStop?.();
      stopTimerRef.current = null;
    }, TYPING_STOP_IDLE_MS);
  }

  function submit() {
    const trimmed = text.trim();
    if (!trimmed || trimmed.length > MAX_LENGTH || disabled) return;
    stopTypingNow();
    onSend(trimmed);
    setText("");
  }

  function handleKeyDown(event) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  const trimmedLength = text.trim().length;
  const tooLong = text.length > MAX_LENGTH;
  const canSend = !disabled && trimmedLength > 0 && !tooLong;

  return (
    <div className="border-t border-velvet-line/14 bg-velvet-surface/80 p-3 space-y-1.5">
      <div className="flex items-end gap-2">
        <label htmlFor="chat-message-input" className="sr-only">
          Message team
        </label>
        <textarea
          id="chat-message-input"
          rows={1}
          value={text}
          disabled={disabled}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={stopTypingNow}
          placeholder={disabled ? "Reconnect to send messages..." : "Message your team..."}
          className="flex-1 min-w-0 max-h-32 resize-none rounded-2xl bg-velvet-bg/90 border border-velvet-line/20 px-3.5 py-2.5 text-sm text-velvet-ink placeholder-velvet-faint focus:outline-none focus:border-velvet-lavender focus:ring-1 focus:ring-velvet-lavender/60 disabled:opacity-50"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!canSend}
          aria-label="Send message"
          className="w-10 h-10 rounded-full bg-velvet-lavender hover:bg-velvet-lavender-hover text-velvet-lavender-ink flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-velvet-lavender"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex items-center justify-between px-1 text-[11px] font-mono text-velvet-faint">
        <span>Enter to send · Shift+Enter for new line</span>
        {text.length >= SHOW_COUNTER_AT && (
          <span className={tooLong ? "text-velvet-rose" : "text-velvet-muted"}>
            {text.length} / {MAX_LENGTH}
          </span>
        )}
      </div>
    </div>
  );
}

export default MessageInput;
