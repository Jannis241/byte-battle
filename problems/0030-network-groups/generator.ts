import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { n: number; links: number[][] };

const MAX_N = 100_000;
const MAX_LINKS = 100_000;

function randomLinks(g: Gen, n: number, m: number): number[][] {
  if (n < 2) return [];
  return g.array(m, () => {
    const a = g.int(0, n - 1);
    let b = g.int(0, n - 2);
    if (b >= a) b++;
    return [a, b];
  });
}

/** A chain 0 - 1 - 2 - … in shuffled order: the worst case for label spreading. */
function chain(g: Gen, n: number): number[][] {
  const order = g.shuffle(Array.from({ length: n }, (_, i) => i));
  return g.shuffle(Array.from({ length: n - 1 }, (_, i) => (g.bool() ? [order[i]!, order[i + 1]!] : [order[i + 1]!, order[i]!])));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { n: 1, links: [] },
      { n: 2, links: [] },
      { n: 2, links: [[0, 1]] },
      { n: 2, links: [[1, 0], [0, 1], [0, 1]] },
      { n: 5, links: [[0, 1], [2, 3]] },
      { n: 5, links: [[0, 4], [4, 3], [3, 2], [2, 1]] },
      { n: 7, links: [[0, 1], [1, 2], [2, 0], [4, 5]] },
    ];
    for (let r = 0; r < 12; r++) {
      const n = g.int(1, 30);
      t.push({ n, links: randomLinks(g, n, g.int(0, n)) });
    }
    for (let r = 0; r < 4; r++) {
      const n = g.int(1000, 20_000);
      t.push({ n, links: randomLinks(g, n, g.int(Math.floor(n / 2), n)) });
    }
    t.push({ n: MAX_N, links: [] });
    t.push({ n: MAX_N, links: chain(g, MAX_N) });
    t.push({ n: MAX_N, links: randomLinks(g, MAX_N, MAX_LINKS) });
    t.push({ n: MAX_N, links: Array.from({ length: 50_000 }, (_, i) => [0, 1 + i]) });
    return t;
  },

  stress(g) {
    const n = g.int(1, 9);
    return { n, links: randomLinks(g, n, g.int(0, 8)) };
  },

  scale(g, n) {
    const nodes = Math.max(2, Math.min(MAX_N, n));
    return { n: nodes, links: chain(g, nodes) };
  },

  validate({ n, links }) {
    const c = new Constraints().intRange(n, 1, MAX_N, 'n').length(links, 0, MAX_LINKS, 'links');
    for (const l of links) {
      c.check(l.length === 2, 'every link must be [a, b]');
      c.intRange(l[0], 0, n - 1, 'a').intRange(l[1], 0, n - 1, 'b');
      c.check(l[0] !== l[1], 'a link must connect two different computers');
    }
    return c.result();
  },
});
