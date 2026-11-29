import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const OPEN = '([{<';
const CLOSE = ')]}>';
const ALL = OPEN + CLOSE;
const MAX_N = 100_000;

/** Random balanced string of even length n. */
function balanced(g: Gen, n: number, kinds = 4): string {
  const out: string[] = [];
  const stack: number[] = [];
  for (let pos = 0; pos < n; pos++) {
    const remaining = n - pos;
    const canOpen = stack.length < remaining - 1 || (stack.length === 0 && remaining >= 2);
    const mustClose = stack.length >= remaining;
    if (stack.length > 0 && (mustClose || !canOpen || g.bool())) {
      out.push(CLOSE[stack.pop()!]!);
    } else {
      const k = g.int(0, kinds - 1);
      stack.push(k);
      out.push(OPEN[k]!);
    }
  }
  return out.join('');
}

/** A small change that (usually) breaks the balance. */
function mutate(g: Gen, s: string): string {
  const a = s.split('');
  const i = g.int(0, a.length - 1);
  switch (g.int(0, 3)) {
    case 0: // change the kind of one bracket
      a[i] = (OPEN.includes(a[i]!) ? OPEN : CLOSE)[g.int(0, 3)]!;
      break;
    case 1: // swap neighbours
      if (a.length > 1) {
        const j = i === a.length - 1 ? i - 1 : i + 1;
        [a[i], a[j]] = [a[j]!, a[i]!];
      }
      break;
    case 2: // delete one character
      if (a.length > 1) a.splice(i, 1);
      break;
    default: // insert one character
      a.splice(i, 0, g.pick(ALL.split('')));
  }
  return a.join('');
}

export default defineGenerator<Input>({
  tests(g) {
    const fixed = ['(', ')', '()', ')(', '<>', '(]', '([)]', '{[<>]}', '<<>>>', '[[[]]', '{}{}{}', '([{<>}])', '>'];
    const t: Input[] = fixed.map((s) => ({ s }));
    for (let r = 0; r < 8; r++) t.push({ s: balanced(g, 2 * g.int(1, 20)) });
    for (let r = 0; r < 8; r++) t.push({ s: mutate(g, balanced(g, 2 * g.int(1, 20))) });
    for (let r = 0; r < 6; r++) t.push({ s: g.string(g.int(1, 40), ALL) });
    t.push({ s: balanced(g, 2000, 1) });
    t.push({ s: mutate(g, balanced(g, 5000)) });
    t.push({ s: balanced(g, MAX_N) });
    t.push({ s: mutate(g, balanced(g, MAX_N)) });
    t.push({ s: '('.repeat(MAX_N / 2) + ')'.repeat(MAX_N / 2) });
    t.push({ s: '('.repeat(MAX_N / 2) + ']' + ')'.repeat(MAX_N / 2 - 1) });
    t.push({ s: '<'.repeat(MAX_N - 1) });
    t.push({ s: '[]'.repeat(MAX_N / 2 - 1) + '[' });
    return t;
  },

  stress(g, i) {
    const n = g.int(1, 10);
    if (i % 3 === 0) return { s: g.string(n, ALL) };
    const b = balanced(g, 2 * g.int(1, 5));
    return { s: i % 3 === 1 ? b : mutate(g, b) };
  },

  scale(g, n) {
    return { s: balanced(g, Math.max(2, n - (n % 2))) };
  },

  validate({ s }) {
    return new Constraints()
      .length(s, 1, MAX_N, 's')
      .check(/^[()[\]{}<>]*$/.test(s), 's may only contain the characters ()[]{}<>')
      .result();
  },
});
