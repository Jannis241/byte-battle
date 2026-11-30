import { useEffect, useRef, useState } from 'react';
import { api, errorMessage } from '../../api';
import { cx } from '../../components/ui';
import { useApp } from '../../store';

export function IconStar({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={cx('h-4 w-4', className)} fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.4}>
      <path d="m8 1.8 1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.6l-3.8 2 .7-4.3-3.1-3 4.3-.6z" strokeLinejoin="round" />
    </svg>
  );
}

/** Star (favorites) and a menu to put the problem on the person's own lists. */
export function ListMenu({ slug }: { slug: string }) {
  const lists = useApp((s) => s.lists);
  const setInList = useApp((s) => s.setInList);
  const refreshLists = useApp((s) => s.refreshLists);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const favorites = lists.find((l) => l.kind === 'favorites');
  const isFavorite = !!favorites?.slugs.includes(slug);
  const custom = lists.filter((l) => l.kind === 'custom');

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, [open]);

  const create = async () => {
    setError(null);
    try {
      const l = await api.createList(name);
      await api.setInList(l.id, slug, true);
      await refreshLists();
      setName('');
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  return (
    <div className="relative flex items-center" ref={box}>
      <button
        type="button"
        onClick={() => favorites && void setInList(favorites.id, slug, !isFavorite)}
        className={cx('rounded-md p-1.5 hover:bg-panel-3', isFavorite ? 'text-warn' : 'text-muted hover:text-fg')}
        title={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
        data-testid="favorite-toggle"
        aria-pressed={isFavorite}
      >
        <IconStar filled={isFavorite} />
      </button>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-md px-2 py-1 text-xs text-muted hover:bg-panel-3 hover:text-fg"
        data-testid="list-menu-button"
      >
        Lists ▾
      </button>
      {open && (
        <div className="absolute top-full left-0 z-50 mt-1 w-64 rounded-lg border border-line bg-panel p-2 shadow-xl" data-testid="list-menu">
          {custom.length === 0 && <div className="px-2 py-1 text-xs text-faint">No lists yet.</div>}
          {custom.map((l) => (
            <label key={l.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-panel-3">
              <input
                type="checkbox"
                checked={l.slugs.includes(slug)}
                onChange={(e) => void setInList(l.id, slug, e.target.checked)}
                className="accent-[var(--accent)]"
                data-testid={`list-check-${l.name}`}
              />
              <span className="truncate">{l.name}</span>
              <span className="ml-auto text-xs text-faint">{l.slugs.length}</span>
            </label>
          ))}
          <form
            className="mt-2 flex gap-1 border-t border-line pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (name.trim()) void create();
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              placeholder="New list"
              className="min-w-0 flex-1 rounded border border-line bg-panel-2 px-2 py-1 text-sm outline-none focus:border-accent"
              data-testid="new-list-name"
            />
            <button type="submit" className="rounded bg-accent px-2 text-xs font-medium text-white" data-testid="new-list-create">
              Add
            </button>
          </form>
          {error && <div className="mt-1 px-1 text-xs text-bad">{error}</div>}
        </div>
      )}
    </div>
  );
}
