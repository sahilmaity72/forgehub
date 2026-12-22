import ConnectionBanner from "./ConnectionBanner";
import MessageInput from "./MessageInput";
import MessageList from "./MessageList";
import PresenceDot from "./PresenceDot";
import TypingIndicator from "./TypingIndicator";

function ChatPanel({ chat, currentUserId }) {
  const isOffline = chat.connectionStatus !== "connected";

  return (
    <section
      aria-label="Team chat"
      className="h-[calc(100dvh-16rem)] min-h-96 max-h-[680px] rounded-3xl border border-velvet-line/16 bg-velvet-card/75 backdrop-blur-xl flex flex-col overflow-hidden shadow-2xl shadow-black/40"
    >
      <header className="px-5 py-3.5 border-b border-velvet-line/14 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-velvet-ink">Team chat</h2>
          <p className="font-mono text-[11px] text-velvet-subtle">
            Live room for project members
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-velvet-line/18 bg-velvet-surface px-3 py-1 font-mono text-[11px] text-velvet-body">
          <PresenceDot online={chat.onlineIds.length > 0} className="w-2 h-2 border-0" />
          <span>{chat.onlineIds.length} online</span>
        </span>
      </header>

      <ConnectionBanner status={chat.connectionStatus} />

      <MessageList
        messages={chat.messages}
        currentUserId={currentUserId}
        loading={chat.loading}
        loadingOlder={chat.loadingOlder}
        hasMore={chat.hasMore}
        error={chat.error}
        onLoadOlder={chat.loadOlder}
        onRetryMessage={chat.retryMessage}
        onRetryLoad={chat.reload}
      />

      <TypingIndicator names={chat.typingNames} />

      <MessageInput
        disabled={isOffline}
        onSend={chat.sendMessage}
        onTypingStart={chat.emitTypingStart}
        onTypingStop={chat.emitTypingStop}
      />
    </section>
  );
}

export default ChatPanel;
