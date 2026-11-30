/**
 * Debugger sessions with real runs: Python (built-in tracer) everywhere, Rust and C
 * where lldb-dap is installed.
 */

import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { Lang } from '../src/core/lang';
import type { Store } from '../src/main/db';
import { findLldbDap } from '../src/main/debug/find';
import { DebugManager } from '../src/main/debug/manager';
import { Judge } from '../src/main/judge';
import { ProblemStore } from '../src/main/problems';
import type { DebugEvent } from '../src/shared/api';
import { BB_RUN, CACHE_DIR, REPO_ROOT, toolchains } from './helpers';

const problems = new ProblemStore(path.join(REPO_ROOT, 'problems'));
const judge = new Judge({ problems, store: {} as Store, toolchains: async () => toolchains, cacheDir: CACHE_DIR, bbRun: BB_RUN });

function session() {
  const events: DebugEvent[] = [];
  const waiters: (() => void)[] = [];
  const manager = new DebugManager({
    problems,
    judge,
    toolchains: async () => toolchains,
    cacheDir: CACHE_DIR,
    extraToolDirs: () => [],
    emit: (e) => {
      events.push(e);
      for (const w of waiters.splice(0)) w();
    },
  });
  const next = <T extends DebugEvent['type']>(type: T, timeoutMs = 60_000) =>
    new Promise<Extract<DebugEvent, { type: T }>>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`no ${type} event; got ${events.map((e) => e.type).join(', ')}`)), timeoutMs);
      const check = () => {
        const i = events.findIndex((e) => e.type === type);
        if (i >= 0) {
          clearTimeout(timer);
          resolve(events.splice(i, 1)[0] as Extract<DebugEvent, { type: T }>);
        } else waiters.push(check);
      };
      check();
    });
  return { manager, events, next };
}

let current: DebugManager | null = null;
afterEach(() => current?.stop());

const SOLUTION_FILE: Record<Lang, string> = { python: 'optimal.py', rust: 'optimal.rs', c: 'optimal.c' };
/** A line inside the loop of the reference solution of pair-sum. */
const LOOP_LINE: Record<Lang, RegExp> = { python: /i = seen\.get\(target - x\)/, rust: /if let Some\(&i\) = seen\.get/, c: /while \(lo < hi\)/ };

// The LLVM preinstalled on Windows CI machines ships an lldb-dap that cannot start a session
// (missing Python runtime); Windows needs an explicit opt-in.
const hasLldb = findLldbDap() !== null && (process.platform !== 'win32' || !!process.env.BB_TEST_LLDB);

describe.each(['python', 'rust', 'c'] as const)('%s', (lang) => {
  it.skipIf(lang !== 'python' && !hasLldb)(
    'stops at a breakpoint, shows variables, steps and finishes with the result',
    { timeout: 120_000 },
    async () => {
      const code = fs.readFileSync(path.join(REPO_ROOT, 'problems', '0001-pair-sum', 'solutions', SOLUTION_FILE[lang]), 'utf8');
      const line = code.split('\n').findIndex((l) => LOOP_LINE[lang].test(l)) + 1;
      expect(line).toBeGreaterThan(0);
      const s = session();
      current = s.manager;
      const started = await s.manager.start({ slug: 'pair-sum', lang, code, input: { nums: [4, 9, 1, 7], target: 8 }, breakpoints: [line] });
      expect(started).toEqual({ ok: true });

      const stop = await s.next('stopped');
      expect(stop.reason).toBe('breakpoint');
      expect(stop.frames[0]!.line).toBe(line);
      expect(stop.frames[0]!.name).toMatch(/pair_?[sS]um/);

      const locals = await s.manager.variables(stop.frames[0]!.locals);
      const nums = locals.find((v) => v.name === 'nums');
      expect(nums, JSON.stringify(locals)).toBeDefined();
      expect(nums!.value.replace(/\s/g, '')).toContain('4,9,1,7');
      const children = await s.manager.variables(nums!.ref);
      expect(children.map((c) => c.value)).toEqual(['4', '9', '1', '7']);

      await s.manager.command('next');
      const stepped = await s.next('stopped');
      expect(stepped.reason).toMatch(/step|breakpoint/);

      await s.manager.setBreakpoints([]);
      await s.manager.command('continue');
      const end = await s.next('ended');
      expect(end.outcome).toEqual({ kind: 'result', output: '[2,3]', expected: '[2,3]', passed: true });
    },
  );
});

