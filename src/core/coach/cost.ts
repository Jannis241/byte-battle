/**
 * Time complexity as the coach reasons about it: a power of n, a number of log factors,
 * or exponential. Small, comparable and printable.
 */

export interface Cost {
  poly: number;
  logs: number;
  exp: boolean;
}

export const O1: Cost = { poly: 0, logs: 0, exp: false };
export const ON: Cost = { poly: 1, logs: 0, exp: false };
export const OLOG: Cost = { poly: 0, logs: 1, exp: false };
export const ONLOGN: Cost = { poly: 1, logs: 1, exp: false };
export const OEXP: Cost = { poly: 0, logs: 0, exp: true };

export function polyCost(poly: number): Cost {
  return { poly, logs: 0, exp: false };
}

/** Doing `b` once for each step of `a`. */
export function mulCost(a: Cost, b: Cost): Cost {
  return { poly: a.poly + b.poly, logs: a.logs + b.logs, exp: a.exp || b.exp };
}

/** Negative if a grows slower than b, 0 if equal, positive if faster. */
export function compareCost(a: Cost, b: Cost): number {
  if (a.exp !== b.exp) return a.exp ? 1 : -1;
  if (a.exp) return 0;
  if (a.poly !== b.poly) return a.poly - b.poly;
  return a.logs - b.logs;
}

export function maxCost(a: Cost, b: Cost): Cost {
  return compareCost(a, b) >= 0 ? a : b;
}

const SUP = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

function superscript(k: number): string {
  return String(k)
    .split('')
    .map((d) => SUP[Number(d)] ?? d)
    .join('');
}

export function costLabel(c: Cost): string {
  if (c.exp) return 'O(2ⁿ)';
  const n = c.poly === 0 ? '' : c.poly === 1 ? 'n' : `n${superscript(c.poly)}`;
  const l = c.logs === 0 ? '' : c.logs === 1 ? 'log n' : `log${superscript(c.logs)} n`;
  if (!n && !l) return 'O(1)';
  return `O(${[n, l].filter(Boolean).join(' ')})`;
}

const SUPER_DIGITS: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

/**
 * Reads complexities as written in the problems and editorials: "O(n)", "O(n · m)",
 * "O(N log k)", "O(n²)", "O(2ⁿ · n)", "O(L! · C)", "O(1) per call". Every size variable
 * (n, m, k, amount, C, …) counts as one factor of n.
 */
export function parseComplexity(text: string): Cost | null {
  let result: Cost | null = null;
  let from = 0;
  for (;;) {
    const start = text.indexOf('O(', from);
    if (start < 0) return result;
    const one = parseOne(text, start);
    if (!one) return result;
    result = result === null || compareCost(one.cost, result) > 0 ? one.cost : result;
    from = one.end;
  }
}

/** Superscript letters (2ⁿ, 3ᴸ, 2ᵗ) mean an exponent that grows with the input. */
const SUPER_LETTER = /[\u1D2C-\u1D6A\u2071\u207F\u02B0-\u02B8\u02E1-\u02E4]/;

function parseOne(text: string, start: number): { cost: Cost; end: number } | null {
  let depth = 0;
  let end = -1;
  for (let i = start + 1; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) {
      end = i;
      break;
    }
  }
  if (end < 0) return null;
  const inner = text.slice(start + 2, end).replace(/α\s*\([^)]*\)|alpha\s*\([^)]*\)/g, '1');
  if (/!|\^\s*[a-zA-Z(]|[a-zA-Z)]\s*\^\s*\(|exponential/.test(inner) || SUPER_LETTER.test(inner)) return { cost: { ...OEXP }, end };
  let logs = 0;
  const withoutLogs = inner.replace(/log\s*([²³])?\s*\(?\s*[A-Za-z0-9_]*\s*\)?/g, (_m, sup: string | undefined) => {
    logs += sup ? Number(SUPER_DIGITS[sup]) : 1;
    return ' ';
  });
  let poly = 0;
  for (const term of withoutLogs.split('+')) {
    let degree = 0;
    const re = /([A-Za-z_][A-Za-z0-9_]*)\s*(?:([²³⁴])|\^\s*(\d+))?/g;
    for (let m = re.exec(term); m; m = re.exec(term)) {
      if (/^(per|call|calls|amortized|each|the)$/i.test(m[1]!)) continue;
      degree += m[2] ? Number(SUPER_DIGITS[m[2]]) : m[3] ? Number(m[3]) : 1;
    }
    poly = Math.max(poly, degree);
  }
  return { cost: { poly, logs, exp: false }, end: end + 1 };
}
