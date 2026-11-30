import { describe, expect, it } from 'vitest';
import { nextStep, topicProgress } from '../src/renderer/src/roadmap';
import type { ProblemSummary, RoadmapTopic } from '../src/shared/api';

const topic = (id: string, prerequisites: string[], slugs: string[], level: number): RoadmapTopic => ({ id, title: id, summary: '', prerequisites, slugs, level });
const topics = [topic('a', [], ['a1', 'a2'], 0), topic('b', ['a'], ['b1', 'b2'], 1), topic('c', ['b'], ['c1'], 2)];
const problems = (solved: string[]): ProblemSummary[] =>
  ['a1', 'a2', 'b1', 'b2', 'c1'].map((slug, i) => ({ id: i + 1, slug, title: slug, difficulty: 'easy', tags: [], status: solved.includes(slug) ? 'solved' : 'todo' }));

describe('roadmap progress', () => {
  it('starts at the root', () => {
    const p = topicProgress(topics, problems([]));
    expect([...p.values()].map((x) => x.status)).toEqual(['ready', 'locked', 'locked']);
    expect(nextStep(topics, problems([]))).toMatchObject({ topic: { id: 'a' }, slug: 'a1' });
  });

  it('unlocks a topic once its prerequisites are half solved', () => {
    const p = topicProgress(topics, problems(['a2']));
    expect(p.get('a')!.status).toBe('active');
    expect(p.get('b')!.status).toBe('ready');
    // the next step stays in the unfinished earlier topic
    expect(nextStep(topics, problems(['a2']))).toMatchObject({ topic: { id: 'a' }, slug: 'a1' });
  });

  it('moves on when a topic is done and ends when everything is solved', () => {
    expect(nextStep(topics, problems(['a1', 'a2', 'b1']))).toMatchObject({ topic: { id: 'b' }, slug: 'b2' });
    const all = problems(['a1', 'a2', 'b1', 'b2', 'c1']);
    expect([...topicProgress(topics, all).values()].every((x) => x.status === 'done')).toBe(true);
    expect(nextStep(topics, all)).toBeNull();
  });
});
