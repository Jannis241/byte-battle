import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { heights: number[] };

const MAX_N = 100_000;
const V = 1_000_000_000;

function mountain(g: Gen, n: number, peakAt = g.int(1, n - 2)): Input {
  const values = g.distinctInts(n, -V, V).sort((a, b) => a - b);
  const top = values.pop()!;
  const left = g.shuffle(values).slice(0, peakAt).sort((a, b) => a - b);
  const used = new Set(left);
  const right = values.filter((v) => !used.has(v)).slice(0, n - 1 - peakAt).sort((a, b) => b - a);
  return { heights: [...left, top, ...right] };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { heights: [0, 1, 0] },
      { heights: [-V, V, -V + 1] },
      { heights: [1, 2, 3, 4, 1] },
      { heights: [1, 9, 8, 7, 6] },
      { heights: [3, 5, 3, 2, 0] },
    ];
    for (let r = 0; r < 12; r++) t.push(mountain(g, g.int(3, 30)));
    for (let r = 0; r < 4; r++) t.push(mountain(g, g.int(1000, 20_000)));
    t.push(mountain(g, MAX_N, 1));
    t.push(mountain(g, MAX_N, MAX_N - 2));
    t.push(mountain(g, MAX_N));
    return t;
  },

  stress(g) {
    return mountain(g, g.int(3, 10));
  },

  scale(g, n) {
    return mountain(g, Math.max(3, Math.min(MAX_N, n)));
  },

  validate({ heights }) {
    const c = new Constraints().length(heights, 3, MAX_N, 'heights');
    for (const h of heights) c.intRange(h, -V, V, 'heights[i]');
    let i = 0;
    while (i + 1 < heights.length && heights[i]! < heights[i + 1]!) i++;
    const peak = i;
    while (i + 1 < heights.length && heights[i]! > heights[i + 1]!) i++;
    c.check(peak > 0 && peak < heights.length - 1 && i === heights.length - 1, 'heights must be a mountain');
    return c.result();
  },
});
