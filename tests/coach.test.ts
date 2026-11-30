/**
 * The coach: complexity parsing, the static scan of solutions in all three languages and
 * the report built from it. The calibration test runs the scan over every reference and
 * brute-force solution in the repository.
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildCoachReport, commonMistakes, editorialApproaches, maxInputSize } from '../src/core/coach/coach';
import { compareCost, costLabel, parseComplexity } from '../src/core/coach/cost';
import { scanSolution } from '../src/core/coach/scan';
import { LANGS, LANG_EXT, type Lang } from '../src/core/lang';
import { listProblemDirs, loadProblem, type Problem } from '../src/core/problem';
import type { Signature } from '../src/core/signature';
import { REPO_ROOT } from './helpers';

const problems = listProblemDirs(path.join(REPO_ROOT, 'problems')).map(loadProblem);
const bySlug = (slug: string) => problems.find((p) => p.slug === slug)!;

function label(lang: Lang, code: string, sig: Signature): string {
  const r = scanSolution(lang, code, sig);
  return r.cost ? costLabel(r.cost) : 'none';
}

describe('parseComplexity', () => {
  it.each([
    ['O(1)', 'O(1)'],
    ['O(n)', 'O(n)'],
    ['O(n log n)', 'O(n log n)'],
    ['O(n²)', 'O(n²)'],
    ['O(n · m)', 'O(n²)'],
    ['O(N log k)', 'O(n log n)'],
    ['O(n + m)', 'O(n)'],
    ['O(log n)', 'O(log n)'],
    ['O(2ⁿ)', 'O(2ⁿ)'],
    ['O(m · n · 3ᴸ)', 'O(2ⁿ)'],
    ['O(L! · C)', 'O(2ⁿ)'],
    ['O(n · α(n))', 'O(n)'],
    ['O(1) per call', 'O(1)'],
    ['O(log n) per get, O(1) per set', 'O(log n)'],
    ['O(1) add, O(p) count', 'O(n)'],
  ])('%s', (text, expected) => {
    expect(costLabel(parseComplexity(text)!)).toBe(expected);
  });
});

describe('scanSolution', () => {
  const pairSum = bySlug('pair-sum').sig;
  it('nested loops are quadratic, a hash map is linear (Python)', () => {
    const brute = 'class Solution:\n    def pairSum(self, nums, target):\n        for i in range(len(nums)):\n            for j in range(i + 1, len(nums)):\n                if nums[i] + nums[j] == target:\n                    return [i, j]\n';
    const fast = 'class Solution:\n    def pairSum(self, nums, target):\n        seen = {}\n        for j, x in enumerate(nums):\n            if target - x in seen:\n                return [seen[target - x], j]\n            seen[x] = j\n';
    expect(label('python', brute, pairSum)).toBe('O(n²)');
    expect(label('python', fast, pairSum)).toBe('O(n)');
  });

  it('finds a linear search hidden inside a loop', () => {
    const code = 'class Solution:\n    def pairSum(self, nums, target):\n        for i, x in enumerate(nums):\n            if target - x in nums[i + 1:]:\n                return [i, nums.index(target - x, i + 1)]\n';
    const r = scanSolution('python', code, pairSum);
    expect(costLabel(r.cost!)).toBe('O(n²)');
    expect(r.features.hiddenLinear?.line).toBe(4);
  });

  it('Rust and C loops', () => {
    const rust = 'impl Solution {\n    pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        for i in 0..nums.len() {\n            for j in i + 1..nums.len() {\n                if nums[i] + nums[j] == target { return vec![i as i32, j as i32]; }\n            }\n        }\n        vec![]\n    }\n}\n';
    const c = 'int* pairSum(int* nums, int numsSize, int target, int* returnSize) {\n    for (int i = 0; i < numsSize; i++)\n        for (int j = i + 1; j < numsSize; j++)\n            if (nums[i] + nums[j] == target) { *returnSize = 2; return NULL; }\n    return NULL;\n}\n';
    expect(label('rust', rust, pairSum)).toBe('O(n²)');
    expect(label('c', c, pairSum)).toBe('O(n²)');
  });

  it('a monotonic stack and a sliding window are linear', () => {
    const warmer = bySlug('days-until-warmer').sig;
    const stack = 'class Solution:\n    def daysUntilWarmer(self, temps):\n        res = [0] * len(temps)\n        stack = []\n        for i, t in enumerate(temps):\n            while stack and temps[stack[-1]] < t:\n                j = stack.pop()\n                res[j] = i - j\n            stack.append(i)\n        return res\n';
    expect(label('python', stack, warmer)).toBe('O(n)');
    const run = bySlug('unique-run').sig;
    const window = 'class Solution:\n    def longestUniqueRun(self, s):\n        seen = set()\n        left = best = 0\n        for right, ch in enumerate(s):\n            while ch in seen:\n                seen.remove(s[left])\n                left += 1\n            seen.add(ch)\n            best = max(best, right - left + 1)\n        return best\n';
    expect(label('python', window, run)).toBe('O(n)');
  });

  it('binary search is logarithmic, plain recursion exponential, memoized recursion polynomial', () => {
    const search = bySlug('sorted-search').sig;
    const bs = 'class Solution:\n    def search(self, nums, target):\n        lo, hi = 0, len(nums) - 1\n        while lo <= hi:\n            mid = (lo + hi) // 2\n            if nums[mid] == target: return mid\n            if nums[mid] < target: lo = mid + 1\n            else: hi = mid - 1\n        return -1\n';
    expect(label('python', bs, search)).toBe('O(log n)');
    const stairs = bySlug('broken-stairs').sig;
    const slow = 'class Solution:\n    def countPaths(self, broken):\n        def go(i):\n            if i >= len(broken) - 1: return 1 if i == len(broken) - 1 else 0\n            if broken[i]: return 0\n            return go(i + 1) + go(i + 2)\n        return go(0)\n';
    expect(label('python', slow, stairs)).toBe('O(2ⁿ)');
    const memo = 'class Solution:\n    def countPaths(self, broken):\n        @cache\n        def go(i):\n            if i >= len(broken) - 1: return 1 if i == len(broken) - 1 else 0\n            if broken[i]: return 0\n            return go(i + 1) + go(i + 2)\n        return go(0)\n';
    expect(label('python', memo, stairs)).toBe('O(n)');
  });

  it('BFS over a graph is linear', () => {
    const sig = bySlug('network-groups').sig;
    const bfs = 'class Solution:\n    def countGroups(self, n, links):\n        adj = [[] for _ in range(n)]\n        for a, b in links:\n            adj[a].append(b)\n            adj[b].append(a)\n        seen = [False] * n\n        groups = 0\n        for s in range(n):\n            if seen[s]: continue\n            groups += 1\n            seen[s] = True\n            queue = deque([s])\n            while queue:\n                u = queue.popleft()\n                for v in adj[u]:\n                    if not seen[v]:\n                        seen[v] = True\n                        queue.append(v)\n        return groups\n';
    expect(label('python', bfs, sig)).toBe('O(n)');
  });
});

describe('calibration on all solutions', () => {
  const rows: { p: Problem; lang: Lang; code: string; brute: boolean }[] = [];
  for (const p of problems) {
    for (const lang of LANGS) {
      const file = path.join(p.dir, 'solutions', `optimal.${LANG_EXT[lang]}`);
      if (fs.existsSync(file)) rows.push({ p, lang, code: fs.readFileSync(file, 'utf8'), brute: false });
    }
    const brute = path.join(p.dir, 'solutions', 'brute.py');
    if (fs.existsSync(brute) && p.validation.bruteMustTle) rows.push({ p, lang: 'python', code: fs.readFileSync(brute, 'utf8'), brute: true });
  }

  it('reference solutions are rarely called too slow, brute-force solutions usually are', () => {
    const falseAlarms: string[] = [];
    let bruteSeen = 0;
    let bruteTotal = 0;
    for (const r of rows) {
      const target = parseComplexity(r.p.complexity?.time ?? '');
      if (!target) continue;
      const scan = scanSolution(r.lang, r.code, r.p.sig);
      if (!scan.cost) continue;
      if (r.brute) {
        bruteTotal++;
        if (compareCost(scan.cost, target) > 0) bruteSeen++;
        continue;
      }
      // a real alarm: a higher power of n (not just a log factor) without a parameter-dependent loop
      const strong = scan.cost.exp !== target.exp ? scan.cost.exp : !scan.cost.exp && scan.cost.poly > target.poly;
      if (strong && !scan.uncertain) falseAlarms.push(`${r.p.slug} (${r.lang}): ${costLabel(scan.cost)} vs ${r.p.complexity!.time}`);
    }
    expect(falseAlarms.length, falseAlarms.join('\n')).toBeLessThanOrEqual(4);
    expect(bruteSeen / bruteTotal).toBeGreaterThan(0.8);
  });

  it('every editorial lists its approaches with a time complexity and common mistakes', () => {
    for (const p of problems) {
      const approaches = editorialApproaches(p.editorial);
      expect(approaches.length, p.slug).toBeGreaterThan(0);
      expect(approaches.some((a) => a.cost !== null), p.slug).toBe(true);
      expect(commonMistakes(p.editorial).length, p.slug).toBeGreaterThan(0);
    }
  });
});

describe('buildCoachReport', () => {
  const p = bySlug('pair-sum');
  const problem = {
    sig: p.sig,
    tags: p.tags,
    description: p.description,
    editorial: p.editorial,
    hints: p.hints,
    ...(p.complexity ? { complexity: p.complexity } : {}),
    starter: { python: 'class Solution:\n    def pairSum(self, nums: List[int], target: int) -> List[int]:\n        pass\n', rust: '', c: '' },
  };
  const brute = 'class Solution:\n    def pairSum(self, nums, target):\n        for i in range(len(nums)):\n            for j in range(i + 1, len(nums)):\n                if nums[i] + nums[j] == target:\n                    return [i, j]\n';

  it('reads the input size from the constraints', () => {
    expect(maxInputSize(p.description)).toBe(100_000);
  });

  it('starter code: encourages a first version', () => {
    const r = buildCoachReport(problem, 'python', problem.starter.python);
    expect(r.state).toBe('starter');
  });

  it('a quadratic solution after a time limit: too slow, matched to the editorial, with a hash map question', () => {
    const r = buildCoachReport(problem, 'python', brute, { verdict: 'time_limit_exceeded' });
    expect(r.state).toBe('too-slow');
    expect(r.estimate?.label).toBe('O(n²)');
    expect(r.match?.index).toBe(1);
    expect(r.aim?.time).toBe('O(n)');
    expect(r.question).toMatch(/hash map|O\(1\)/);
    expect(r.points.some((pt) => /10¹⁰/.test(pt.text))).toBe(true);
  });

  it('a fast solution with a wrong answer: points to the details and the checklist', () => {
    const fast = 'class Solution:\n    def pairSum(self, nums, target):\n        seen = {}\n        for j, x in enumerate(nums):\n            seen[x] = j\n            if target - x in seen:\n                return [seen[target - x], j]\n';
    const r = buildCoachReport(problem, 'python', fast, { verdict: 'wrong_answer', failedCase: { input: [{ name: 'nums', value: '[3,3]' }, { name: 'target', value: '6' }], output: '[1,1]', expected: '[0,1]' } });
    expect(r.state).toBe('on-track');
    expect(r.points[0]!.title).toBe('Wrong answer');
    expect(r.checklist.length).toBeGreaterThan(0);
  });
});
