import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { source: string; target: string };

const MAX_LEN = 1000;
const LOWER = 'abcdefghijklmnopqrstuvwxyz';

/** target = source with some random edits, so the answer is interesting. */
function edited(g: Gen, source: string, edits: number, alphabet: string): Input {
  let t = source;
  for (let i = 0; i < edits; i++) {
    const pos = g.int(0, t.length);
    const kind = t.length === 0 ? 0 : g.int(0, 2);
    if (kind === 0) t = t.slice(0, pos) + g.string(1, alphabet) + t.slice(pos);
    else if (kind === 1) t = t.slice(0, Math.min(pos, t.length - 1)) + t.slice(Math.min(pos, t.length - 1) + 1);
    else t = t.slice(0, Math.min(pos, t.length - 1)) + g.string(1, alphabet) + t.slice(Math.min(pos, t.length - 1) + 1);
  }
  return { source, target: t.slice(0, MAX_LEN) };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { source: '', target: '' },
      { source: 'a', target: '' },
      { source: '', target: 'a' },
      { source: 'a', target: 'a' },
      { source: 'a', target: 'b' },
      { source: 'ab', target: 'ba' },
      { source: 'abc', target: 'abc' },
      { source: 'horse', target: 'ros' },
      { source: 'intention', target: 'execution' },
      { source: 'kitten', target: 'sitting' },
      { source: 'aaaa', target: 'aaaaaaaa' },
      { source: 'abcdef', target: 'azced' },
    ];
    for (let r = 0; r < 10; r++) t.push({ source: g.string(g.int(0, 12), 'abc'), target: g.string(g.int(0, 12), 'abc') });
    for (let r = 0; r < 4; r++) t.push(edited(g, g.string(g.int(100, 600), LOWER), g.int(5, 80), LOWER));
    t.push({ source: 'a'.repeat(MAX_LEN), target: 'b'.repeat(MAX_LEN) });
    t.push({ source: 'a'.repeat(MAX_LEN), target: '' });
    t.push({ source: g.string(MAX_LEN, LOWER), target: g.string(MAX_LEN, LOWER) });
    t.push(edited(g, g.string(MAX_LEN, 'ab'), 150, 'ab'));
    t.push(edited(g, g.string(MAX_LEN, LOWER), 400, LOWER));
    return t;
  },

  stress(g) {
    return { source: g.string(g.int(0, 5), 'ab'), target: g.string(g.int(0, 5), 'ab') };
  },

  scale(g, n) {
    const len = Math.max(1, Math.min(MAX_LEN, n));
    return { source: g.string(len, LOWER), target: g.string(len, LOWER) };
  },

  validate({ source, target }) {
    const c = new Constraints().length(source, 0, MAX_LEN, 'source').length(target, 0, MAX_LEN, 'target');
    c.check(/^[a-z]*$/.test(source) && /^[a-z]*$/.test(target), 'only lowercase English letters are allowed');
    return c.result();
  },
});
