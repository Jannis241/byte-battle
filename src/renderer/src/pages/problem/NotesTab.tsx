import { useEffect, useRef, useState } from 'react';
import { api } from '../../api';

/** Private notes per problem, saved while typing. */
export function NotesTab({ slug }: { slug: string }) {
  const [text, setText] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef('');

  useEffect(() => {
    let alive = true;
    setText(null);
    void api.getNote(slug).then((t) => {
      if (!alive) return;
      latest.current = t;
      setText(t);
    });
    return () => {
      alive = false;
      if (timer.current) {
        clearTimeout(timer.current);
        void api.saveNote(slug, latest.current);
      }
    };
  }, [slug]);

  const change = (t: string) => {
    setText(t);
    latest.current = t;
    setSaved(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void api.saveNote(slug, t).then(() => setSaved(true));
    }, 500);
  };

  if (text === null) return null;
  return (
    <div className="flex h-full flex-col px-5 py-4" data-testid="notes">
      <div className="mb-2 flex items-baseline justify-between text-xs text-faint">
        <span>Only you see these notes. Markdown is fine.</span>
        <span data-testid="notes-state">{saved ? 'Saved' : 'Saving…'}</span>
      </div>
      <textarea
        value={text}
        onChange={(e) => change(e.target.value)}
        placeholder="Ideas, pitfalls, the trick you want to remember…"
        className="min-h-60 flex-1 resize-none rounded-lg border border-line bg-panel-2 p-3 font-mono text-[13px] leading-relaxed outline-none focus:border-accent"
        data-testid="notes-input"
      />
    </div>
  );
}
