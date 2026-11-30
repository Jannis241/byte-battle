import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number; prerequisites: number[][] };

const MAX_N = 10_000;
const MAX_P = 50_000;

/** Random pairs consistent with a hidden order (no cycle); with `cycle`, one edge goes backwards. */
function make(g: Gen, n: number, m: number, cycle: boolean, span = n): Input {
  const rank = g.shuffle(Array.from({ length: n }, (_, i) => i));
  const seen = new Set<string>();
  const out: number[][] = [];
  const want = Math.min(m, (n * (n - 1)) / 2);
  for (let tries = 0; out.length < want && tries < want * 20; tries++) {
    const i = g.int(0, n - 2);
    const j = g.int(i + 1, Math.min(n - 1, i + span));
    const key = `${rank[j]},${rank[i]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push([rank[j]!, rank[i]!]); // course rank[j] needs rank[i] first
  }
  if (cycle && n >= 2) {
    const i = g.int(0, n - 2);
    const j = g.int(i + 1, n - 1);
    const key = `${rank[i]},${rank[j]}`;
    if (!seen.has(key) && !seen.has(`${rank[j]},${rank[i]}`)) out.push([rank[i]!, rank[j]!]);
    else out.push([rank[0]!, rank[n - 1]!]);
  }
  const unique = new Set<string>();
  return { n, prerequisites: g.shuffle(out).filter((p) => !unique.has(p.join(',')) && !!unique.add(p.join(','))) };
}

/** A long chain 0 -> 1 -> ... -> n-1, optionally closed into a cycle at the end. */
function chain(n: number, closed: boolean): Input {
  const prerequisites = Array.from({ length: n - 1 }, (_, i) => [i + 1, i]);
  if (closed) prerequisites.push([n - 2, n - 1]);
  return { n, prerequisites };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { n: 1, prerequisites: [] },
      { n: 2, prerequisites: [[0, 1]] },
      { n: 3, prerequisites: [[1, 0], [2, 1], [0, 2]] },
      { n: 3, prerequisites: [[1, 0], [2, 0], [2, 1]] },
      { n: 4, prerequisites: [[1, 0], [2, 1], [3, 2], [1, 3]] },
    ];
    for (let r = 0; r < 12; r++) {
      const n = g.int(2, 10);
      t.push(make(g, n, g.int(0, 15), g.bool()));
    }
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 3000), g.int(1000, 10_000), g.bool(), 50));
    t.push(chain(MAX_N, false));
    t.push(chain(MAX_N, true));
    t.push(make(g, MAX_N, MAX_P - 1, true, 20));
    t.push(make(g, MAX_N, MAX_P, false, 20));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 6), g.int(0, 8), g.bool());
  },

  scale(g, n) {
    const size = Math.max(2, Math.min(MAX_N, n));
    return make(g, size, Math.min(MAX_P, size * 3), false, 20);
  },

  validate({ n, prerequisites }) {
    const c = new Constraints().intRange(n, 1, MAX_N, 'n').length(prerequisites, 0, MAX_P, 'prerequisites');
    for (const p of prerequisites) c.check(p.length === 2 && p[0] !== p[1] && p.every((x) => Number.isInteger(x) && x >= 0 && x < n), 'pairs must be [course, before] with different courses in range');
    c.check(new Set(prerequisites.map((p) => p.join(','))).size === prerequisites.length, 'no pair may appear twice');
    return c.result();
  },
});
