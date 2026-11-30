import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_N = 100_000;

/** A balanced bracket string with some characters turned into jokers and extra jokers inserted. */
function balancedWithJokers(g: Gen, pairs: number, jokerShare: number, extra: number): string {
  const out: string[] = [];
  let open = 0;
  let left = pairs;
  while (left > 0 || open > 0) {
    if (left > 0 && (open === 0 || g.bool())) {
      out.push('(');
      open++;
      left--;
    } else {
      out.push(')');
      open--;
    }
  }
  for (let i = 0; i < out.length; i++) if (g.bool(jokerShare)) out[i] = '*';
  for (let e = 0; e < extra; e++) out.splice(g.int(0, out.length), 0, '*');
  return out.join('');
}

/** Flip one character so that the string probably becomes impossible. */
function spoil(g: Gen, s: string): string {
  const i = g.int(0, s.length - 1);
  return s.slice(0, i) + g.pick(['(', ')']) + s.slice(i + 1);
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['*', '(', ')', '()', ')(', '(*', '*)', '(*)', '(*))', '*)(', '((*', '(((**', '**((', '(*)*)', ')*', '*(**)*'].map((s) => ({ s }));
    for (let r = 0; r < 12; r++) t.push({ s: g.string(g.int(1, 12), '()*') });
    for (let r = 0; r < 6; r++) {
      const s = balancedWithJokers(g, g.int(1, 10), 0.3, g.int(0, 3));
      t.push({ s: g.bool() ? s : spoil(g, s) });
    }
    for (let r = 0; r < 4; r++) {
      const s = balancedWithJokers(g, g.int(500, 8000), 0.3, g.int(0, 50));
      t.push({ s: r % 2 ? s : spoil(g, s) });
    }
    t.push({ s: '*'.repeat(MAX_N) });
    t.push({ s: '('.repeat(MAX_N / 2) + '*'.repeat(MAX_N / 2) });
    t.push({ s: '('.repeat(MAX_N / 2 + 1) + '*'.repeat(MAX_N / 2 - 1) });
    t.push({ s: '*'.repeat(MAX_N / 2 - 1) + ')'.repeat(MAX_N / 2 + 1) });
    t.push({ s: balancedWithJokers(g, MAX_N / 2 - 100, 0.5, 200) });
    return t;
  },

  stress(g) {
    return { s: g.string(g.int(1, 10), '()*') };
  },

  scale(g, n) {
    return { s: '*'.repeat(Math.max(1, Math.min(MAX_N, n))) };
  },

  validate({ s }) {
    return new Constraints().check(s.length >= 1 && s.length <= MAX_N, `1 <= s.length <= ${MAX_N}`).check(/^[()*]+$/.test(s), "s may contain only '(', ')' and '*'").result();
  },
});
