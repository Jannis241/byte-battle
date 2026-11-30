import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { s: string; p: string };

const MAX = 1000;

/** A pattern derived from s: runs become x*, letters become '.', and some '.*' are mixed in. */
function patternFor(g: Gen, s: string): string {
  const out: string[] = [];
  let i = 0;
  while (i < s.length) {
    const r = g.float();
    if (r < 0.25) {
      let j = i;
      while (j < s.length && s[j] === s[i]) j++;
      out.push(s[i]! + '*'); // the whole run
      i = j;
    } else if (r < 0.35) {
      out.push('.*');
      i += g.int(0, 3);
    } else {
      out.push(g.bool(0.2) ? '.' : s[i]!);
      i++;
    }
    if (g.bool(0.05)) out.push(g.pick(['a', 'b', 'c']) + '*'); // matches nothing here
  }
  return out.join('');
}

function randomPattern(g: Gen, len: number, alphabet: string): string {
  let p = '';
  while (p.length < len) p += g.pick([...alphabet, '.']) + (g.bool(0.4) ? '*' : '');
  return p.slice(0, len).replace(/^\*+/, '') || 'a';
}

function valid(p: string): boolean {
  return /^[a-z.*]+$/.test(p) && !/^\*/.test(p) && !/\*\*/.test(p);
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      ['a', 'a'], ['a', 'b'], ['a', '.'], ['a', 'a*'], ['a', 'b*'], ['ab', '.*c'], ['aaa', 'a*a'], ['aaa', 'ab*a*c*a'],
      ['mississippi', 'mis*is*p*.'], ['mississippi', 'mis*is*ip*.'], ['abc', 'a.c'], ['b', 'a*b*c*'], ['aa', 'a*'],
    ].map(([s, p]) => ({ s: s!, p: p! }));
    for (let r = 0; r < 12; r++) {
      const s = g.string(g.int(1, 8), 'ab');
      t.push({ s, p: g.bool() ? patternFor(g, s) : randomPattern(g, g.int(1, 8), 'ab') });
    }
    for (let r = 0; r < 4; r++) {
      const s = g.string(g.int(200, MAX), 'abc');
      const p = patternFor(g, s).slice(0, MAX).replace(/\*\*/g, '*');
      t.push({ s, p: r % 2 ? p : p.replace(/^(.*)[a-z](?!\*)/, '$1d') });
    }
    t.push({ s: 'a'.repeat(MAX), p: 'a*'.repeat(MAX / 2 - 1) + 'b' });
    t.push({ s: 'a'.repeat(MAX - 1) + 'b', p: '.*'.repeat(MAX / 2 - 1) + 'c' });
    t.push({ s: 'ab'.repeat(MAX / 2), p: '.*'.repeat(MAX / 4) + 'a*b*'.repeat(MAX / 8) });
    const s = g.string(MAX, 'ab');
    t.push({ s, p: patternFor(g, s).slice(0, MAX) });
    return t.map(({ s, p }) => ({ s, p: p.replace(/^\*+/, '') }));
  },

  stress(g) {
    const s = g.string(g.int(1, 7), 'ab');
    return { s, p: g.bool() ? patternFor(g, s) : randomPattern(g, g.int(1, 7), 'ab') };
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX, Math.round(Math.sqrt(n) * 3)));
    const s = g.string(len, 'ab');
    return { s, p: patternFor(g, s).slice(0, MAX) };
  },

  validate({ s, p }) {
    return new Constraints()
      .check(s.length >= 1 && s.length <= MAX && p.length >= 1 && p.length <= MAX, `1 <= s.length, p.length <= ${MAX}`)
      .check(/^[a-z]+$/.test(s), 's consists of lowercase letters')
      .check(valid(p), "p consists of letters, '.' and '*', and every '*' follows a letter or '.'")
      .result();
  },
});
