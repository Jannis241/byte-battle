import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string };

const MAX_LEN = 200_000;
const ALNUM = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
const OTHER = ' .,!?;:\'"-_()[]{}@#$%^&*+=/\\|<>~`';

/** Mirror the letters, then sprinkle punctuation and switch case at random. */
function phrase(g: Gen, half: number, mirror: boolean, noise: number): string {
  const left = g.string(half, 'abcdefghijklmnopqrstuvwxyz0123456789');
  let core = left + (g.bool() ? g.string(1, 'abcxyz019') : '') + [...left].reverse().join('');
  if (!mirror && core.length >= 2) {
    const i = g.int(0, core.length - 1);
    const j = core.length - 1 - i;
    if (i !== j) {
      const c = core[i] === 'q' ? 'r' : 'q';
      core = core.slice(0, i) + c + core.slice(i + 1);
    }
  }
  let out = '';
  for (const ch of core) {
    while (g.bool(noise)) out += g.pick([...OTHER]);
    out += g.bool() ? ch.toUpperCase() : ch;
  }
  if (out.length === 0) out = ' ';
  return out;
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { s: 'a' },
      { s: '.' },
      { s: 'aa' },
      { s: 'ab' },
      { s: 'Aa' },
      { s: '0P' },
      { s: 'a.' },
      { s: '.,a,.' },
      { s: 'ab_a' },
      { s: '1b1' },
      { s: 'Never odd or even.' },
      { s: 'Was it a car or a cat I saw?' },
      { s: 'Was it a car or a cat I sow?' },
      { s: '`l;`` 1o1 ??;l`' },
      { s: '!!!' },
    ];
    for (let r = 0; r < 10; r++) t.push({ s: phrase(g, g.int(0, 10), g.bool(), 0.3) });
    for (let r = 0; r < 4; r++) t.push({ s: phrase(g, g.int(500, 5000), g.bool(), 0.2) });
    t.push({ s: phrase(g, 66_000, true, 0.25).slice(0, MAX_LEN) });
    t.push({ s: phrase(g, 99_999, false, 0) });
    t.push({ s: ' '.repeat(MAX_LEN) });
    t.push({ s: 'x'.repeat(MAX_LEN) });
    return t.map((x) => ({ s: x.s.slice(0, MAX_LEN) }));
  },

  stress(g) {
    return { s: g.bool() ? phrase(g, g.int(0, 4), g.bool(), 0.3) : g.string(g.int(1, 8), 'aAb1 .') };
  },

  scale(g, n) {
    return { s: phrase(g, Math.max(0, Math.floor(n / 2.5)), true, 0.2).slice(0, Math.max(1, n)) };
  },

  validate({ s }) {
    const c = new Constraints().length(s, 1, MAX_LEN, 's');
    c.check(/^[\x20-\x7e]*$/.test(s), 's may only contain printable ASCII characters');
    return c.result();
  },
});
