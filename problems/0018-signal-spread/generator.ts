import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number; links: number[][]; source: number };

const MAX_N = 10_000;
const MAX_LINKS = 30_000;
const MAX_TIME = 10_000;

function randomLinks(g: Gen, n: number, m: number, maxTime: number): number[][] {
  if (n < 2) return [];
  return g.array(m, () => {
    const a = g.int(0, n - 1);
    let b = g.int(0, n - 2);
    if (b >= a) b++;
    return [a, b, g.int(0, maxTime)];
  });
}

/** A random spanning tree from node 0 (all reachable) plus extra random links. */
function connected(g: Gen, n: number, extra: number, maxTime: number): number[][] {
  const order = g.shuffle(Array.from({ length: n - 1 }, (_, i) => i + 1));
  const reached = [0];
  const links: number[][] = [];
  for (const v of order) {
    links.push([g.pick(reached), v, g.int(0, maxTime)]);
    reached.push(v);
  }
  return g.shuffle([...links, ...randomLinks(g, n, extra, maxTime)]);
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { n: 1, links: [], source: 0 },
      { n: 2, links: [], source: 1 },
      { n: 2, links: [[0, 1, 0]], source: 0 },
      { n: 2, links: [[0, 1, 5]], source: 1 },
      { n: 3, links: [[0, 1, 1], [1, 2, 1], [0, 2, 5]], source: 0 },
      { n: 3, links: [[0, 1, 4], [0, 1, 2], [1, 2, 3]], source: 0 },
      { n: 4, links: [[0, 1, 1], [1, 0, 1], [2, 3, 1]], source: 0 },
    ];
    for (let r = 0; r < 8; r++) {
      const n = g.int(2, 12);
      t.push({ n, links: randomLinks(g, n, g.int(0, 30), 20), source: g.int(0, n - 1) });
    }
    for (let r = 0; r < 4; r++) {
      const n = g.int(2, 12);
      t.push({ n, links: connected(g, n, g.int(0, 20), 20), source: 0 });
    }
    for (let r = 0; r < 3; r++) {
      const n = g.int(500, 3000);
      t.push({ n, links: connected(g, n, g.int(n, 5000), MAX_TIME), source: 0 });
    }
    t.push({ n: MAX_N, links: connected(g, MAX_N, MAX_LINKS - MAX_N + 1, MAX_TIME), source: 0 });
    t.push({
      n: MAX_N,
      links: g.shuffle(Array.from({ length: MAX_N - 1 }, (_, i) => [i, i + 1, MAX_TIME])),
      source: 0,
    });
    t.push({ n: MAX_N, links: randomLinks(g, MAX_N, MAX_LINKS, MAX_TIME), source: g.int(0, MAX_N - 1) });
    return t;
  },

  stress(g) {
    const n = g.int(1, 6);
    const links = g.bool() ? connected(g, n, g.int(0, 8), 9) : randomLinks(g, n, g.int(0, 10), 9);
    return { n, links, source: g.bool() ? 0 : g.int(0, n - 1) };
  },

  scale(g, n) {
    const nodes = Math.max(2, Math.min(MAX_N, Math.floor(n / 3)));
    return { n: nodes, links: connected(g, nodes, Math.min(MAX_LINKS - nodes, 2 * nodes), MAX_TIME), source: 0 };
  },

  validate({ n, links, source }) {
    const c = new Constraints()
      .intRange(n, 1, MAX_N, 'n')
      .length(links, 0, MAX_LINKS, 'links')
      .intRange(source, 0, n - 1, 'source');
    for (const l of links) {
      c.check(l.length === 3, 'every link must be [from, to, time]');
      c.intRange(l[0], 0, n - 1, 'from').intRange(l[1], 0, n - 1, 'to').intRange(l[2], 0, MAX_TIME, 'time');
      c.check(l[0] !== l[1], 'from and to must be different');
    }
    return c.result();
  },
});
