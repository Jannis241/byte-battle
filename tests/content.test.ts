/** Study plans and learn guides only link problems that exist, and guides parse. */

import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { listProblemDirs, loadProblem } from '../src/core/problem';
import { TAGS } from '../src/core/tags';
import { learnGuides, parseGuide, roadmap, studyPlans } from '../src/main/content';
import { REPO_ROOT } from './helpers';

const slugs = new Set(listProblemDirs(path.join(REPO_ROOT, 'problems')).map((d) => loadProblem(d).slug));

describe('study plans', () => {
  const plans = studyPlans();
  it('exist and have unique ids', () => {
    expect(plans.length).toBeGreaterThanOrEqual(3);
    expect(new Set(plans.map((p) => p.id)).size).toBe(plans.length);
  });

  it.each(plans.map((p) => [p.id, p] as const))('%s links only existing problems, each once', (_id, plan) => {
    const all = plan.sections.flatMap((s) => s.slugs);
    expect(all.filter((s) => !slugs.has(s))).toEqual([]);
    expect(new Set(all).size).toBe(all.length);
    for (const s of plan.sections) expect(s.slugs.length).toBeGreaterThan(0);
  });
});

describe('learn guides', () => {
  const guides = learnGuides();
  it('exist, have unique ids and known topics', () => {
    expect(guides.length).toBeGreaterThanOrEqual(10);
    expect(new Set(guides.map((g) => g.id)).size).toBe(guides.length);
    for (const g of guides) expect(g.topic in TAGS).toBe(true);
  });

  it.each(guides.map((g) => [g.id, g] as const))('%s links only existing problems', (_id, guide) => {
    expect(guide.slugs.filter((s) => !slugs.has(s))).toEqual([]);
    expect(guide.body.length).toBeGreaterThan(500);
  });

  it('rejects a guide without a header', () => {
    expect(() => parseGuide('x', '# no header')).toThrow(/missing header/);
    expect(() => parseGuide('x', '---\ntitle: T\ntopic: nope\nsummary: s\nproblems: a\n---\nbody')).toThrow(/unknown topic/);
  });
});

describe('roadmap', () => {
  const topics = roadmap();
  const problems = listProblemDirs(path.join(REPO_ROOT, 'problems')).map((d) => loadProblem(d));
  const bySlug = new Map(problems.map((p) => [p.slug, p]));

  it('puts every problem into exactly one topic', () => {
    const all = topics.flatMap((t) => t.slugs);
    expect(all.filter((s) => !bySlug.has(s))).toEqual([]);
    expect(all.length).toBe(new Set(all).size);
    expect([...bySlug.keys()].filter((s) => !all.includes(s))).toEqual([]);
  });

  it('has valid prerequisites, one root and guides that exist', () => {
    const ids = new Set(topics.map((t) => t.id));
    const guides = new Set(learnGuides().map((g) => g.id));
    for (const t of topics) {
      for (const p of t.prerequisites) expect(ids.has(p), `${t.id} needs ${p}`).toBe(true);
      if (t.guide) expect(guides.has(t.guide), `guide ${t.guide}`).toBe(true);
      expect(t.level).toBe(t.prerequisites.length ? 1 + Math.max(...t.prerequisites.map((p) => topics.find((x) => x.id === p)!.level)) : 0);
    }
    expect(topics.filter((t) => t.level === 0).map((t) => t.id)).toEqual(['arrays-hashing']);
  });

  it('orders the problems of each topic from easy to hard', () => {
    const rank = { easy: 0, medium: 1, hard: 2 } as const;
    for (const t of topics) {
      const ranks = t.slugs.map((s) => rank[bySlug.get(s)!.difficulty]);
      expect(ranks, t.id).toEqual([...ranks].sort((a, b) => a - b));
    }
  });
});
