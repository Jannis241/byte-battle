import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { target: number; position: number[]; speed: number[] };

const MAX_N = 100_000;
const T = 1_000_000;
const S = 1_000_000;

function road(g: Gen, n: number, target: number, maxSpeed: number): Input {
  const position = g.distinctInts(Math.min(n, target), 0, target - 1);
  return { target, position, speed: position.map(() => g.int(1, maxSpeed)) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { target: 1, position: [0], speed: [1] },
      { target: 10, position: [0, 5], speed: [2, 1] },
      { target: 10, position: [0, 5], speed: [1, 2] },
      { target: 10, position: [8, 6], speed: [1, 2] },
      { target: 10, position: [6, 8], speed: [3, 1] },
      { target: T, position: [0, T - 1], speed: [S, 1] },
      { target: 20, position: [6, 2, 17], speed: [3, 9, 2] },
    ];
    for (let r = 0; r < 12; r++) t.push(road(g, g.int(1, 20), g.int(20, 60), 6));
    for (let r = 0; r < 4; r++) t.push(road(g, g.int(1000, 20_000), T, 100));
    t.push(road(g, MAX_N, T, S));
    t.push({ target: T, position: Array.from({ length: 40_000 }, (_, i) => i * 20), speed: Array.from({ length: 40_000 }, (_, i) => i + 1) });
    t.push({ target: T, position: Array.from({ length: 40_000 }, (_, i) => i * 20), speed: Array.from({ length: 40_000 }, (_, i) => 40_000 - i) });
    return t;
  },

  stress(g) {
    return road(g, g.int(1, 7), g.int(8, 15), 4);
  },

  scale(g, n) {
    return road(g, Math.max(1, Math.min(MAX_N, n)), T, 100);
  },

  validate({ target, position, speed }) {
    const c = new Constraints().intRange(target, 1, T, 'target').length(position, 1, MAX_N, 'position');
    c.check(speed.length === position.length, 'position and speed must have the same length');
    for (const p of position) c.intRange(p, 0, target - 1, 'position[i]');
    for (const s of speed) c.intRange(s, 1, S, 'speed[i]');
    c.check(new Set(position).size === position.length, 'positions must be different');
    return c.result();
  },
});