describe('python specifics', () => {
  it('reports a wrong answer and stops on exceptions', { timeout: 60_000 }, async () => {
    const s = session();
    current = s.manager;
    const wrong = 'class Solution:\n    def pairSum(self, nums: List[int], target: int) -> List[int]:\n        return [0, 1]\n';
    await s.manager.start({ slug: 'pair-sum', lang: 'python', code: wrong, input: { nums: [4, 9, 1, 7], target: 8 }, breakpoints: [] });
    expect((await s.next('ended')).outcome).toMatchObject({ kind: 'result', output: '[0,1]', expected: '[2,3]', passed: false });

    const crash = 'class Solution:\n    def pairSum(self, nums: List[int], target: int) -> List[int]:\n        x = nums[10]\n        return []\n';
    await s.manager.start({ slug: 'pair-sum', lang: 'python', code: crash, input: { nums: [4, 9, 1, 7], target: 8 }, breakpoints: [] });
    const stop = await s.next('stopped');
    expect(stop.reason).toBe('exception');
    expect(stop.text).toMatch(/IndexError/);
    expect(stop.frames[0]!.line).toBe(3);
    await s.manager.command('continue');
    const end = await s.next('ended');
    expect(end.outcome.kind).toBe('error');
  });

  it('steps into and out of a helper and can be stopped', { timeout: 60_000 }, async () => {
    const s = session();
    current = s.manager;
    const code = [
      'def helper(a, b):',
      '    total = a + b',
      '    return total',
      '',
      'class Solution:',
      '    def pairSum(self, nums: List[int], target: int) -> List[int]:',
      '        s = helper(nums[0], nums[1])',
      '        print("sum", s)',
      '        return [2, 3]',
    ].join('\n');
    await s.manager.start({ slug: 'pair-sum', lang: 'python', code, input: { nums: [4, 9, 1, 7], target: 8 }, breakpoints: [7] });
    expect((await s.next('stopped')).frames[0]!.line).toBe(7);
    await s.manager.command('stepIn');
    const inside = await s.next('stopped');
    expect(inside.frames.map((f) => f.name)).toEqual(['helper', 'Solution.pairSum']);
    await s.manager.command('stepOut');
    const back = await s.next('stopped');
    expect(back.frames[0]!.name).toBe('Solution.pairSum');
    expect(back.frames[0]!.line).toBe(8);
    await s.manager.command('next');
    await s.next('stopped');
    // printed output may arrive in several pieces (e.g. "sum" and " 13" on Windows)
    let printed = '';
    while (!printed.includes('sum 13')) printed += (await s.next('output')).text;
    expect(printed).toContain('sum 13');
    s.manager.stop();
    expect((await s.next('ended')).outcome).toEqual({ kind: 'stopped' });
  });

  it('rejects invalid test cases and reports compile errors', async () => {
    const s = session();
    current = s.manager;
    const r = await s.manager.start({ slug: 'pair-sum', lang: 'python', code: 'x', input: { nums: [1], target: 2 }, breakpoints: [] });
    expect(r.ok).toBe(false);
    if (hasLldb) {
      const c = await s.manager.start({ slug: 'pair-sum', lang: 'c', code: 'int* pairSum(', input: { nums: [4, 9, 1, 7], target: 8 }, breakpoints: [] });
      expect(c).toMatchObject({ ok: false, message: 'Compile Error' });
    }
  });
});
