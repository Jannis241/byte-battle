/**
 * Complexity analysis of a solution: runs it on inputs of growing size (from the
 * problem's generator.scale) and fits the measured time and extra memory.
 */

import { type ComplexityEstimate, type Sample, fitComplexity, planSizes } from './complexity';
import { Gen, type ProblemGenerator, seedFromString } from './gen';
import type { Lang } from './lang';
import type { Problem } from './problem';
import { executeSolution } from './runner';
import { checkInput, type TestInput } from './signature';
import type { Toolchains } from './toolchains';

export interface MeasuredComplexity {
  samples: Sample[];
  estimate: ComplexityEstimate;
}

export interface ComplexityReport {
  sizes: number[];
  time: MeasuredComplexity;
  /** null for design problems (memory is measured per function call). */
  memory: MeasuredComplexity | null;
  /** Something that limited the measurement (time budget, runtime error). */
  notes: string[];
}

export interface AnalysisOptions {
  problem: Problem;
  gen: ProblemGenerator;
  lang: Lang;
  code: string;
  toolchains: Toolchains;
  cacheDir: string;
  bbRun: string;
  /** Time budget for each of the two measurement runs. */
  budgetMs?: number;
  repetitions?: number;
}

/** Noise floors: below these, values cannot be told apart. */
export const TIME_FLOOR_NS = 2_000;
export const MEMORY_FLOOR_BYTES = 1_024;

const MAX_PROBE = 1 << 21;

/**
 * The input sizes this problem allows, by probing the generator: sizes grow until the
 * input breaks the constraints or stops changing (generators clamp n to the maximum).
 */
export function scaleInputs(problem: Problem, gen: ProblemGenerator): { n: number; input: TestInput }[] | null {
  if (!gen.scale) return null;
  const seed = seedFromString(`${problem.slug}#scale`);
  const make = (n: number) => gen.scale!(new Gen(seed), n);
  const valid = (input: TestInput) => checkInput(problem.sig, input) === null && gen.validate(input) === null;
  const key = (input: TestInput) => JSON.stringify(input);

  let lo = 0; // smallest valid size
  let prev = 0; // the size probed before hi
  let hi = 0; // largest probed size that still changed the input
  let hiKey = '';
  let stop: 'invalid' | 'clamped' | 'end' = 'end';
  for (let n = 1; n <= MAX_PROBE; n *= 2) {
    const input = make(n);
    if (!valid(input)) {
      if (lo) {
        stop = 'invalid';
        break;
      }
      continue;
    }
    const k = key(input);
    if (lo && k === hiKey) {
      // same input as for the previous size: clamped at the bottom (keep going) or at the top
      if (hi > lo) {
        stop = 'clamped';
        break;
      }
      lo = n;
    }
    if (!lo) lo = n;
    prev = hi;
    hi = n;
    hiKey = k;
  }
  if (!lo) return null;
  if (stop === 'invalid') {
    // the largest valid size between hi and 2·hi
    let a = hi;
    let b = hi * 2;
    while (b - a > Math.max(1, a / 64)) {
      const mid = Math.floor((a + b) / 2);
      if (valid(make(mid))) a = mid;
      else b = mid;
    }
    hi = a;
  } else if (stop === 'clamped' && prev > 0) {
    // the smallest size that already gives the clamped input, between prev and hi
    let a = prev;
    let b = hi;
    while (b - a > 1) {
      const mid = Math.floor((a + b) / 2);
      if (key(make(mid)) === hiKey) b = mid;
      else a = mid;
    }
    hi = b;
  }
  const min = hi > 64 ? Math.max(lo, Math.floor(hi / 512)) : lo;
  const out: { n: number; input: TestInput }[] = [];
  for (const n of planSizes(min, hi, 10)) {
    const input = gen.scale(new Gen(seed + n), n);
    if (valid(input)) out.push({ n, input });
  }
  return out;
}

async function measure(
  opts: AnalysisOptions,
  inputs: { n: number; input: TestInput }[],
  mode: 'time' | 'memory',
  repetitions: number,
): Promise<{ samples: Sample[]; note?: string; fatal?: string }> {
  const cases = inputs.flatMap((x) => Array.from({ length: repetitions }, () => x));
  const r = await executeSolution({
    sig: opts.problem.sig,
    lang: opts.lang,
    code: opts.code,
    inputs: cases.map((c) => c.input),
    timeLimitMs: opts.budgetMs ?? 15_000,
    memoryLimitMb: Math.max(opts.problem.limits.memoryMb, 512),
    outputLimitKb: 4096,
    toolchains: opts.toolchains,
    cacheDir: opts.cacheDir,
    bbRun: opts.bbRun,
    measure: mode,
  });
  if (r.kind === 'compile_error') return { samples: [], fatal: 'The code does not compile.' };
  if (r.kind === 'internal_error') return { samples: [], fatal: r.message ?? 'The measurement failed.' };
  const best = new Map<number, number>();
  r.outputs.forEach((o, i) => {
    const n = cases[i]!.n;
    best.set(n, Math.min(best.get(n) ?? Infinity, o.timeNs));
  });
  // a size counts only when all its repetitions finished
  const complete = [...best.keys()].filter((n) => r.outputs.length >= (inputs.findIndex((x) => x.n === n) + 1) * repetitions);
  const samples = complete.map((n) => ({ n, value: best.get(n)! }));
  let note: string | undefined;
  if (r.outputs.length < cases.length) {
    const stoppedAt = cases[r.outputs.length]!.n;
    const what = mode === 'time' ? 'Time' : 'Memory';
    note =
      r.failure?.verdict === 'time_limit_exceeded'
        ? `${what} measurement stopped at n = ${stoppedAt}: the time budget ran out.`
        : r.failure?.verdict === 'memory_limit_exceeded'
          ? `${what} measurement stopped at n = ${stoppedAt}: out of memory.`
          : `${what} measurement stopped at n = ${stoppedAt}: ${r.failure?.message?.split('\n')[0] ?? 'the program failed'}.`;
  }
  return { samples, ...(note ? { note } : {}) };
}

export async function analyzeComplexity(opts: AnalysisOptions): Promise<ComplexityReport | { error: string }> {
  const inputs = scaleInputs(opts.problem, opts.gen);
  if (!inputs || inputs.length < 4) return { error: 'This problem has no inputs of different sizes to measure.' };
  const notes: string[] = [];

  // compiled code is fast: more repetitions cost little and steady the minimum
  const time = await measure(opts, inputs, 'time', opts.repetitions ?? (opts.lang === 'python' ? 3 : 7));
  if (time.fatal) return { error: time.fatal };
  if (time.note) notes.push(time.note);

  let memory: MeasuredComplexity | null = null;
  if (opts.problem.sig.kind === 'function') {
    // only the sizes that finished in time (the memory run is slower in Python)
    const measured = new Set(time.samples.map((s) => s.n));
    const m = await measure(
      opts,
      inputs.filter((x) => measured.has(x.n)),
      'memory',
      1,
    );
    if (m.note) notes.push(m.note);
    if (!m.fatal) memory = { samples: m.samples, estimate: fitComplexity(m.samples, MEMORY_FLOOR_BYTES, 0.1) };
  }

  return {
    sizes: inputs.map((x) => x.n),
    time: { samples: time.samples, estimate: fitComplexity(time.samples, TIME_FLOOR_NS) },
    memory,
    notes,
  };
}
