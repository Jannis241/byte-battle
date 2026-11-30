import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { tasks: string[]; n: number };

const MAX_M = 10_000;
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function make(g: Gen, m: number, kinds: number, n = g.int(0, 100)): Input {
  const alphabet = LETTERS.slice(0, kinds);
  return { tasks: [...g.string(m, alphabet)], n };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { tasks: ['A'], n: 0 },
      { tasks: ['A'], n: 100 },
      { tasks: ['A', 'A'], n: 0 },
      { tasks: ['A', 'A'], n: 5 },
      { tasks: ['A', 'B', 'A', 'B'], n: 1 },
      { tasks: [...'AAABBBCCCD'], n: 2 },
      { tasks: [...'AAAAAABCDEFG'], n: 2 },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 20), g.int(1, 4), g.int(0, 4)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(500, 5000), g.int(1, 26)));
    t.push({ tasks: Array.from({ length: MAX_M }, () => 'Z'), n: 100 });
    t.push(make(g, MAX_M, 26, 100));
    t.push(make(g, MAX_M, 26, 3));
    t.push(make(g, MAX_M, 3, 50));
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 10), g.int(1, 3), g.int(0, 3));
  },

  scale(g, size) {
    return make(g, Math.max(1, Math.min(MAX_M, size)), 26, 10);
  },

  validate({ tasks, n }) {
    const c = new Constraints().length(tasks, 1, MAX_M, 'tasks').intRange(n, 0, 100, 'n');
    c.check(tasks.every((x) => /^[A-Z]$/.test(x)), 'tasks must be uppercase letters');
    return c.result();
  },
});
