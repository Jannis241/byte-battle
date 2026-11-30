import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { tickets: string[][] };

const MAX_M = 10_000;
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function airports(g: Gen, count: number): string[] {
  const set = new Set<string>(['HUB']);
  while (set.size < count) set.add(g.string(3, UPPER));
  return [...set];
}

/** A random walk from HUB: its flights always form a valid trip. */
function walk(g: Gen, m: number, codes: string[]): Input {
  const tickets: string[][] = [];
  let at = 'HUB';
  for (let i = 0; i < m; i++) {
    let to = g.pick(codes);
    while (to === at) to = g.pick(codes);
    tickets.push([at, to]);
    at = to;
  }
  return { tickets: g.shuffle(tickets) };
}

/** A path HUB → … that passes through many dead-end-looking side loops. */
function trap(g: Gen, loops: number): Input {
  const tickets: string[][] = [];
  const codes = airports(g, loops + 2);
  for (let i = 1; i <= loops; i++) {
    // HUB → codes[i] → HUB is a loop; AAA is the final dead end, alphabetically tempting from HUB
    tickets.push(['HUB', codes[i]!], [codes[i]!, 'HUB']);
  }
  tickets.push(['HUB', 'AAA']);
  return { tickets: g.shuffle(tickets) };
}

function hasTrip(tickets: string[][]): boolean {
  const balance = new Map<string, number>();
  const out = new Map<string, string[]>();
  for (const [a, b] of tickets) {
    balance.set(a!, (balance.get(a!) ?? 0) + 1);
    balance.set(b!, (balance.get(b!) ?? 0) - 1);
    out.set(a!, [...(out.get(a!) ?? []), b!]);
  }
  // Euler path from HUB: HUB has one more outgoing than incoming ticket (or all are balanced)
  for (const [airport, d] of balance) {
    if (airport === 'HUB' ? d !== 0 && d !== 1 : d !== 0 && d !== -1) return false;
  }
  const seen = new Set(['HUB']);
  const stack = ['HUB'];
  while (stack.length) for (const b of out.get(stack.pop()!) ?? []) if (!seen.has(b)) seen.add(b), stack.push(b);
  return tickets.every(([a]) => seen.has(a!));
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      [['HUB', 'AAA']],
      [['HUB', 'ZZZ'], ['ZZZ', 'HUB']],
      [['HUB', 'BBB'], ['HUB', 'AAA'], ['AAA', 'HUB']],
      [['HUB', 'AAA'], ['HUB', 'BBB'], ['BBB', 'HUB']],
      [['HUB', 'XYZ'], ['XYZ', 'HUB'], ['HUB', 'XYZ'], ['XYZ', 'HUB']],
      [['HUB', 'MAD'], ['MAD', 'ATH'], ['ATH', 'HUB'], ['HUB', 'ATH'], ['ATH', 'MAD']],
    ].map((tickets) => ({ tickets }));
    for (let r = 0; r < 12; r++) t.push(walk(g, g.int(1, 10), airports(g, g.int(2, 4))));
    for (let r = 0; r < 4; r++) t.push(walk(g, g.int(500, 3000), airports(g, g.int(3, 200))));
    t.push(trap(g, 20));
    t.push(walk(g, MAX_M, airports(g, 3)));
    t.push(walk(g, MAX_M, airports(g, 1000)));
    t.push(trap(g, MAX_M / 2 - 1));
    return t;
  },

  stress(g) {
    return walk(g, g.int(1, 7), airports(g, g.int(2, 4)));
  },

  scale(g, n) {
    return walk(g, Math.max(1, Math.min(MAX_M, n)), airports(g, 50));
  },

  validate({ tickets }) {
    const c = new Constraints().length(tickets, 1, MAX_M, 'tickets');
    for (const tk of tickets) {
      c.check(tk.length === 2 && tk.every((s) => /^[A-Z]{3}$/.test(s)), 'every ticket is [from, to] with 3-letter codes');
      c.check(tk[0] !== tk[1], 'from != to');
    }
    c.check(hasTrip(tickets), 'the tickets must form a trip that starts at HUB and uses every ticket');
    return c.result();
  },
});
