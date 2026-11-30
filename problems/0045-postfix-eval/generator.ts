import { Constraints, type Gen, defineGenerator } from '../../src/core/gen';

type Input = { tokens: string[] };

const MAX_TOKENS = 10_000;
const MIN = -(2 ** 31);
const MAX = 2 ** 31 - 1;
const OPS = ['+', '-', '*', '/'] as const;

function apply(op: string, a: number, b: number): number | null {
  let r: number;
  if (op === '+') r = a + b;
  else if (op === '-') r = a - b;
  else if (op === '*') r = a * b;
  else {
    if (b === 0) return null;
    r = Math.trunc(a / b);
  }
  return r >= MIN && r <= MAX ? r : null;
}

/** Random valid expression: push numbers or combine the top two values with an operator that keeps 32 bits. */
function expression(g: Gen, numbers: number, lo = -200, hi = 200): Input {
  const tokens: string[] = [];
  const stack: number[] = [];
  let pushed = 0;
  while (pushed < numbers || stack.length > 1) {
    const canPush = pushed < numbers;
    if (stack.length >= 2 && (!canPush || g.bool(0.45))) {
      const b = stack[stack.length - 1]!;
      const a = stack[stack.length - 2]!;
      const ops = g.shuffle([...OPS]);
      // a + b or a - b always fits: one of them keeps the magnitude within 32 bits
      const op = ops.find((o) => apply(o, a, b) !== null)!;
      stack.splice(stack.length - 2, 2, apply(op, a, b)!);
      tokens.push(op);
      continue;
    }
    const v = g.int(lo, hi);
    stack.push(v);
    tokens.push(String(v));
    pushed++;
  }
  return { tokens };
}

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = [
      { tokens: ['0'] },
      { tokens: ['-200'] },
      { tokens: ['1', '2', '-'] },
      { tokens: ['2', '1', '-'] },
      { tokens: ['-7', '2', '/'] },
      { tokens: ['7', '-2', '/'] },
      { tokens: ['-7', '-2', '/'] },
      { tokens: ['1', '3', '/'] },
      { tokens: ['4', '13', '5', '/', '+'] },
      { tokens: ['10', '6', '9', '3', '+', '-11', '*', '/', '*', '17', '+', '5', '+'] },
      { tokens: ['200', '200', '*', '200', '*', '200', '*', '-1', '*'] },
    ];
    for (let r = 0; r < 12; r++) t.push(expression(g, g.int(1, 12), -9, 9));
    for (let r = 0; r < 4; r++) t.push(expression(g, g.int(200, 2000)));
    t.push(expression(g, MAX_TOKENS / 2));
    t.push({ tokens: [...Array.from({ length: 5000 }, () => '1'), ...Array.from({ length: 4999 }, () => '+')] });
    t.push({ tokens: ['0', ...Array.from({ length: 4999 }, (_, i) => [String((i % 200) + 1), i % 2 ? '-' : '+']).flat()] });
    return t;
  },

  stress(g) {
    return expression(g, g.int(1, 6), -9, 9);
  },

  scale(g, n) {
    return expression(g, Math.max(1, Math.min(MAX_TOKENS / 2, Math.floor(n / 2))));
  },

  validate({ tokens }) {
    const c = new Constraints().length(tokens, 1, MAX_TOKENS, 'tokens');
    const stack: number[] = [];
    for (const tok of tokens) {
      if ((OPS as readonly string[]).includes(tok)) {
        if (stack.length < 2) return 'the expression is not valid postfix';
        const b = stack.pop()!;
        const a = stack.pop()!;
        const r = apply(tok, a, b);
        if (r === null) return 'an intermediate result does not fit into 32 bits, or a division by zero';
        stack.push(r);
      } else {
        c.check(/^-?\d+$/.test(tok), `invalid token "${tok}"`);
        const v = Number(tok);
        c.intRange(v, -200, 200, 'numbers');
        stack.push(v);
      }
    }
    c.check(stack.length === 1, 'the expression is not valid postfix');
    return c.result();
  },
});
