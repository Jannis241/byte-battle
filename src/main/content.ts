/**
 * Study plans (content/plans/*.json) and learn guides (content/learn/*.md with a
 * small header). Both are compiled into the main bundle.
 */

import type { LearnGuide, RoadmapTopic, StudyPlan } from '../shared/api';
import roadmapFile from '../../content/roadmap.json';
import { TAGS } from '../core/tags';

const planFiles = import.meta.glob<StudyPlan>('../../content/plans/*.json', { eager: true, import: 'default' });
const guideFiles = import.meta.glob<string>('../../content/learn/*.md', { eager: true, query: '?raw', import: 'default' });

const order = (file: string) => file.split('/').pop()!;

/**
 * A guide starts with a header block:
 *   ---
 *   title: Two Pointers
 *   topic: two-pointers
 *   summary: One sentence.
 *   problems: pair-sum, merge-intervals
 *   ---
 */
export function parseGuide(id: string, raw: string): LearnGuide {
  const text = raw.replace(/\r\n/g, '\n');
  const m = /^---\n([\s\S]*?)\n---\n/.exec(text);
  if (!m) throw new Error(`learn guide ${id}: missing header`);
  const header = Object.fromEntries(
    m[1]!.split('\n').map((line) => {
      const i = line.indexOf(':');
      if (i < 0) throw new Error(`learn guide ${id}: bad header line "${line}"`);
      return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
    }),
  ) as Record<string, string>;
  for (const k of ['title', 'topic', 'summary', 'problems']) if (!header[k]) throw new Error(`learn guide ${id}: "${k}" is missing`);
  if (!(header.topic! in TAGS)) throw new Error(`learn guide ${id}: unknown topic ${header.topic}`);
  return {
    id,
    title: header.title!,
    topic: header.topic!,
    summary: header.summary!,
    slugs: header.problems!.split(',').map((s) => s.trim()).filter(Boolean),
    body: text.slice(m[0].length).trim(),
  };
}

export function studyPlans(): StudyPlan[] {
  return Object.keys(planFiles)
    .sort((a, b) => order(a).localeCompare(order(b)))
    .map((f) => planFiles[f]!);
}

export function learnGuides(): LearnGuide[] {
  return Object.keys(guideFiles)
    .sort((a, b) => order(a).localeCompare(order(b)))
    .map((f) => parseGuide(order(f).replace(/^\d+-/, '').replace(/\.md$/, ''), guideFiles[f]!));
}

/** Roadmap topics with their level (rows of the drawing); checks that the prerequisites form a DAG. */
export function roadmap(): RoadmapTopic[] {
  const topics = (roadmapFile as { topics: Omit<RoadmapTopic, 'level'>[] }).topics;
  const byId = new Map(topics.map((t) => [t.id, t]));
  const level = new Map<string, number>();
  const visiting = new Set<string>();
  const depth = (id: string): number => {
    const known = level.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) throw new Error(`roadmap: cycle through ${id}`);
    const t = byId.get(id);
    if (!t) throw new Error(`roadmap: unknown topic ${id}`);
    visiting.add(id);
    const d = t.prerequisites.length === 0 ? 0 : 1 + Math.max(...t.prerequisites.map(depth));
    visiting.delete(id);
    level.set(id, d);
    return d;
  };
  return topics.map((t) => ({ ...t, level: depth(t.id) }));
}
