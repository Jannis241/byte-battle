/**
 * Deterministic random test generation.
 *
 * Every problem has a generator.ts that default-exports `defineGenerator({...})`.
 * The RNG is seeded from the problem slug, so `npm run gen-tests` always
 * produces identical tests (the validator checks this).
 */

import type { TestInput } from './signature';

/** sfc32 – small, fast, well-distributed 32-bit PRNG. Never change it: tests depend on its output. */
export class Rng {
  private a: number;
  private b: number;
  private c: number;
  private d: number;

  constructor(seed: number) {
    this.a = 0x9e3779b9;
    this.b = 0x243f6a88;
    this.c = 0xb7e15162;
    this.d = seed >>> 0;
    for (let i = 0; i < 16; i++) this.next32();
  }

  next32(): number {
    const t = (((this.a + this.b) | 0) + this.d) | 0;
    this.d = (this.d + 1) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Uniform float in [0, 1) with 53 bits of randomness. */
  float(): number {
    const hi = this.next32() >>> 5; // 27 bits
    const lo = this.next32() >>> 6; // 26 bits
    return (hi * 67108864 + lo) / 9007199254740992;
  }

  /** Uniform integer in [lo, hi] (inclusive). Range size up to 2^53. */
  int(lo: number, hi: number): number {
    if (!Number.isSafeInteger(lo) || !Number.isSafeInteger(hi) || lo > hi) {
      throw new Error(`invalid range [${lo}, ${hi}]`);
    }
    return lo + Math.floor(this.float() * (hi - lo + 1));
  }
}

export class Gen extends Rng {
  bool(pTrue = 0.5): boolean {
    return this.float() < pTrue;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new Error('pick from empty array');
    return items[this.int(0, items.length - 1)]!;
  }

  /** Fisher–Yates shuffle (returns a new array). */
  shuffle<T>(items: readonly T[]): T[] {
    const a = [...items];
    for (let i = a.length - 1; i > 0; i--) {
      const j = this.int(0, i);
      [a[i], a[j]] = [a[j]!, a[i]!];
    }
    return a;
  }

  array<T>(n: number, f: (i: number) => T): T[] {
    return Array.from({ length: n }, (_, i) => f(i));
  }

  ints(n: number, lo: number, hi: number): number[] {
    return this.array(n, () => this.int(lo, hi));
  }

  /** n distinct integers from [lo, hi] in random order. */
  distinctInts(n: number, lo: number, hi: number): number[] {
    const size = hi - lo + 1;
    if (n > size) throw new Error(`cannot pick ${n} distinct values from a range of ${size}`);
    const chosen = new Set<number>();
    if (n > size / 2) {
      const all = this.shuffle(Array.from({ length: size }, (_, i) => lo + i));
      return all.slice(0, n);
    }
    while (chosen.size < n) chosen.add(this.int(lo, hi));
    return this.shuffle([...chosen]);
  }

  string(n: number, alphabet: string): string {
    let s = '';
    for (let i = 0; i < n; i++) s += alphabet[this.int(0, alphabet.length - 1)];
    return s;
  }

  /**
   * Random binary tree with `n` nodes in level-order encoding (null = missing child,
   * no trailing nulls). Shapes: random, left/right chains, complete.
   */
  tree(n: number, value: (i: number) => number, shape: 'random' | 'left' | 'right' | 'complete' = 'random'): (number | null)[] {
    if (n === 0) return [];
    interface Node {
      v: number;
      l: Node | null;
      r: Node | null;
    }
    const nodes: Node[] = [{ v: value(0), l: null, r: null }];
    const root = nodes[0]!;
    if (shape === 'complete') {
      for (let i = 1; i < n; i++) {
        const node: Node = { v: value(i), l: null, r: null };
        const parent = nodes[Math.floor((i - 1) / 2)]!;
        if (i % 2 === 1) parent.l = node;
        else parent.r = node;
        nodes.push(node);
      }
    } else {
      const open: Node[] = [root]; // nodes with at least one free child slot
      for (let i = 1; i < n; i++) {
        const node: Node = { v: value(i), l: null, r: null };
        if (shape === 'left' || shape === 'right') {
          const last = nodes[nodes.length - 1]!;
          if (shape === 'left') last.l = node;
          else last.r = node;
        } else {
          const idx = this.int(0, open.length - 1);
          const parent = open[idx]!;
          const goLeft = parent.l === null && (parent.r !== null || this.bool());
          if (goLeft) parent.l = node;
          else parent.r = node;
          if (parent.l !== null && parent.r !== null) {
            open[idx] = open[open.length - 1]!;
            open.pop();
          }
          open.push(node);
        }
        nodes.push(node);
      }
    }
    const out: (number | null)[] = [];
    const queue: (Node | null)[] = [root];
    for (let i = 0; i < queue.length; i++) {
      const x = queue[i]!;
      if (x === null) {
        out.push(null);
        continue;
      }
      out.push(x.v);
      queue.push(x.l, x.r);
    }
    while (out.length > 0 && out[out.length - 1] === null) out.pop();
    return out;
  }
}

/** FNV-1a hash of a string, used to seed the generator of each problem. */
export function seedFromString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export interface ProblemGenerator<I extends TestInput = TestInput> {
  /** Hidden test cases: edge cases first, then random and large ones. */
  tests(g: Gen): I[];
  /** One small random input for differential testing against the brute-force solution. */
  stress(g: Gen, index: number): I;
  /** An input of size about `n` (complexity analysis). */
  scale?(g: Gen, n: number): I;
  /** Constraint check. Returns null when valid, otherwise a human-readable message. */
  validate(input: I): string | null;
}

export function defineGenerator<I extends TestInput>(g: ProblemGenerator<I>): ProblemGenerator<I> {
  return g;
}

/** Collects the first failed constraint. */
export class Constraints {
  private error: string | null = null;

  check(ok: boolean, message: string): this {
    if (!ok && this.error === null) this.error = message;
    return this;
  }

  intRange(x: unknown, lo: number, hi: number, name: string): this {
    return this.check(typeof x === 'number' && Number.isInteger(x) && x >= lo && x <= hi, `${name} must be between ${lo} and ${hi}`);
  }

  length(a: { length: number }, lo: number, hi: number, name: string): this {
    return this.check(a.length >= lo && a.length <= hi, `${name} must have length between ${lo} and ${hi}`);
  }

  result(): string | null {
    return this.error;
  }
}
