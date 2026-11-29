import type { Lang } from '../../../../shared/api';
import { cx } from '../../components/ui';
import { restartLanguageServers } from '../../lsp';
import { useApp } from '../../store';

/** Small status of the language server next to the language picker. */
export function LanguageServerBadge({ lang }: { lang: Lang }) {
  const status = useApp((s) => s.lsp[lang]);
  const state = status?.state ?? 'starting';
  const warning = state === 'ready' && status?.detail;
  const label = {
    off: 'IntelliSense off',
    starting: 'IntelliSense starting…',
    ready: 'IntelliSense',
    unavailable: 'IntelliSense unavailable',
    crashed: 'IntelliSense stopped',
  }[state];
  const dot = state === 'ready' ? (warning ? 'bg-warn' : 'bg-ok') : state === 'starting' ? 'bg-warn animate-pulse' : 'bg-bad';
  const title = [status?.server, status?.detail].filter(Boolean).join('\n') || label;
  const clickable = state === 'crashed';
  return (
    <button
      type="button"
      title={clickable ? `${title}\n\nClick to restart.` : title}
      onClick={clickable ? restartLanguageServers : undefined}
      className={cx('inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-muted', clickable ? 'hover:bg-panel-3' : 'cursor-default')}
      data-testid="lsp-status"
      data-state={state}
    >
      <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />
      {label}
    </button>
  );
}
