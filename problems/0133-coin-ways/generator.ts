import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { amount: number; coins: number[] };

const MAX_AMOUNT = 5000;
const MAX_COIN = 5000;
const MAX_COINS = 300;
const LIMIT = 2 ** 31 - 1;

/** The number of combinations, capped just above the 32-bit limit. */
function count(amount: number, coins: number[]): number {
  const ways = new Array<number>(amount + 1).fill(0);
  ways[0] = 1;
  for (const c of coins) for (let a = c; a <= amount; a++) ways[a] = Math.min(LIMIT + 1, ways[a]! + ways[a - c]!);
  return ways[amount]!;
}

/** Random distinct coins; the amount is lowered until the answer fits into 32 bits. */
function make(g: Gen, n: number, maxCoin: number, amount: number): Input {
  const coins = g.distinctInts(Math.min(n, maxCoin), 1, maxCoin);
  while (amount > 0 && count(amount, coins) > LIMIT) amount = Math.floor(amount * 0.9);
  return { amount, coins };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { amount: 0, coins: [1] },
      { amount: 1, coins: [2] },
      { amount: 10, coins: [10] },
      { amount: 3, coins: [1, 2] },
      { amount: 10, coins: [3, 5, 7] },
      { amount: 11, coins: [5, 10] },
      { amount: 100, coins: [99, 1] },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.int(1, 4), 10, g.int(0, 30)));
    for (let r = 0; r < 4; r++) t.push(make(g, g.int(5, 60), 500, g.int(1000, MAX_AMOUNT)));
    t.push(make(g, MAX_COINS, MAX_COIN, MAX_AMOUNT));
    t.push({ amount: MAX_AMOUNT, coins: Array.from({ length: MAX_COINS }, (_, i) => 4701 + i) });
    t.push(make(g, 3, 40, MAX_AMOUNT));
    t.push({ amount: MAX_AMOUNT - 1, coins: Array.from({ length: MAX_COINS }, (_, i) => 2 * (i + 30)) });
    return t;
  },

  stress(g) {
    return make(g, g.int(1, 4), 8, g.int(0, 20));
  },

  scale(g, n) {
    return make(g, 50, 400, Math.max(1, Math.min(MAX_AMOUNT, n)));
  },

  validate({ amount, coins }) {
    const c = new Constraints().intRange(amount, 0, MAX_AMOUNT, 'amount').length(coins, 1, MAX_COINS, 'coins');
    for (const v of coins) c.intRange(v, 1, MAX_COIN, 'coins[i]');
    c.check(new Set(coins).size === coins.length, 'coin values must be distinct');
    c.check(count(amount, coins) <= LIMIT, 'the answer must fit into a signed 32-bit integer');
    return c.result();
  },
});
