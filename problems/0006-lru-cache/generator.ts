import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: number[][] };

const MAX_KEY = 10_000;
const MAX_VALUE = 100_000;
const MAX_CAPACITY = 3000;
const MAX_CALLS = 100_000;

/** Random call sequence; keys come from [0, keyRange] so that hits and evictions both happen. */
function sequence(g: Gen, capacity: number, calls: number, keyRange: number, getShare = 0.5): Input {
  const ops = ['LRUCache'];
  const args: number[][] = [[capacity]];
  for (let i = 0; i < calls; i++) {
    const key = g.int(0, keyRange);
    if (g.bool(getShare)) {
      ops.push('get');
      args.push([key]);
    } else {
      ops.push('put');
      args.push([key, g.int(0, MAX_VALUE)]);
    }
  }
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { ops: ['LRUCache', 'get'], args: [[1], [0]] },
      { ops: ['LRUCache', 'put', 'put', 'get', 'get'], args: [[1], [3, 1], [4, 2], [3], [4]] },
      { ops: ['LRUCache', 'put', 'put', 'put', 'get'], args: [[3], [7, 1], [7, 2], [7, 3], [7]] },
      {
        ops: ['LRUCache', 'put', 'put', 'get', 'put', 'get', 'get', 'get'],
        args: [[2], [10, 0], [MAX_KEY, MAX_VALUE], [10], [0, 5], [MAX_KEY], [10], [0]],
      },
      {
        ops: ['LRUCache', 'put', 'put', 'put', 'get', 'get', 'put', 'get', 'get', 'get'],
        args: [[3], [1, 1], [2, 2], [3, 3], [1], [2], [4, 4], [3], [1], [4]],
      },
    ];
    for (let r = 0; r < 6; r++) t.push(sequence(g, g.int(1, 4), g.int(5, 40), 6));
    for (let r = 0; r < 4; r++) t.push(sequence(g, 1, g.int(20, 200), 3));
    for (let r = 0; r < 4; r++) {
      const cap = g.int(10, 300);
      t.push(sequence(g, cap, g.int(500, 3000), cap * 2));
    }
    t.push(sequence(g, MAX_CAPACITY, 20_000, MAX_KEY, 0.3));
    t.push(sequence(g, 500, 50_000, 800));
    t.push(sequence(g, MAX_CAPACITY, 50_000, 4000, 0.6));
    return t;
  },

  stress(g) {
    return sequence(g, g.int(1, 4), g.int(1, 20), 6);
  },

  scale(g, n) {
    return sequence(g, Math.min(MAX_CAPACITY, Math.max(1, n >> 2)), Math.max(1, n), Math.min(MAX_KEY, Math.max(1, n >> 1)));
  },

  validate({ ops, args }) {
    const c = new Constraints()
      .check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls to get and put`)
      .intRange(args[0]?.[0], 1, MAX_CAPACITY, 'capacity');
    for (let i = 1; i < ops.length; i++) {
      const a = args[i]!;
      c.intRange(a[0], 0, MAX_KEY, 'key');
      if (ops[i] === 'put') c.intRange(a[1], 0, MAX_VALUE, 'value');
    }
    return c.result();
  },
});
