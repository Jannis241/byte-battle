import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_N = 100_000;
const ABC = 'abcdefghijklmnopqrstuvwxyz';

/** Blocks over disjoint alphabets, sometimes glued together by a letter that reappears later. */
function blocks(g: Gen, n: number, k: number): string {
  const letters = g.shuffle([...ABC]);
  const per = Math.max(1, Math.floor(26 / k));
  const parts: string[] = [];
  let left = n;
  for (let b = 0; b < k && left > 0; b++) {
    const alphabet = letters.slice(b * per, (b + 1) * per).join('') || letters[b % 26]!;
    const len = b === k - 1 ? left : Math.max(1, Math.min(left, g.int(1, Math.ceil((2 * n) / k))));
    parts.push(g.string(len, alphabet));
    left -= len;
  }
  return parts.join('');
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['a', 'aa', 'ab', 'aba', 'abab', 'abcabc', 'abcd', 'aabbccdd', 'abacdcbefegf', 'qwertyq', 'zyxxyz'].map((s) => ({ s }));
    for (let r = 0; r < 10; r++) t.push({ s: g.string(g.int(1, 12), 'abcde') });
    for (let r = 0; r < 6; r++) t.push({ s: blocks(g, g.int(5, 40), g.int(1, 8)) });
    for (let r = 0; r < 3; r++) t.push({ s: blocks(g, g.int(1000, 20_000), g.int(1, 26)) });
    t.push({ s: g.string(MAX_N, ABC) });
    t.push({ s: blocks(g, MAX_N, 26) });
    t.push({ s: blocks(g, MAX_N, 5) });
    t.push({ s: 'a'.repeat(MAX_N / 2 - 1) + 'b' + 'a'.repeat(MAX_N / 2) });
    return t;
  },

  stress(g) {
    return { s: g.bool() ? g.string(g.int(1, 10), 'abcd') : blocks(g, g.int(1, 12), g.int(1, 5)) };
  },

  scale(g, n) {
    return { s: blocks(g, Math.max(26, Math.min(MAX_N, n)), 26) };
  },

  validate({ s }) {
    return new Constraints().check(s.length >= 1 && s.length <= MAX_N, `1 <= s.length <= ${MAX_N}`).check(/^[a-z]+$/.test(s), 's must consist of lowercase letters').result();
  },
});
