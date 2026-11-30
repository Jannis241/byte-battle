import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { heights: number[][] };

const MAX = 200;
const H = 100_000;

const random = (g: Gen, rows: number, cols: number, hi: number): Input => ({ heights: Array.from({ length: rows }, () => g.ints(cols, 0, hi)) });

/** A smooth landscape: a ridge through the middle plus noise, so large areas drain both ways. */
function ridge(g: Gen, rows: number, cols: number): Input {
  return {
    heights: Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => Math.max(0, Math.min(H, 1000 - Math.abs(r - c) * 5 + g.int(0, 3)))),
    ),
  };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [{ heights: [[0]] }, { heights: [[1, 2]] }, { heights: [[2], [1]] }, { heights: [[1, 1], [1, 1]] }, { heights: [[1, 2, 3], [8, 9, 4], [7, 6, 5]] }];
    for (let r = 0; r < 10; r++) t.push(random(g, g.int(1, 6), g.int(1, 6), g.pick([2, 5, 9])));
    for (let r = 0; r < 4; r++) t.push(random(g, g.int(50, MAX), g.int(50, MAX), g.pick([3, 100, H])));
    t.push({ heights: Array.from({ length: MAX }, () => Array.from({ length: MAX }, () => 7)) });
    t.push(ridge(g, MAX, MAX));
    t.push(random(g, MAX, MAX, H));
    return t;
  },

  stress(g) {
    return random(g, g.int(1, 5), g.int(1, 5), 4);
  },

  scale(g, n) {
    const side = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n))));
    return random(g, side, side, 3);
  },

  validate({ heights }) {
    const c = new Constraints().length(heights, 1, MAX, 'rows');
    const cols = heights[0]?.length ?? 0;
    c.check(cols >= 1 && cols <= MAX && heights.every((row) => row.length === cols), `rows must have the same length (1 to ${MAX})`);
    for (const row of heights) for (const h of row) c.intRange(h, 0, H, 'height');
    return c.result();
  },
});
