import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { coins: number[]; amount: number };

const MAX_COINS = 12;
const MAX_VALUE = 10_000;
const MAX_AMOUNT = 10_000;

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { coins: [1], amount: 0 },
      { coins: [1], amount: 1 },
      { coins: [2], amount: 3 },
      { coins: [2], amount: MAX_AMOUNT },
      { coins: [3, 7], amount: 11 },
      { coins: [1, 5, 10, 25], amount: 63 },
      { coins: [9, 6, 5, 1], amount: 11 },
      { coins: [MAX_VALUE], amount: MAX_VALUE },
      { coins: [MAX_VALUE], amount: MAX_VALUE - 1 },
      { coins: [4, 4, 4], amount: 12 },
      { coins: [186, 419, 83, 408], amount: 6249 },
      { coins: [7, 11], amount: 59 },
    ];
    for (let r = 0; r < 10; r++) t.push({ coins: g.ints(g.int(1, 5), 1, 20), amount: g.int(0, 100) });
    for (let r = 0; r < 6; r++) t.push({ coins: g.ints(g.int(1, MAX_COINS), 1, 500), amount: g.int(1000, MAX_AMOUNT) });
    t.push({ coins: g.distinctInts(MAX_COINS, 2, MAX_VALUE), amount: MAX_AMOUNT });
    t.push({ coins: [9973, 9967, 9949, 9941, 9931, 9929, 9923, 9907, 9901, 9887, 9883, 9871], amount: MAX_AMOUNT });
    t.push({ coins: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], amount: MAX_AMOUNT });
    return t;
  },

  stress(g) {
    return { coins: g.ints(g.int(1, 4), 1, 12), amount: g.int(0, 40) };
  },

  scale(g, n) {
    return { coins: g.ints(MAX_COINS, 1, 500), amount: Math.min(MAX_AMOUNT, Math.max(0, n)) };
  },

  validate({ coins, amount }) {
    const c = new Constraints().length(coins, 1, MAX_COINS, 'coins').intRange(amount, 0, MAX_AMOUNT, 'amount');
    for (const x of coins) c.intRange(x, 1, MAX_VALUE, 'coins[i]');
    return c.result();
  },
});
