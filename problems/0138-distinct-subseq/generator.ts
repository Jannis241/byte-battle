import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string; t: string };

const MAX = 1000;
const LIMIT = 2 ** 31 - 1;

/** The exact answer as a BigInt. */
function count(s: string, t: string): bigint {
  const ways = new Array<bigint>(t.length + 1).fill(0n);
  ways[0] = 1n;
  for (const ch of s) for (let j = t.length; j >= 1; j--) if (ch === t[j - 1]) ways[j]! += ways[j - 1]!;
  return ways[t.length]!;
}

/** t is a random subsequence of s (or random); t is shortened until the answer fits into 32 bits. */
function make(g: Gen, s: string, tLen: number, fromS: boolean): Input {
  let t: string;
  if (fromS) {
    const idx = g.distinctInts(Math.min(tLen, s.length), 0, s.length - 1).sort((a, b) => a - b);
    t = idx.map((i) => s[i]).join('');
  } else {
    t = g.string(tLen, 'abc');
  }
  while (t.length > 1 && count(s, t) > BigInt(LIMIT)) t = t.slice(0, Math.max(1, Math.floor(t.length * 0.8)));
  if (count(s, t) > BigInt(LIMIT)) t = s + 'a'; // fallback with answer 0
  return { s, t };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { s: 'a', t: 'a' },
      { s: 'a', t: 'b' },
      { s: 'aaa', t: 'a' },
      { s: 'aaa', t: 'aa' },
      { s: 'ab', t: 'ba' },
      { s: 'abcabc', t: 'abc' },
      { s: 'xyz', t: 'xyz' },
      { s: 'aabb', t: 'ab' },
    ];
    for (let r = 0; r < 12; r++) t.push(make(g, g.string(g.int(1, 10), 'ab'), g.int(1, 4), g.bool()));
    for (let r = 0; r < 4; r++) t.push(make(g, g.string(g.int(200, MAX), 'abc'), g.int(3, 30), g.bool(0.8)));
    t.push({ s: 'a'.repeat(MAX), t: 'a'.repeat(MAX) });
    t.push({ s: 'a'.repeat(MAX), t: 'a'.repeat(3) });
    t.push({ s: 'a'.repeat(MAX), t: 'a'.repeat(MAX - 3) });
    t.push(make(g, g.string(MAX, 'ab'), 600, true));
    t.push({ s: 'ab'.repeat(MAX / 2), t: 'b'.repeat(MAX / 2 - 3) + 'a' });
    return t;
  },

  stress(g) {
    return make(g, g.string(g.int(1, 10), 'ab'), g.int(1, 4), g.bool());
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n) * 3)));
    return { s: 'a'.repeat(len), t: 'a'.repeat(len) };
  },

  validate({ s, t }) {
    return new Constraints()
      .check(s.length >= 1 && s.length <= MAX && t.length >= 1 && t.length <= MAX, `1 <= s.length, t.length <= ${MAX}`)
      .check(/^[a-z]+$/.test(s + t), 'strings consist of lowercase letters')
      .check(count(s, t) <= BigInt(LIMIT), 'the answer must fit into a signed 32-bit integer')
      .result();
  },
});
