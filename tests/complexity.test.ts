import { describe, expect, it } from 'vitest';
import { type ComplexityClass, COMPLEXITY_CLASSES, fitComplexity, planSizes } from '../src/core/complexity';

/** Deterministic noise in ±amount (relative). */
function noisy(seed: number, amount: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return 1 + ((s / 2147483648) * 2 - 1) * amount;
  };
}

function samples(label: ComplexityClass, sizes: number[], scale: number, overhead: number, noise = 0.05) {
  const f = COMPLEXITY_CLASSES.find((c) => c.label === label)!.f;
  const r = noisy(sizes.length * 7 + label.length, noise);
  return sizes.map((n) => ({ n, value: (scale * f(n) + overhead) * r() }));
}

describe('fitComplexity', () => {
  const big = planSizes(1_000, 200_000);

  it.each([
    ['O(n)', big, 20, 5_000],
    ['O(n log n)', big, 15, 5_000],
    ['O(n²)', planSizes(100, 5_000), 3, 5_000],
    ['O(n³)', planSizes(20, 400), 2, 5_000],
    ['O(2ⁿ)', planSizes(8, 20), 40, 2_000],
    ['O(n·2ⁿ)', planSizes(1, 18), 30, 2_000],
  ] as const)('recognizes %s', (label, sizes, scale, overhead) => {
    const e = fitComplexity(samples(label, [...sizes], scale, overhead), 2_000);
    expect(e.label).toBe(label);
    expect(e.confidence).not.toBe('low');
  });

  it('constant time, even with an overhead', () => {
    const e = fitComplexity(samples('O(1)', big, 0, 50_000), 2_000);
    expect(e.label).toBe('O(1)');
  });

  it('logarithmic time', () => {
    const e = fitComplexity(samples('O(log n)', planSizes(16, 1 << 20), 4_000, 1_000, 0.02), 2_000);
    expect(e.label).toBe('O(log n)');
  });

  it('values below the noise floor are reported as uncertain', () => {
    const e = fitComplexity(
      big.map((n) => ({ n, value: 300 + (n % 7) * 40 })),
      2_000,
    );
    expect(e.label).toBe('O(1)');
    expect(e.confidence).toBe('low');
  });

  it('needs at least four sizes', () => {
    expect(fitComplexity([{ n: 1, value: 1 }, { n: 2, value: 2 }], 1).label).toBeNull();
  });

  it('memory: linear extra space with bytes', () => {
    const e = fitComplexity(samples('O(n)', big, 8, 0, 0.01), 1024);
    expect(e.label).toBe('O(n)');
  });
});

describe('planSizes', () => {
  it('is geometric for large ranges and dense for small ones', () => {
    const s = planSizes(100, 100_000, 10);
    expect(s[0]).toBe(100);
    expect(s[s.length - 1]).toBe(100_000);
    expect(s).toHaveLength(10);
    expect(planSizes(3, 9, 10)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect(planSizes(1, 17, 10)).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 16, 17]);
  });
});
