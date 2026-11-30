import { useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import type { PlayerProgress } from '../../../shared/collab';
import { IconCheck, IconSpinner, cx } from '../components/ui';
import { hostNow, peerNameOf, useCollab } from './store';

/** The host clock, updated a few times per second while `enabled`. */
export function useHostClock(enabled = true): number {
  const [now, setNow] = useState(hostNow);
  useEffect(() => {
    if (!enabled) return;
    const t = setInterval(() => setNow(hostNow()), 250);
    return () => clearInterval(t);
  }, [enabled]);
  return now;
}

/** The local clock, updated a few times per second while `enabled`. */
export function useNow(enabled = true): number {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!enabled) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [enabled]);
  return now;
}

export function formatClock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export function ProgressSummary({ p, testId, typing }: { p: PlayerProgress; testId?: string; typing?: boolean }) {
  if (p.solvedAtMs !== undefined) {
    return (
      <span className="inline-flex items-center gap-1 text-ok" data-testid={testId}>
        <IconCheck className="h-3.5 w-3.5" /> Solved in {formatClock(p.solvedAtMs)}
        {p.wrong > 0 && <span className="text-faint">· {p.wrong} wrong</span>}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-muted" data-testid={testId}>
      {p.pendingAtMs !== undefined && <IconSpinner className="h-3.5 w-3.5" />}
      {p.total > 0 ? `${p.bestPassed}/${p.total} tests` : 'no submission yet'}
      {p.wrong > 0 && <span className="text-faint">· {p.wrong} wrong</span>}
      {typing && <span className="text-faint italic">· typing…</span>}
    </span>
  );
}

function ProgressBar({ p }: { p: PlayerProgress }) {
  const ratio = p.solvedAtMs !== undefined ? 1 : p.total > 0 ? p.bestPassed / p.total : 0;
  return (
    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-panel-3">
      <div className={cx('h-full rounded-full transition-all', p.solvedAtMs !== undefined ? 'bg-ok' : 'bg-accent')} style={{ width: `${ratio * 100}%` }} />
    </div>
  );
}

/** Round, time left and both players' progress, above the editor during a battle. */
export function BattleBar() {
  const battle = useCollab((s) => s.battle);
  const peerName = useCollab((s) => peerNameOf(s.session));
  const now = useHostClock();
  if (!battle) return null;
  const remaining = battle.startsAt + battle.durationMs - now;
  return (
    <div className="flex items-center gap-5 px-2 text-sm" data-testid="battle-bar">
      <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
        Battle · Round {battle.round}/{battle.config.rounds}
      </span>
      <span className={cx('font-mono text-lg tabular-nums', remaining < 60_000 ? 'text-bad' : 'text-fg')} data-testid="battle-timer">
        {remaining > 0 ? formatClock(remaining) : "Time's up"}
      </span>
      <span className="flex items-center gap-2">
        <span className="font-medium">You</span>
        <ProgressBar p={battle.me} />
        <ProgressSummary p={battle.me} testId="battle-me" />
      </span>
      <span className="flex items-center gap-2">
        <span className="font-medium">{peerName}</span>
        <ProgressBar p={battle.peer} />
        <ProgressSummary p={battle.peer} testId="battle-peer" typing={battle.peerTypingAt !== undefined && Date.now() - battle.peerTypingAt < 3_000} />
        {battle.peer.lang && <span className="text-xs text-faint">{LANG_LABEL[battle.peer.lang]}</span>}
      </span>
    </div>
  );
}
