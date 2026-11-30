import { useEffect, useRef, useState } from 'react';
import { useRoute } from '../router';
import { cx } from '../components/ui';
import { peerNameOf, roleOf, useCollab } from './store';

export function ChatPanel({ className }: { className?: string }) {
  const chat = useCollab((s) => s.chat);
  const peerName = useCollab((s) => peerNameOf(s.session));
  const connected = useCollab((s) => roleOf(s.session) !== null);
  const sendChat = useCollab((s) => s.sendChat);
  const [text, setText] = useState('');
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [chat.length]);

  const submit = () => {
    sendChat(text);
    setText('');
  };

  return (
    <div className={cx('flex min-h-0 flex-col', className)} data-testid="chat">
      <div ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3 text-sm" data-testid="chat-messages">
        {chat.length === 0 && <div className="text-faint">No messages yet.</div>}
        {chat.map((m) =>
          m.from === 'system' ? (
            <div key={m.id} className="text-center text-xs text-faint" data-testid="chat-system">
              {m.text}
            </div>
          ) : (
            <div key={m.id} className={cx('flex flex-col', m.from === 'me' ? 'items-end' : 'items-start')}>
              <span className="mb-0.5 text-[11px] text-faint">{m.from === 'me' ? 'You' : peerName}</span>
              <span
                className={cx(
                  'max-w-[85%] rounded-lg px-2.5 py-1.5 break-words whitespace-pre-wrap',
                  m.from === 'me' ? 'bg-accent text-white' : 'bg-panel-3 text-fg',
                )}
                data-testid={m.from === 'me' ? 'chat-mine' : 'chat-theirs'}
              >
                {m.text}
              </span>
            </div>
          ),
        )}
      </div>
      <form
        className="flex gap-2 border-t border-line p-2"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          disabled={!connected}
          placeholder={connected ? `Message ${peerName}` : 'Not connected'}
          maxLength={2000}
          className="min-w-0 flex-1 rounded-md border border-line bg-panel-2 px-2.5 py-1.5 text-sm outline-none focus:border-accent"
          data-testid="chat-input"
        />
        <button
          type="submit"
          disabled={!connected || !text.trim()}
          className="rounded-md bg-accent px-3 text-sm font-medium text-white disabled:opacity-40"
          data-testid="chat-send"
        >
          Send
        </button>
      </form>
    </div>
  );
}

/** A chat button in the corner of every page except the session page. */
export function ChatDock() {
  const route = useRoute();
  const connected = useCollab((s) => roleOf(s.session) !== null);
  const open = useCollab((s) => s.chatOpen);
  const unread = useCollab((s) => s.unread);
  const setOpen = useCollab((s) => s.setChatOpen);
  if (!connected || route.name === 'session') return null;
  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="flex h-96 w-80 flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-2xl">
          <div className="flex items-center justify-between border-b border-line px-3 py-2 text-sm font-medium">
            Chat
            <button type="button" onClick={() => setOpen(false)} className="text-muted hover:text-fg" data-testid="chat-close">
              ×
            </button>
          </div>
          <ChatPanel className="flex-1" />
        </div>
      )}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="relative rounded-full bg-accent px-4 py-2 text-sm font-medium text-white shadow-lg hover:brightness-110"
          data-testid="chat-open"
        >
          Chat
          {unread > 0 && (
            <span className="absolute -top-1.5 -right-1.5 rounded-full bg-bad px-1.5 text-[11px] leading-5" data-testid="chat-unread">
              {unread}
            </span>
          )}
        </button>
      )}
    </div>
  );
}

/** Short notices (partner's results, messages) and session errors. */
export function Toaster() {
  const toast = useCollab((s) => s.toast);
  const error = useCollab((s) => s.error);
  const dismiss = useCollab((s) => s.dismissError);
  const [visible, setVisible] = useState<typeof toast>(null);

  useEffect(() => {
    if (!toast) return;
    setVisible(toast);
    const t = setTimeout(() => setVisible((v) => (v?.id === toast.id ? null : v)), 4500);
    return () => clearTimeout(t);
  }, [toast]);

  return (
    <div className="pointer-events-none fixed top-14 right-4 z-50 flex w-96 flex-col items-end gap-2">
      {error && (
        <div className="pointer-events-auto flex w-full items-start gap-3 rounded-lg border border-bad/40 bg-panel px-3 py-2 text-sm text-bad shadow-xl" data-testid="session-error">
          <span className="flex-1">{error}</span>
          <button type="button" onClick={dismiss} className="text-muted hover:text-fg">
            ×
          </button>
        </div>
      )}
      {visible && (
        <div className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm shadow-xl" data-testid="toast">
          {visible.text}
        </div>
      )}
    </div>
  );
}
