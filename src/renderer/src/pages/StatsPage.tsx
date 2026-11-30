/** Statistics: solved problems, acceptance, streak, activity heatmap, topics, languages. */

import { useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import type { Difficulty, Stats } from '../../../shared/api';
import { api, errorMessage } from '../api';
import { ActivityHeatmap, LANG_COLOR } from '../components/charts';
import { DifficultyText, IconSpinner, cx, timeAgo } from '../components/ui';
import { href } from '../router';

const card = 'rounded-xl border border-line bg-panel p-5';

function Tile({ label, value, sub, testId }: { label: string; value: string; sub?: string; testId?: string }) {
  return (
    <div className={card}>
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 text-3xl font-semibold tracking-tight" data-testid={testId}>
        {value}
      </div>
      {sub && <div className="mt-1 text-xs text-faint">{sub}</div>}
    </div>
  );
}

const DIFF_BAR: Record<Difficulty, string> = { easy: 'bg-easy', medium: 'bg-medium', hard: 'bg-hard' };

function Bar({ ratio, className }: { ratio: number; className: string }) {
  return (
    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-3">
      <div className={cx('h-full rounded-full', className)} style={{ width: `${Math.round(ratio * 100)}%` }} />
    </div>
  );
}

export function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api
      .stats()
      .then(setStats)
      .catch((e: unknown) => setError(errorMessage(e)));
  }, []);

  if (error) return <div className="p-8 text-bad">{error}</div>;
  if (!stats) {
    return (
      <div className="flex h-full items-center justify-center gap-2 text-muted">
        <IconSpinner /> Loading…
      </div>
    );
  }

  const solved = stats.solved.easy.solved + stats.solved.medium.solved + stats.solved.hard.solved;
  const rate = stats.submissions > 0 ? Math.round((stats.accepted / stats.submissions) * 100) : null;
  const topics = [...stats.topics].sort((a, b) => b.total - a.total || a.label.localeCompare(b.label));
  const activeLangs = stats.languages.filter((l) => l.submissions > 0);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-6 py-8" data-testid="stats-page">
        <h1 className="text-2xl font-semibold tracking-tight">Statistics</h1>

        <div className="mt-5 grid grid-cols-4 gap-4">
          <div className={cx(card, 'col-span-2')}>
            <div className="text-xs text-muted">Solved</div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-3xl font-semibold tracking-tight" data-testid="stats-solved">
                {solved}
              </span>
              <span className="text-sm text-muted">of {stats.totalProblems} problems</span>
            </div>
            <div className="mt-3 space-y-2">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                <div key={d} className="flex items-center gap-3 text-sm">
                  <DifficultyText difficulty={d} className="w-16" />
                  <Bar ratio={stats.solved[d].total ? stats.solved[d].solved / stats.solved[d].total : 0} className={DIFF_BAR[d]} />
                  <span className="w-14 text-right text-muted tabular-nums">
                    {stats.solved[d].solved} / {stats.solved[d].total}
                  </span>
                </div>
              ))}
            </div>
          </div>
          <Tile
            label="Acceptance rate"
            value={rate === null ? '–' : `${rate}%`}
            sub={`${stats.accepted} of ${stats.submissions} submissions accepted`}
            testId="stats-rate"
          />
          <Tile
            label="Current streak"
            value={`${stats.streak.current} day${stats.streak.current === 1 ? '' : 's'}`}
            sub={`Longest: ${stats.streak.longest} · ${stats.streak.activeDays} active day${stats.streak.activeDays === 1 ? '' : 's'}`}
            testId="stats-streak"
          />
        </div>

        <div className={cx(card, 'mt-4')}>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-sm font-semibold">Activity</h2>
            <span className="text-xs text-faint">submissions per day, last 12 months</span>
          </div>
          <ActivityHeatmap days={stats.activity} />
        </div>

        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className={cx(card, 'col-span-2')} data-testid="stats-topics">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold">Topics</h2>
              <span className="text-xs text-faint">solved of all problems with the topic</span>
            </div>
            <div className="grid grid-cols-2 gap-x-6 gap-y-2">
              {topics.map((t) => (
                <div key={t.tag} className="flex items-center gap-3 text-sm" title={`${t.attempted} attempted`}>
                  <span className="w-36 truncate text-muted">{t.label}</span>
                  <Bar ratio={t.total ? t.solved / t.total : 0} className="bg-[var(--series-1)]" />
                  <span className="w-10 text-right text-faint tabular-nums">
                    {t.solved}/{t.total}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className={card}>
              <h2 className="mb-3 text-sm font-semibold">Languages</h2>
              {activeLangs.length === 0 ? (
                <div className="text-sm text-faint">No submissions yet.</div>
              ) : (
                <table className="w-full text-sm">
                  <tbody>
                    {activeLangs.map((l) => (
                      <tr key={l.lang}>
                        <td className="py-1">
                          <span className="mr-2 inline-block h-2.5 w-2.5 rounded-full" style={{ background: LANG_COLOR[l.lang] }} />
                          {LANG_LABEL[l.lang]}
                        </td>
                        <td className="text-right text-muted tabular-nums">{l.solved} solved</td>
                        <td className="text-right text-faint tabular-nums">{l.submissions} sub.</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className={card} data-testid="stats-recent">
              <h2 className="mb-3 text-sm font-semibold">Recently solved</h2>
              {stats.recent.length === 0 ? (
                <div className="text-sm text-faint">Nothing solved yet.</div>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {stats.recent.map((r) => (
                    <li key={r.slug} className="flex items-baseline justify-between gap-2">
                      <a href={href({ name: 'problem', slug: r.slug })} className="truncate hover:text-accent">
                        {r.title}
                      </a>
                      <span className="flex-none text-xs text-faint">{timeAgo(r.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
