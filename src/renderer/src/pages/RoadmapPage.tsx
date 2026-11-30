/** The learning roadmap: topics as a graph of prerequisites, and one page per topic. */

import type { ReactNode } from 'react';
import type { RoadmapTopic } from '../../../shared/api';
import { DifficultyText, IconCheck, StatusIcon, cx } from '../components/ui';
import { href, navigate } from '../router';
import { type TopicStatus, nextStep, ordered, topicProgress } from '../roadmap';
import { useApp } from '../store';

const W = 980;
const NODE_W = 178;
const NODE_H = 64;
const ROW = 112;
const TOP = 12;

const STATUS_STYLE: Record<TopicStatus, string> = {
  done: 'border-ok/70 bg-ok/10',
  active: 'border-accent bg-accent-soft',
  ready: 'border-line bg-panel hover:border-accent/70',
  locked: 'border-line bg-panel opacity-55 hover:opacity-90',
};

const STATUS_LABEL: Record<TopicStatus, string> = { done: 'Done', active: 'In progress', ready: 'Ready', locked: 'Not yet' };

function layout(topics: RoadmapTopic[]): Map<string, { x: number; y: number }> {
  const rows = new Map<number, RoadmapTopic[]>();
  for (const t of topics) rows.set(t.level, [...(rows.get(t.level) ?? []), t]);
  const pos = new Map<string, { x: number; y: number }>();
  for (const [level, list] of rows) {
    list.forEach((t, i) => pos.set(t.id, { x: (W * (i + 1)) / (list.length + 1) - NODE_W / 2, y: TOP + level * ROW }));
  }
  return pos;
}

function NextStep() {
  const topics = useApp((s) => s.roadmap);
  const problems = useApp((s) => s.problems);
  const next = nextStep(topics, problems);
  if (!next) {
    return <div className="rounded-xl border border-ok/50 bg-ok/10 px-5 py-4 text-sm text-ok">Every topic of the roadmap is done – impressive.</div>;
  }
  const p = problems.find((x) => x.slug === next.slug)!;
  return (
    <div className="flex items-center gap-4 rounded-xl border border-accent/40 bg-accent-soft px-5 py-4" data-testid="roadmap-next">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium tracking-wide text-accent uppercase">Next step · {next.topic.title}</div>
        <div className="mt-0.5 truncate text-base font-semibold">
          {p.id}. {p.title}
        </div>
      </div>
      <a href={href({ name: 'problem', slug: next.slug })} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:brightness-110" data-testid="roadmap-next-start">
        Start
      </a>
    </div>
  );
}

