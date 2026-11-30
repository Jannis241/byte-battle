/** Roadmap progress: which topics are done, in progress, ready or not yet, and what to do next. */

import type { ProblemSummary, RoadmapTopic } from '../../shared/api';

export type TopicStatus = 'done' | 'active' | 'ready' | 'locked';

export interface TopicProgress {
  topic: RoadmapTopic;
  solved: number;
  total: number;
  status: TopicStatus;
}

/** A topic is ready once every prerequisite is at least half solved. */
export const READY_SHARE = 0.5;

export function topicProgress(topics: RoadmapTopic[], problems: ProblemSummary[]): Map<string, TopicProgress> {
  const status = new Map(problems.map((p) => [p.slug, p.status]));
  const counts = new Map(
    topics.map((t) => {
      const solved = t.slugs.filter((s) => status.get(s) === 'solved').length;
      return [t.id, { solved, total: t.slugs.length }] as const;
    }),
  );
  const share = (id: string) => {
    const c = counts.get(id);
    return c && c.total > 0 ? c.solved / c.total : 1;
  };
  return new Map(
    topics.map((t) => {
      const c = counts.get(t.id)!;
      const ready = t.prerequisites.every((p) => share(p) >= READY_SHARE);
      const done = c.total > 0 && c.solved === c.total;
      const s: TopicStatus = done ? 'done' : !ready ? 'locked' : c.solved > 0 ? 'active' : 'ready';
      return [t.id, { topic: t, ...c, status: s }];
    }),
  );
}

/** Roadmap order: by level, then as listed. */
export function ordered(topics: RoadmapTopic[]): RoadmapTopic[] {
  return [...topics].sort((a, b) => a.level - b.level || topics.indexOf(a) - topics.indexOf(b));
}

/** The next problem to work on: the first unsolved one of the first unfinished topic that is ready. */
export function nextStep(topics: RoadmapTopic[], problems: ProblemSummary[]): { topic: RoadmapTopic; slug: string } | null {
  const progress = topicProgress(topics, problems);
  const status = new Map(problems.map((p) => [p.slug, p.status]));
  for (const t of ordered(topics)) {
    const p = progress.get(t.id)!;
    if (p.status === 'done' || p.status === 'locked') continue;
    const slug = t.slugs.find((s) => status.get(s) !== 'solved');
    if (slug) return { topic: t, slug };
  }
  return null;
}

export function topicOf(topics: RoadmapTopic[], slug: string): RoadmapTopic | undefined {
  return topics.find((t) => t.slugs.includes(slug));
}
