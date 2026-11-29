import { useMemo, useState } from 'react';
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

const BAR_CLASS: Record<Difficulty, string> = { easy: 'bg-easy', medium: 'bg-medium', hard: 'bg-hard' };

function Progress({ problems }: { problems: ProblemSummary[] }) {
  const solved = problems.filter((p) => p.status === 'solved').length;
  const per = (d: Difficulty) => {
    const all = problems.filter((p) => p.difficulty === d);
    return { solved: all.filter((p) => p.status === 'solved').length, total: all.length };
  };
  const share = problems.length ? solved / problems.length : 0;
  return (
    <div className="mb-6 flex items-center gap-6 rounded-xl border border-line bg-panel p-5" data-testid="progress">
      <div className="relative h-20 w-20 flex-none">
        <svg viewBox="0 0 36 36" className="h-20 w-20 -rotate-90">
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
          <span className="text-lg font-semibold tabular-nums">{solved}</span>
          <span className="text-[10px] text-muted">of {problems.length}</span>
        </div>
      </div>
      <div className="grid flex-1 grid-cols-3 gap-3">
        {(['easy', 'medium', 'hard'] as const).map((d) => {
          const s = per(d);
          return (
            <div key={d} className="rounded-lg bg-panel-2 px-4 py-3">
              <DifficultyText difficulty={d} className="text-sm" />
              <div className="mt-1 text-lg font-semibold tabular-nums">
                {s.solved}
                <span className="text-sm font-normal text-muted"> / {s.total}</span>
              </div>
              <div className="mt-2 h-1 overflow-hidden rounded-full bg-panel-3">
                <div className={cx('h-full rounded-full', BAR_CLASS[d])} style={{ width: `${s.total ? (s.solved / s.total) * 100 : 0}%` }} />
              </div>
            </div>
          );
        })}
      </div>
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
  const [query, setQuery] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('all');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [tag, setTag] = useState<string>('all');

  const allTags = useMemo(() => [...new Set(problems.flatMap((p) => p.tags))].sort((a, b) => tagName(a).localeCompare(tagName(b))), [problems]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return problems.filter(
      (p) =>
        (difficulty === 'all' || p.difficulty === difficulty) &&
        (status === 'all' || p.status === status) &&
        (tag === 'all' || p.tags.includes(tag)) &&
        (q === '' || p.title.toLowerCase().includes(q) || String(p.id) === q || p.tags.some((t) => tagName(t).toLowerCase().includes(q))),
    );
  }, [problems, query, difficulty, status, tag]);

  const pickRandom = () => {
    const pool = shown.filter((p) => p.status !== 'solved');
    const from = pool.length ? pool : shown;
    if (from.length) navigate({ name: 'problem', slug: from[Math.floor(Math.random() * from.length)]!.slug });
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <h1 className="mb-5 text-2xl font-semibold tracking-tight">Problems</h1>
        <SetupHint />
        <Progress problems={problems} />

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <label className="flex min-w-64 flex-1 items-center gap-2 rounded-md border border-line bg-panel-2 px-2.5 py-1.5 focus-within:border-accent">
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
              { value: 'all', label: 'All difficulties' },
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
              { value: 'all', label: 'Any status' },
              { value: 'todo', label: 'Todo' },
              { value: 'attempted', label: 'Attempted' },
              { value: 'solved', label: 'Solved' },
            ]}
          />
          <Select<string>
            value={tag}
            onChange={setTag}
            testId="filter-tag"
            options={[{ value: 'all', label: 'All topics' }, ...allTags.map((t) => ({ value: t, label: tagName(t) }))]}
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
                    {p.id}. {p.title}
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
    </div>
  );
}
