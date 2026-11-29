/**
 * Shared logic of `npm run gen-tests` and the validator: builds the inputs of a
 * problem deterministically and computes expected answers with a reference solution.
 */

import fs from 'node:fs';
import { Gen, type ProblemGenerator, seedFromString } from './gen';
import { type Json, parseJson } from './json';
import type { Lang } from './lang';
import { type Problem, solutionPath } from './problem';
import { executeSolution } from './runner';
import { type DesignInput, type TestInput, answerType, checkInput, checkValue, designOpReturnType } from './signature';
import type { Toolchains } from './toolchains';

export interface InputSet {
  examples: TestInput[];
  tests: TestInput[];
}

/** Example inputs (from problem.json) and hidden test inputs (from the generator, seeded by slug). */
export function buildInputs(problem: Problem, gen: ProblemGenerator): InputSet {
  const g = new Gen(seedFromString(problem.slug));
  return { examples: problem.examples.map((e) => e.input), tests: gen.tests(g) };
}

/** Small random inputs for differential testing (independent seed). */
export function buildStressInputs(problem: Problem, gen: ProblemGenerator, count: number): TestInput[] {
  const g = new Gen(seedFromString(`${problem.slug}#stress`));
  return Array.from({ length: count }, (_, i) => gen.stress(g, i));
}

/** Throws with a precise message when an input is malformed or violates the constraints. */
export function validateInputs(problem: Problem, gen: ProblemGenerator, inputs: TestInput[], what: string): void {
  inputs.forEach((input, i) => {
    const typeErr = checkInput(problem.sig, input);
    if (typeErr) throw new Error(`${what} #${i + 1}: ${typeErr}`);
    const constraintErr = gen.validate(input);
    if (constraintErr) throw new Error(`${what} #${i + 1} violates the constraints: ${constraintErr}`);
  });
}

/** Checks that an answer has the right type for the signature. */
export function checkAnswer(problem: Problem, input: TestInput, answer: Json): string | null {
  const sig = problem.sig;
  if (sig.kind === 'function') return checkValue(answerType(sig), answer, 'answer');
  const d = input as DesignInput;
  if (!Array.isArray(answer) || answer.length !== d.ops.length) return 'design answer must have one entry per call';
  for (let i = 0; i < d.ops.length; i++) {
    const e = checkValue(designOpReturnType(sig, d.ops[i]!, i), answer[i]!, `answer[${i}]`);
    if (e) return e;
  }
  return null;
}

export interface ReferenceOptions {
  toolchains: Toolchains;
  cacheDir: string;
  bbRun: string;
  lang?: Lang;
  kind?: 'optimal' | 'brute';
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

/** Runs a reference solution and returns its answers. Throws if it does not finish cleanly. */
export async function referenceAnswers(problem: Problem, inputs: TestInput[], opts: ReferenceOptions): Promise<Json[]> {
  const lang = opts.lang ?? 'python';
  const kind = opts.kind ?? 'optimal';
  const file = solutionPath(problem.dir, lang, kind);
  const exec = await executeSolution({
    sig: problem.sig,
    lang,
    code: fs.readFileSync(file, 'utf8'),
    inputs,
    timeLimitMs: opts.timeLimitMs ?? 120_000,
    memoryLimitMb: opts.memoryLimitMb ?? 2048,
    toolchains: opts.toolchains,
    cacheDir: opts.cacheDir,
    bbRun: opts.bbRun,
    outputLimitKb: 64 * 1024,
  });
  if (exec.kind !== 'ran') throw new Error(`${kind}.${lang}: ${exec.kind}: ${exec.compileOutput ?? exec.message ?? ''}`);
  if (exec.failure) {
    throw new Error(`${kind}.${lang} failed on input #${exec.outputs.length + 1}: ${exec.failure.verdict}: ${exec.failure.message}`);
  }
  return exec.outputs.map((o, i) => {
    const v = parseJson(o.text);
    const err = checkAnswer(problem, inputs[i]!, v);
    if (err) throw new Error(`${kind}.${lang} produced an invalid answer for input #${i + 1}: ${err}`);
    return v;
  });
}
