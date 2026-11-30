import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { ops: string[]; args: number[][] };

const MAX_CALLS = 100_000;
const P = 100_000;

function market(g: Gen, calls: number, trend: number, noise: number): Input {
  let price = g.int(1, P);
  const ops = ['PriceSpan'];
  const args: number[][] = [[]];
  for (let i = 0; i < calls; i++) {
    price = Math.max(1, Math.min(P, price + trend + g.int(-noise, noise)));
    ops.push('next');
    args.push([price]);
  }
  return { ops, args };
}

export default defineGenerator<Input>({
  tests(g) {
    const fixed = (prices: number[]): Input => ({ ops: ['PriceSpan', ...prices.map(() => 'next')], args: [[], ...prices.map((p) => [p])] });
    const t: Input[] = [fixed([5]), fixed([1, 1, 1]), fixed([1, 2, 3, 4]), fixed([4, 3, 2, 1]), fixed([3, 1, 2, 1, 3]), fixed([P, 1, P])];
    for (let r = 0; r < 12; r++) t.push(market(g, g.int(1, 30), 0, 4));
    for (let r = 0; r < 4; r++) t.push(market(g, g.int(1000, 10_000), g.int(-1, 1), 50));
    t.push(fixed(Array.from({ length: MAX_CALLS }, (_, i) => 1 + i)));
    t.push(market(g, MAX_CALLS, 0, 1000));
    return t;
  },

  stress(g) {
    return market(g, g.int(1, 12), 0, 3);
  },

  scale(g, n) {
    return market(g, Math.max(1, Math.min(MAX_CALLS, n)), 1, 3);
  },

  validate({ ops, args }) {
    const c = new Constraints().check(ops.length - 1 <= MAX_CALLS, `at most ${MAX_CALLS} calls`);
    for (let i = 1; i < ops.length; i++) c.intRange(args[i]![0], 1, P, 'price');
    return c.result();
  },
});
