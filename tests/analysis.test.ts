/**
 * Complexity analysis with real runs: memory measurement in all three harnesses,
 * size probing, and telling a linear from a quadratic solution.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { analyzeComplexity, scaleInputs } from '../src/core/analysis';
import { loadGenerator, loadProblem } from '../src/core/problem';
import { executeSolution } from '../src/core/runner';
import { buildFunctionSignature } from '../src/core/signature';
import { localDay, streaks } from '../src/main/insights';
import { BB_RUN, CACHE_DIR, REPO_ROOT, toolchains } from './helpers';

const PAIR_SUM = path.join(REPO_ROOT, 'problems', '0001-pair-sum');
const ALL_SUBSETS = path.join(REPO_ROOT, 'problems', '0014-all-subsets');

describe('streaks', () => {
  const day = (offset: number) => localDay(new Date(2026, 10, 30 + offset, 12).getTime());
  it('counts consecutive active days ending today or yesterday', () => {
    const today = day(0);
    expect(streaks(new Set([day(0), day(-1), day(-2), day(-5)]), today)).toEqual({ current: 3, longest: 3 });
    expect(streaks(new Set([day(-1), day(-2)]), today)).toEqual({ current: 2, longest: 2 });
    expect(streaks(new Set([day(-2), day(-3), day(-4), day(-5)]), today)).toEqual({ current: 0, longest: 4 });
    expect(streaks(new Set(), today)).toEqual({ current: 0, longest: 0 });
  });

  it('crosses month and year boundaries', () => {
    const days = new Set(['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
    expect(streaks(days, '2027-01-02')).toEqual({ current: 4, longest: 4 });
    expect(streaks(new Set(['2028-02-28', '2028-02-29', '2028-03-01']), '2028-03-01').current).toBe(3);
  });
});

describe('memory measurement', () => {
  const sig = buildFunctionSignature({ name: 'build', params: [{ name: 'n', type: 'int' }], returns: 'int' });
  const code = {
    python: 'class Solution:\n    def build(self, n: int) -> int:\n        a = [i for i in range(n)]\n        return len(a)\n',
    rust: 'impl Solution {\n    pub fn build(n: i32) -> i32 {\n        let a: Vec<i64> = (0..n as i64).collect();\n        a.len() as i32\n    }\n}\n',
    c: 'int build(int n) {\n    long long *a = malloc(sizeof(long long) * n);\n    for (int i = 0; i < n; i++) a[i] = i;\n    int r = n;\n    free(a);\n    return r;\n}\n',
  };

  it.each(['python', 'rust', 'c'] as const)('%s reports the extra heap memory of the call', async (lang) => {
    const r = await executeSolution({
      sig,
      lang,
      code: code[lang],
      inputs: [{ n: 1000 }, { n: 100_000 }],
      timeLimitMs: 10_000,
      memoryLimitMb: 512,
      toolchains,
      cacheDir: CACHE_DIR,
      bbRun: BB_RUN,
      measure: 'memory',
    });
    expect(r.kind).toBe('ran');
    const [small, big] = r.outputs.map((o) => o.timeNs);
    // 100,000 elements of at least 8 bytes each (Python ints and list slots take more)
    expect(big).toBeGreaterThan(700_000);
    expect(big! / small!).toBeGreaterThan(30);
    expect(r.outputs.map((o) => o.text)).toEqual(['1000', '100000']);
  });
});

describe('complexity analysis', () => {
  it('finds the sizes of a generator that clamps n', async () => {
    const p = loadProblem(ALL_SUBSETS);
    const sizes = scaleInputs(p, await loadGenerator(ALL_SUBSETS))!.map((x) => x.n);
    expect(sizes[sizes.length - 1]).toBe(10);
  });

  it('tells a linear from a quadratic solution', { timeout: 180_000 }, async () => {
    const problem = loadProblem(PAIR_SUM);
    const gen = await loadGenerator(PAIR_SUM);
    const base = { problem, gen, lang: 'python' as const, toolchains, cacheDir: CACHE_DIR, bbRun: BB_RUN };
    const fast = await analyzeComplexity({ ...base, code: fs.readFileSync(path.join(PAIR_SUM, 'solutions', 'optimal.py'), 'utf8') });
    if ('error' in fast) throw new Error(fast.error);
    expect(['O(n)', 'O(n log n)']).toContain(fast.time.estimate.label);
    expect(fast.memory?.estimate.label).toBe('O(n)');

    const slow = await analyzeComplexity({
      ...base,
      code: fs.readFileSync(path.join(PAIR_SUM, 'solutions', 'brute.py'), 'utf8'),
      budgetMs: 8_000,
    });
    if ('error' in slow) throw new Error(slow.error);
    // cache effects on busy machines can make quadratic code look slightly super-quadratic
    expect(['O(n²)', 'O(n² log n)']).toContain(slow.time.estimate.label);
    expect(slow.memory?.estimate.label).toBe('O(1)');
  });
});
