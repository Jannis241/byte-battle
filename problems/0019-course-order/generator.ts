import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number; prerequisites: number[][] };

const MAX_N = 10_000;
const MAX_PREREQ = 50_000;

/** Random acyclic prerequisites: edges only go from earlier to later courses in a hidden order. */
function acyclic(g: Gen, n: number, m: number): number[][] {
  const rank = g.shuffle(Array.from({ length: n }, (_, i) => i));
  const seen = new Set<string>();
  const out: number[][] = [];
  const maxPairs = (n * (n - 1)) / 2;
  const want = Math.min(m, maxPairs);
  while (out.length < want) {
    let i = g.int(0, n - 1);
    let j = g.int(0, n - 1);
    if (i === j) continue;
    if (i > j) [i, j] = [j, i];
    const before = rank[i]!;
    const course = rank[j]!;
    const key = `${course},${before}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([course, before]);
  }
  return out;
}

/** Acyclic prerequisites plus one edge that closes a cycle. */
function withCycle(g: Gen, n: number, m: number): number[][] {
  const chainLength = g.int(2, Math.min(n, 6));
  const nodes = g.distinctInts(chainLength, 0, n - 1);
  const cycle = nodes.map((c, i) => [nodes[(i + 1) % chainLength]!, c]);
  const keys = new Set(cycle.map(([a, b]) => `${a},${b}`));
  const rest = acyclic(g, n, m).filter(([a, b]) => !keys.has(`${a},${b}`) && !keys.has(`${b},${a}`));
  return g.shuffle([...rest, ...cycle]);
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { n: 1, prerequisites: [] },
      { n: 2, prerequisites: [[1, 0]] },
      { n: 2, prerequisites: [[0, 1]] },
      { n: 3, prerequisites: [[0, 1], [1, 2], [2, 0]] },
      { n: 5, prerequisites: [[1, 0], [2, 1], [3, 2], [4, 3]] },
      { n: 4, prerequisites: [[1, 0], [0, 1], [3, 2]] },
      { n: 6, prerequisites: [] },
    ];
    for (let r = 0; r < 6; r++) {
      const n = g.int(2, 12);
      t.push({ n, prerequisites: acyclic(g, n, g.int(0, 20)) });
    }
    for (let r = 0; r < 4; r++) {
      const n = g.int(2, 12);
      t.push({ n, prerequisites: withCycle(g, n, g.int(0, 15)) });
    }
    for (let r = 0; r < 3; r++) {
      const n = g.int(500, 3000);
      t.push({ n, prerequisites: acyclic(g, n, g.int(n, 10_000)) });
    }
    t.push({ n: MAX_N, prerequisites: acyclic(g, MAX_N, MAX_PREREQ) });
    t.push({ n: MAX_N, prerequisites: withCycle(g, MAX_N, MAX_PREREQ - 10) });
    t.push({ n: MAX_N, prerequisites: g.shuffle(Array.from({ length: MAX_N - 1 }, (_, i) => [i + 1, i])) });
    return t;
  },

  stress(g) {
    const n = g.int(1, 6);
    return { n, prerequisites: n >= 2 && g.bool(0.4) ? withCycle(g, n, g.int(0, 6)) : acyclic(g, n, g.int(0, 8)) };
  },

  scale(g, n) {
    const courses = Math.max(2, Math.min(MAX_N, Math.floor(n / 4)));
    return { n: courses, prerequisites: acyclic(g, courses, Math.min(MAX_PREREQ, 3 * courses)) };
  },

  validate({ n, prerequisites }) {
    const c = new Constraints().intRange(n, 1, MAX_N, 'n').length(prerequisites, 0, MAX_PREREQ, 'prerequisites');
    const seen = new Set<string>();
    for (const p of prerequisites) {
      c.check(p.length === 2, 'every prerequisite must be [course, before]');
      c.intRange(p[0], 0, n - 1, 'course').intRange(p[1], 0, n - 1, 'before');
      c.check(p[0] !== p[1], 'course and before must be different');
      const key = `${p[0]},${p[1]}`;
      c.check(!seen.has(key), 'no pair may appear twice');
      seen.add(key);
    }
    return c.result();
  },
});
