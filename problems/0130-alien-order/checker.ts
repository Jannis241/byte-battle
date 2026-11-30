import type { Checker } from '../../src/core/compare';

/**
 * Several alphabets can be correct. The expected answer (from the reference
 * solution) tells whether one exists at all: it is "" exactly when the list
 * contradicts itself.
 */
const check: Checker = (input, output, expected) => {
  const { words } = input as { words: string[] };
  const order = output as string;
  if (expected === '') {
    return order === '' ? true : 'No alphabet is consistent with the list, so the answer must be "".';
  }
  const letters = new Set(words.join(''));
  const position = new Map<string, number>();
  for (let i = 0; i < order.length; i++) {
    const ch = order[i]!;
    if (!letters.has(ch)) return `'${ch}' does not appear in the words.`;
    if (position.has(ch)) return `'${ch}' appears more than once.`;
    position.set(ch, i);
  }
  for (const ch of letters) if (!position.has(ch)) return `The letter '${ch}' is missing.`;
  for (let w = 0; w + 1 < words.length; w++) {
    const a = words[w]!, b = words[w + 1]!;
    for (let i = 0; i < Math.min(a.length, b.length); i++) {
      if (a[i] !== b[i]) {
        if (position.get(a[i]!)! > position.get(b[i]!)!) return `"${a}" comes before "${b}", so '${a[i]}' must come before '${b[i]}'.`;
        break;
      }
    }
  }
  return true;
};

export default check;
