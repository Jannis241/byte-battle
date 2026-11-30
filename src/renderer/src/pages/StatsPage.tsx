/** Statistics: solved problems, acceptance, streak, activity heatmap, topics, languages. */

import { useEffect, useState } from 'react';
import { LANG_LABEL } from '../../../core/lang';
import type { Badge, DailyInfo, Difficulty, Stats } from '../../../shared/api';
import { api, errorMessage } from '../api';
import { ActivityHeatmap, LANG_COLOR } from '../components/charts';
import { DifficultyText, IconSpinner, cx, timeAgo } from '../components/ui';
import { href } from '../router';
import { useApp } from '../store';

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

function Badges({ badges }: { badges: Badge[] }) {
  const earned = badges.filter((b) => b.earned).length;
  return (
    <div className={cx(card, 'mt-4')} data-testid="badges">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">Badges</h2>
        <span className="text-xs text-faint">
          {earned} of {badges.length} earned
        </span>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {badges.map((b) => (
          <div
            key={b.id}
            className={cx('rounded-lg border px-3 py-2.5', b.earned ? 'border-accent/50 bg-accent-soft' : 'border-line bg-panel-2 opacity-70')}
            title={b.earnedAt ? `Earned ${new Date(b.earnedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}` : undefined}
            data-testid={`badge-${b.id}`}
            data-earned={b.earned}
          >
            <div className={cx('text-sm font-semibold', b.earned ? 'text-fg' : 'text-muted')}>
              {b.earned ? '✓ ' : ''}
              {b.title}
            </div>
            <div className="mt-0.5 text-xs text-muted">{b.description}</div>
            {!b.earned && b.progress && (
              <div className="mt-2 flex items-center gap-2">
                <Bar ratio={b.progress.current / b.progress.target} className="bg-accent" />
                <span className="text-[10px] text-faint tabular-nums">
                  {b.progress.current}/{b.progress.target}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

/** The daily challenges of the last weeks as a calendar (Monday first). */
function DailyCalendar({ daily }: { daily: DailyInfo }) {
  const problems = useApp((s) => s.problems);
  const byDate = new Map(daily.days.map((d) => [d.date, d]));
  const today = new Date(`${daily.today.date}T12:00:00`);
  const start = new Date(today);
  start.setDate(start.getDate() - ((today.getDay() + 6) % 7) - 7 * 5);
  const cells: Date[] = [];
  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) cells.push(new Date(d));
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return (
    <div className={card} data-testid="daily-calendar">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold">Daily challenges</h2>
        <span className="text-xs text-faint">
          {daily.streak.current}-day streak · longest {daily.streak.longest} · {daily.completed} done
        </span>
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] text-faint">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
          <div key={d}>{d}</div>
        ))}
        {cells.map((d) => {
          const k = key(d);
          const entry = byDate.get(k);
          const title = entry ? `${problems.find((p) => p.slug === entry.slug)?.title ?? entry.slug} – ${entry.done ? 'done' : 'not solved'}` : 'no challenge';
          return (
            <div
              key={k}
              title={`${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: ${title}`}
              className={cx(
                'flex h-7 items-center justify-center rounded-md text-[11px]',
                entry?.done ? 'bg-ok/20 font-semibold text-ok' : entry ? 'bg-panel-3 text-muted' : 'text-faint',
                k === daily.today.date && 'ring-1 ring-accent',
              )}
            >
              {d.getDate()}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function StatsPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api
      .stats()
      .then(setStats)
      .catch((e: unknown) => setError(errorMessage(e)));
    void api.badges().then(setBadges);
    void api.daily().then(setDaily);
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
            {daily && <DailyCalendar daily={daily} />}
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
        {badges.length > 0 && <Badges badges={badges} />}
      </div>
    </div>
  );
}
