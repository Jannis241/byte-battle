import { useEffect, useMemo, useState } from 'react';
import type { DailyInfo } from '../../../shared/api';
import { api } from '../api';
import { IconStar } from './problem/ListMenu';
import { nextStep } from '../roadmap';
import { TAGS, type TagId } from '../../../core/tags';
import type { Difficulty, ProblemStatus, ProblemSummary } from '../../../shared/api';
import { DifficultyText, IconSearch, IconShuffle, Select, StatusIcon, TagChip, cx } from '../components/ui';
import { href, navigate } from '../router';
import { LANG_LABEL } from '../../../core/lang';
import { useApp } from '../store';

type DifficultyFilter = 'all' | Difficulty;
type StatusFilter = 'all' | ProblemStatus;

function tagName(id: string): string {
  return TAGS[id as TagId] ?? id;
}

const BAR_CLASS: Record<Difficulty, string> = {
  easy: 'bg-easy',
  medium: 'bg-medium',
  hard: 'bg-hard',
};

function Progress({ problems }: { problems: ProblemSummary[] }) {
  const solved = problems.filter((p) => p.status === 'solved').length;
  const per = (d: Difficulty) => {
    const all = problems.filter((p) => p.difficulty === d);
    return {
      solved: all.filter((p) => p.status === 'solved').length,
      total: all.length,
    };
  };
  const share = problems.length ? solved / problems.length : 0;
  return (
    <div className="rounded-xl border border-line bg-panel p-4" data-testid="progress">
      <div className="mb-3 text-xs font-medium tracking-wide text-muted uppercase">Progress</div>
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16 flex-none">
          <svg viewBox="0 0 36 36" className="h-16 w-16 -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--panel-3)" strokeWidth="3" />
            {share > 0 && (
              <circle
                cx="18"
                cy="18"
                r="15.5"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${share * 97.4} 97.4`}
              />
            )}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-base font-semibold tabular-nums">{solved}</span>
            <span className="text-[9px] text-muted">of {problems.length}</span>
          </div>
        </div>
        <div className="flex-1 space-y-1.5">
          {(['easy', 'medium', 'hard'] as const).map((d) => {
            const st = per(d);
            return (
              <div key={d}>
                <div className="flex items-baseline justify-between text-xs">
                  <DifficultyText difficulty={d} />
                  <span className="text-muted tabular-nums">
                    {st.solved}/{st.total}
                  </span>
                </div>
                <div className="mt-0.5 h-1 overflow-hidden rounded-full bg-panel-3">
                  <div
                    className={cx('h-full rounded-full', BAR_CLASS[d])}
                    style={{
                      width: `${st.total ? (st.solved / st.total) * 100 : 0}%`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DailyCard() {
  const problems = useApp((s) => s.problems);
  const [daily, setDaily] = useState<DailyInfo | null>(null);
  useEffect(() => {
    void api.daily().then(setDaily);
  }, [problems]);
  const p = daily && problems.find((x) => x.slug === daily.today.slug);
  if (!daily || !p) return null;
  const date = new Date(`${daily.today.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  return (
    <div className="rounded-xl border border-line bg-panel p-4" data-testid="daily-card">
      <div className="mb-1 flex items-center text-xs font-medium tracking-wide text-muted uppercase">
        Daily challenge
        <span className="ml-auto font-normal normal-case">{date}</span>
      </div>
      <a href={href({ name: 'problem', slug: p.slug })} className="block truncate font-semibold hover:underline" data-testid="daily-title">
        {p.id}. {p.title}
      </a>
      <div className="mt-0.5 mb-3 flex items-center gap-2 text-xs">
        <DifficultyText difficulty={p.difficulty} />
        <span className="text-muted">{daily.streak.current > 0 ? `🔥 ${daily.streak.current}-day streak` : 'Start a streak today'}</span>
      </div>
      {daily.today.done ? (
        <span className="flex items-center justify-center gap-1.5 rounded-md bg-ok/15 px-3 py-1.5 text-sm font-medium text-ok" data-testid="daily-done">
          ✓ Done for today
        </span>
      ) : (
        <a
          href={href({ name: 'problem', slug: p.slug })}
          className="block rounded-md bg-panel-3 px-3 py-1.5 text-center text-sm font-medium hover:brightness-110"
          data-testid="daily-solve"
        >
          Solve
        </a>
      )}
    </div>
  );
}

/** The main way to learn: the next problem on the roadmap. */
function RoadmapCard() {
  const topics = useApp((s) => s.roadmap);
  const problems = useApp((s) => s.problems);
  const next = nextStep(topics, problems);
  if (!next) return null;
  const p = problems.find((x) => x.slug === next.slug);
  if (!p) return null;
  const solved = next.topic.slugs.filter((x) => problems.find((q) => q.slug === x)?.status === 'solved').length;
  return (
    <div className="rounded-xl border border-accent/40 bg-accent-soft p-4" data-testid="roadmap-card">
      <div className="mb-1 flex items-center text-xs font-medium tracking-wide text-accent uppercase">
        Continue learning
        <a href={href({ name: 'roadmap' })} className="ml-auto font-normal normal-case hover:underline">
          Roadmap →
        </a>
      </div>
      <a href={href({ name: 'topic', id: next.topic.id })} className="text-sm text-muted hover:text-fg">
        {next.topic.title} · {solved}/{next.topic.slugs.length}
      </a>
      <div className="mt-1 mb-2 h-1 overflow-hidden rounded-full bg-panel-3">
        <div className="h-full rounded-full bg-accent" style={{ width: `${(solved / next.topic.slugs.length) * 100}%` }} />
      </div>
      <a href={href({ name: 'problem', slug: p.slug })} className="block truncate font-semibold hover:underline">
        {p.id}. {p.title}
      </a>
      <div className="mt-0.5 mb-3 text-xs">
        <DifficultyText difficulty={p.difficulty} />
      </div>
      <a
        href={href({ name: 'problem', slug: p.slug })}
        className="block rounded-md bg-accent px-3 py-1.5 text-center text-sm font-medium text-white hover:brightness-110"
        data-testid="roadmap-continue"
      >
        Continue
      </a>
    </div>
  );
}

function SetupHint() {
  // select the stable array from the store; a selector that builds a new array would re-render forever
  const toolchains = useApp((s) => s.toolchains);
  const missing = toolchains.filter((t) => !t.available).map((t) => LANG_LABEL[t.lang]);
  if (missing.length === 0) return null;
  return (
    <a
      href={href({ name: 'setup' })}
      className="mb-4 flex items-center gap-2 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-sm hover:bg-warn/15"
      data-testid="setup-hint"
    >
      <span className="font-medium text-warn">Not set up yet: {missing.join(', ')}.</span>
      <span className="text-muted">Open the setup to install what is missing →</span>
    </a>
  );
}

export function ProblemList() {
  const problems = useApp((s) => s.problems);
  const lists = useApp((s) => s.lists);
  const [list, setList] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [tag, setTag] = useState<string>('all');

  const allTags = useMemo(() => [...new Set(problems.flatMap((p) => p.tags))].sort((a, b) => tagName(a).localeCompare(tagName(b))), [problems]);

  const favorites = useMemo(() => new Set(lists.find((l) => l.kind === 'favorites')?.slugs ?? []), [lists]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const members = list === 'all' ? null : new Set(lists.find((l) => String(l.id) === list)?.slugs ?? []);
    return problems.filter(
      (p) =>
        (members === null || members.has(p.slug)) &&
        (difficulty === 'all' || p.difficulty === difficulty) &&
        (status === 'all' || p.status === status) &&
        (tag === 'all' || p.tags.includes(tag)) &&
        (q === '' || p.title.toLowerCase().includes(q) || String(p.id) === q || p.tags.some((t) => tagName(t).toLowerCase().includes(q))),
    );
  }, [problems, query, difficulty, status, tag, list, lists]);

  const pickRandom = () => {
    const pool = shown.filter((p) => p.status !== 'solved');
    const from = pool.length ? pool : shown;
    if (from.length)
      navigate({
        name: 'problem',
        slug: from[Math.floor(Math.random() * from.length)]!.slug,
      });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-6 py-8">
        <h1 className="mb-5 text-2xl font-semibold tracking-tight">Problems</h1>
        <SetupHint />
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_272px]">
          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <label className="flex min-w-48 flex-1 items-center gap-2 rounded-md border border-line bg-panel-2 px-2.5 py-1.5 focus-within:border-accent">
                <IconSearch className="text-faint" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by title, number or topic"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-faint"
                  data-testid="search"
                />
              </label>
              <Select<DifficultyFilter>
                value={difficulty}
                onChange={setDifficulty}
                testId="filter-difficulty"
                options={[
                  { value: 'all', label: 'Difficulty' },
                  { value: 'easy', label: 'Easy' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'hard', label: 'Hard' },
                ]}
              />
              <Select<StatusFilter>
                value={status}
                onChange={setStatus}
                testId="filter-status"
                options={[
                  { value: 'all', label: 'Status' },
                  { value: 'todo', label: 'Todo' },
                  { value: 'attempted', label: 'Attempted' },
                  { value: 'solved', label: 'Solved' },
                ]}
              />
              <Select<string>
                value={tag}
                onChange={setTag}
                testId="filter-tag"
                options={[{ value: 'all', label: 'Topics' }, ...allTags.map((t) => ({ value: t, label: tagName(t) }))]}
              />
              <Select<string>
                value={list}
                onChange={setList}
                testId="filter-list"
                options={[
                  { value: 'all', label: 'Lists' },
                  ...lists.map((l) => ({
                    value: String(l.id),
                    label: `${l.kind === 'favorites' ? '★ ' : ''}${l.name} (${l.slugs.length})`,
                  })),
                ]}
              />
              <button
                type="button"
                onClick={pickRandom}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent-soft px-3 py-1.5 text-sm font-medium text-accent hover:brightness-110"
                data-testid="pick-random"
              >
                <IconShuffle />
                Pick one
              </button>
            </div>

            <div className="overflow-hidden rounded-xl border border-line bg-panel">
              <table className="w-full text-sm" data-testid="problem-table">
                <thead>
                  <tr className="border-b border-line text-left text-xs text-muted">
                    <th className="w-12 px-4 py-2.5 font-medium">Status</th>
                    <th className="px-2 py-2.5 font-medium">Title</th>
                    <th className="w-28 px-2 py-2.5 font-medium">Difficulty</th>
                    <th className="px-4 py-2.5 font-medium">Topics</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p, i) => (
                    <tr
                      key={p.slug}
                      onClick={() => navigate({ name: 'problem', slug: p.slug })}
                      className={cx('cursor-pointer transition hover:bg-panel-3', i % 2 === 1 && 'bg-panel-2/60')}
                      data-testid={`problem-row-${p.slug}`}
                    >
                      <td className="px-4 py-2.5">
                        <StatusIcon status={p.status} />
                      </td>
                      <td className="px-2 py-2.5 font-medium">
                        <span className="inline-flex items-center gap-1.5">
                          {p.id}. {p.title}
                          {favorites.has(p.slug) && <IconStar filled className="h-3.5 w-3.5 text-warn" />}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        <DifficultyText difficulty={p.difficulty} />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex flex-wrap gap-1">
                          {p.tags.slice(0, 3).map((t) => (
                            <TagChip key={t}>{tagName(t)}</TagChip>
                          ))}
                          {p.tags.length > 3 && <span className="text-xs text-faint">+{p.tags.length - 3}</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {shown.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-muted">
                        No problems match these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <div className="mt-2 text-right text-xs text-faint" data-testid="problem-count">
              {shown.length} of {problems.length} problems
            </div>
          </div>
          <aside className="space-y-4 lg:sticky lg:top-6 order-first lg:order-none">
            <RoadmapCard />
            <DailyCard />
            <Progress problems={problems} />
          </aside>
        </div>
      </div>
    </div>
  );
}