export function RoadmapPage() {
  const topics = useApp((s) => s.roadmap);
  const problems = useApp((s) => s.problems);
  const progress = topicProgress(topics, problems);
  const pos = layout(topics);
  const height = TOP + (Math.max(0, ...topics.map((t) => t.level)) + 1) * ROW;
  const edges: ReactNode[] = [];
  for (const t of topics) {
    const to = pos.get(t.id)!;
    for (const pre of t.prerequisites) {
      const from = pos.get(pre);
      if (!from) continue;
      const x1 = from.x + NODE_W / 2;
      const y1 = from.y + NODE_H;
      const x2 = to.x + NODE_W / 2;
      const y2 = to.y;
      const mid = (y1 + y2) / 2;
      const done = progress.get(pre)?.status === 'done';
      edges.push(
        <path key={`${pre}-${t.id}`} d={`M${x1},${y1} C${x1},${mid} ${x2},${mid} ${x2},${y2}`} fill="none" stroke={done ? 'var(--ok)' : 'var(--axis)'} strokeWidth={done ? 2 : 1.5} />,
      );
    }
  }
  const solved = [...progress.values()].reduce((a, p) => a + p.solved, 0);
  const total = [...progress.values()].reduce((a, p) => a + p.total, 0);
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-1 flex items-baseline justify-between">
          <h1 className="text-2xl font-semibold tracking-tight">Roadmap</h1>
          <span className="text-sm text-muted" data-testid="roadmap-total">
            {solved} of {total} problems
          </span>
        </div>
        <p className="mb-5 text-sm text-muted">
          Work through the topics from top to bottom. Each one builds on the topics above it; a topic is ready once its prerequisites are at least
          half solved. Inside a topic the problems go from easy to hard.
        </p>
        <NextStep />
        <div className="mt-4 mb-2 flex gap-4 text-xs text-muted">
          {(['done', 'active', 'ready', 'locked'] as const).map((s) => (
            <span key={s} className="inline-flex items-center gap-1.5">
              <span className={cx('inline-block h-3 w-3 rounded border', STATUS_STYLE[s])} />
              {STATUS_LABEL[s]}
            </span>
          ))}
        </div>
        <div className="relative mx-auto" style={{ width: W, height }} data-testid="roadmap-graph">
          <svg className="absolute inset-0" width={W} height={height} aria-hidden>
            {edges}
          </svg>
          {ordered(topics).map((t) => {
            const p = progress.get(t.id)!;
            const at = pos.get(t.id)!;
            return (
              <a
                key={t.id}
                href={href({ name: 'topic', id: t.id })}
                className={cx('absolute flex flex-col justify-between rounded-lg border px-3 py-2 transition', STATUS_STYLE[p.status])}
                style={{ left: at.x, top: at.y, width: NODE_W, height: NODE_H }}
                title={`${t.title}: ${t.summary}`}
                data-testid={`roadmap-topic-${t.id}`}
                data-status={p.status}
              >
                <span className="flex items-center gap-1.5 truncate text-sm font-semibold">
                  {p.status === 'done' && <IconCheck className="h-3.5 w-3.5 flex-none text-ok" />}
                  {t.title}
                </span>
                <span className="flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-panel-3">
                    <span className={cx('block h-full rounded-full', p.status === 'done' ? 'bg-ok' : 'bg-accent')} style={{ width: `${p.total ? (p.solved / p.total) * 100 : 0}%` }} />
                  </span>
                  <span className="text-[11px] text-muted tabular-nums">
                    {p.solved}/{p.total}
                  </span>
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function TopicPage({ id }: { id: string }) {
  const topics = useApp((s) => s.roadmap);
  const problems = useApp((s) => s.problems);
  const topic = topics.find((t) => t.id === id);
  if (!topic) return <div className="p-8 text-bad">This topic does not exist.</div>;
  const progress = topicProgress(topics, problems).get(id)!;
  const next = topic.slugs.find((s) => problems.find((p) => p.slug === s)?.status !== 'solved');
  const children = topics.filter((t) => t.prerequisites.includes(id));
  const titleOf = (tid: string) => topics.find((t) => t.id === tid)?.title ?? tid;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-8" data-testid="topic-page">
        <a href={href({ name: 'roadmap' })} className="text-sm text-muted hover:text-fg">
          ← Roadmap
        </a>
        <div className="mt-3 flex items-baseline justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">{topic.title}</h1>
          <span className="text-sm text-muted" data-testid="topic-progress">
            {progress.solved} / {progress.total} solved · {STATUS_LABEL[progress.status]}
          </span>
        </div>
        <p className="mt-1 text-muted">{topic.summary}</p>
        {topic.prerequisites.length > 0 && (
          <p className="mt-3 text-sm text-muted">
            Builds on{' '}
            {topic.prerequisites.map((p, i) => (
              <span key={p}>
                {i > 0 && ', '}
                <a href={href({ name: 'topic', id: p })} className="text-accent hover:underline">
                  {titleOf(p)}
                </a>
              </span>
            ))}
            .
          </p>
        )}
        {topic.guide && (
          <a
            href={href({ name: 'guide', id: topic.guide })}
            className="mt-5 flex items-center justify-between rounded-xl border border-line bg-panel px-5 py-4 hover:border-accent/60"
            data-testid="topic-guide"
          >
            <span>
              <span className="block text-sm font-semibold">Read the guide first</span>
              <span className="text-xs text-muted">The pattern, a code sketch, typical mistakes and the complexity</span>
            </span>
            <span className="text-accent">→</span>
          </a>
        )}
        <h2 className="mt-7 mb-2 text-base font-semibold">Problems</h2>
        <div className="overflow-hidden rounded-xl border border-line bg-panel">
          {topic.slugs.map((slug) => {
            const p = problems.find((x) => x.slug === slug);
            if (!p) return null;
            return (
              <button
                key={slug}
                type="button"
                onClick={() => navigate({ name: 'problem', slug })}
                className="flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left text-sm first:border-t-0 hover:bg-panel-3"
                data-testid={`topic-problem-${slug}`}
              >
                <StatusIcon status={p.status} />
                <span className="flex-1 font-medium">
                  {p.id}. {p.title}
                </span>
                {slug === next && <span className="rounded bg-accent-soft px-2 py-0.5 text-xs text-accent">next</span>}
                <DifficultyText difficulty={p.difficulty} className="w-16 text-right text-xs" />
              </button>
            );
          })}
        </div>
        {children.length > 0 && (
          <p className="mt-6 text-sm text-muted">
            Unlocks{' '}
            {children.map((c, i) => (
              <span key={c.id}>
                {i > 0 && ', '}
                <a href={href({ name: 'topic', id: c.id })} className="text-accent hover:underline">
                  {c.title}
                </a>
              </span>
            ))}
            .
          </p>
        )}
      </div>
    </div>
  );
}
