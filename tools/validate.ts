/**
 * Validates problems. A problem only ships when every check passes.
 *
 *   npm run validate                 # all problems
 *   npm run validate -- pair-sum     # selected problems
 *
 * Checks:
 *   1. problem.json schema, folder name, unique id/slug, required files and sections
 *   2. every example/test input matches the signature and the constraints
 *   3. tests.json is exactly what the generator + reference produce (up to date)
 *   4. optimal solutions in Python, Rust and C are accepted, using at most half the time limit
 *   5. the starter code compiles in all three languages
 *   6. differential testing: brute.py and all optimal solutions agree on many random inputs
 *   7. optionally: brute.py exceeds the time limit on the hidden tests (limit is meaningful)
 */

import fs from 'node:fs';
import path from 'node:path';
import { starterCode } from '../src/core/codegen';
import type { Checker } from '../src/core/compare';
import { jsonEqual } from '../src/core/json';
import { LANGS, LANG_EXT, type Lang } from '../src/core/lang';
import {
  type Problem,
  listProblemDirs,
  loadChecker,
  loadGenerator,
  loadProblem,
  loadTestsFile,
  problemFolderName,
  solutionPath,
  testsFilePath,
  timeLimitFor,
} from '../src/core/problem';
import { type JudgeCase, VERDICT_LABEL, runSolution } from '../src/core/runner';
import { buildInputs, buildStressInputs, checkAnswer, referenceAnswers, validateInputs } from '../src/core/testgen';
import { CACHE_DIR, PROBLEMS_DIR, bbRun, color, readFile, selectProblemDirs, toolchainsOrExit } from './lib';

const MAX_TESTS_FILE_BYTES = 4 * 1024 * 1024;
const MIN_HIDDEN_TESTS = 10;
const MAX_TIME_SHARE = 0.5;

const toolchains = await toolchainsOrExit(LANGS);
const BB = bbRun();

class Fatal extends Error {}

interface Report {
  name: string;
  lines: string[];
  failed: boolean;
}

function ok(r: Report, text: string) {
  r.lines.push(`  ${color.green('✓')} ${text}`);
}
function bad(r: Report, text: string) {
  r.lines.push(`  ${color.red('✗')} ${text}`);
  r.failed = true;
}

function requireFile(dir: string, rel: string): string {
  const f = path.join(dir, rel);
  if (!fs.existsSync(f)) throw new Fatal(`missing file ${rel}`);
  return readFile(f);
}

async function validate(dir: string, seen: { ids: Map<number, string>; slugs: Map<string, string> }): Promise<Report> {
  const r: Report = { name: path.basename(dir), lines: [], failed: false };
  try {
    // 1. structure ---------------------------------------------------------
    let problem: Problem;
    try {
      problem = loadProblem(dir);
    } catch (e) {
      throw new Fatal((e as Error).message);
    }
    const expectedFolder = problemFolderName(problem.id, problem.slug);
    if (path.basename(dir) !== expectedFolder) throw new Fatal(`folder must be named ${expectedFolder}`);
    const otherId = seen.ids.get(problem.id);
    if (otherId) throw new Fatal(`id ${problem.id} is also used by ${otherId}`);
    const otherSlug = seen.slugs.get(problem.slug);
    if (otherSlug) throw new Fatal(`slug ${problem.slug} is also used by ${otherSlug}`);
    seen.ids.set(problem.id, r.name);
    seen.slugs.set(problem.slug, r.name);

    if (!problem.description.includes('**Constraints:**')) throw new Fatal('description.md needs a "**Constraints:**" section');
    if (!/^## Approach/m.test(problem.editorial)) throw new Fatal('editorial.md needs at least one "## Approach" section');
    if (!/Complexity/.test(problem.editorial)) throw new Fatal('editorial.md must state the complexity');
    if (problem.hints.length === 0) throw new Fatal('problem.json needs at least one hint');
    const solutions: Record<Lang, string> = {
      python: requireFile(dir, 'solutions/optimal.py'),
      rust: requireFile(dir, 'solutions/optimal.rs'),
      c: requireFile(dir, 'solutions/optimal.c'),
    };
    requireFile(dir, 'solutions/brute.py');
    requireFile(dir, 'generator.ts');
    let checker: Checker | undefined;
    if (problem.compare.mode === 'checker') {
      requireFile(dir, 'checker.ts');
      checker = await loadChecker(dir);
    }
    ok(r, `structure: ${problem.difficulty}, tags ${problem.tags.join(', ')}, ${problem.hints.length} hint(s)`);

    // 2. inputs --------------------------------------------------------------
    const gen = await loadGenerator(dir);
    const inputs = buildInputs(problem, gen);
    try {
      validateInputs(problem, gen, inputs.examples, 'example');
      validateInputs(problem, gen, inputs.tests, 'test');
    } catch (e) {
      throw new Fatal((e as Error).message);
    }
    if (inputs.tests.length < MIN_HIDDEN_TESTS) throw new Fatal(`only ${inputs.tests.length} hidden tests (minimum ${MIN_HIDDEN_TESTS})`);

    // 3. tests.json up to date ------------------------------------------------
    const file = loadTestsFile(dir);
    if (!file) throw new Fatal('tests.json is missing – run "npm run gen-tests"');
    const size = fs.statSync(testsFilePath(dir)).size;
    if (size > MAX_TESTS_FILE_BYTES) throw new Fatal(`tests.json is ${(size / 1048576).toFixed(1)} MB (max 4 MB)`);
    const sameInputs = (a: { input: unknown }[], b: unknown[]) =>
      a.length === b.length && a.every((c, i) => jsonEqual(c.input as never, b[i] as never));
    if (!sameInputs(file.examples, inputs.examples) || !sameInputs(file.tests, inputs.tests)) {
      throw new Fatal('tests.json is out of date – run "npm run gen-tests"');
    }
    const allCases: JudgeCase[] = [...file.examples, ...file.tests];
    allCases.forEach((c, i) => {
      const e = checkAnswer(problem, c.input, c.expected);
      if (e) throw new Fatal(`expected answer #${i + 1} in tests.json is invalid: ${e}`);
    });
    ok(r, `inputs: ${inputs.examples.length} examples + ${inputs.tests.length} tests valid, tests.json up to date (${(size / 1024).toFixed(0)} KB)`);

    // 4. optimal solutions -----------------------------------------------------
    for (const lang of LANGS) {
      const limit = timeLimitFor(problem, lang);
      const res = await runSolution({
        sig: problem.sig,
        lang,
        code: solutions[lang],
        cases: allCases,
        compare: problem.compare,
        ...(checker ? { checker } : {}),
        timeLimitMs: limit,
        memoryLimitMb: problem.limits.memoryMb,
        toolchains,
        cacheDir: CACHE_DIR,
        bbRun: BB,
      });
      const label = `optimal.${LANG_EXT[lang]}`.padEnd(11);
      const stats = `runtime ${res.runtimeMs?.toFixed(1)} ms, wall ${res.wallMs?.toFixed(0)} ms of ${limit} ms, memory ${((res.memoryKb ?? 0) / 1024).toFixed(1)} MB`;
      if (res.verdict !== 'accepted') {
        const where = res.failedIndex !== undefined ? ` on case #${res.failedIndex + 1}` : '';
        bad(r, `${label} ${VERDICT_LABEL[res.verdict]}${where}: ${res.compileOutput ?? res.message ?? res.cases[res.failedIndex ?? 0]?.outputText ?? ''}`);
      } else if ((res.wallMs ?? 0) > limit * MAX_TIME_SHARE) {
        bad(r, `${label} too slow: ${stats} (must stay under ${MAX_TIME_SHARE * 100}% of the limit)`);
      } else {
        ok(r, `${label} accepted – ${stats}`);
      }
    }

    // 5. starter code ------------------------------------------------------------
    const starterProblems: string[] = [];
    for (const lang of LANGS) {
      const res = await runSolution({
        sig: problem.sig,
        lang,
        code: starterCode(problem.sig, lang),
        cases: file.examples,
        compare: problem.compare,
        ...(checker ? { checker } : {}),
        timeLimitMs: timeLimitFor(problem, lang),
        memoryLimitMb: problem.limits.memoryMb,
        toolchains,
        cacheDir: CACHE_DIR,
        bbRun: BB,
      });
      if (res.verdict === 'compile_error' || res.verdict === 'internal_error') {
        starterProblems.push(`${lang}: ${res.compileOutput ?? res.message}`);
      }
    }
    if (starterProblems.length) bad(r, `starter code does not compile:\n${starterProblems.join('\n')}`);
    else ok(r, 'starter code compiles in Python, Rust and C');

    // 6. differential testing ------------------------------------------------------
    const stressInputs = buildStressInputs(problem, gen, problem.validation.stressCases);
    try {
      validateInputs(problem, gen, stressInputs, 'stress input');
    } catch (e) {
      throw new Fatal((e as Error).message);
    }
    const bruteAnswers = await referenceAnswers(problem, stressInputs, {
      toolchains,
      cacheDir: CACHE_DIR,
      bbRun: BB,
      kind: 'brute',
    }).catch((e: Error) => {
      throw new Fatal(e.message);
    });
    const stressCases: JudgeCase[] = stressInputs.map((input, i) => ({ input, expected: bruteAnswers[i]! }));
    const disagreements: string[] = [];
    for (const lang of LANGS) {
      const res = await runSolution({
        sig: problem.sig,
        lang,
        code: solutions[lang],
        cases: stressCases,
        compare: problem.compare,
        ...(checker ? { checker } : {}),
        timeLimitMs: 60_000,
        memoryLimitMb: 2048,
        toolchains,
        cacheDir: CACHE_DIR,
        bbRun: BB,
      });
      if (res.verdict !== 'accepted') {
        const i = res.failedIndex ?? 0;
        disagreements.push(
          `optimal.${LANG_EXT[lang]}: ${VERDICT_LABEL[res.verdict]} on stress input ${JSON.stringify(stressInputs[i], (_k, v) => (typeof v === 'bigint' ? v.toString() : v))} – got ${res.cases[i]?.outputText ?? res.message}, brute force says ${JSON.stringify(bruteAnswers[i], (_k, v) => (typeof v === 'bigint' ? v.toString() : v))}`,
        );
      }
    }
    if (disagreements.length) bad(r, `differential testing failed:\n    ${disagreements.join('\n    ')}`);
    else ok(r, `differential testing: brute.py and optimal.{py,rs,c} agree on ${stressInputs.length} random inputs`);

    // 7. brute force must be too slow ------------------------------------------------
    if (problem.validation.bruteMustTle) {
      const res = await runSolution({
        sig: problem.sig,
        lang: 'python',
        code: readFile(solutionPath(dir, 'python', 'brute')),
        cases: allCases,
        compare: problem.compare,
        ...(checker ? { checker } : {}),
        timeLimitMs: timeLimitFor(problem, 'python'),
        memoryLimitMb: problem.limits.memoryMb,
        toolchains,
        cacheDir: CACHE_DIR,
        bbRun: BB,
      });
      if (res.verdict === 'time_limit_exceeded') ok(r, 'brute.py exceeds the time limit on the hidden tests');
      else bad(r, `brute.py should exceed the time limit but got ${VERDICT_LABEL[res.verdict]}`);
    }
  } catch (e) {
    if (e instanceof Fatal) bad(r, e.message);
    else bad(r, `unexpected error: ${(e as Error).stack ?? e}`);
  }
  return r;
}

const dirs = selectProblemDirs(process.argv.slice(2), listProblemDirs(PROBLEMS_DIR));
const seen = { ids: new Map<number, string>(), slugs: new Map<string, string>() };
let failed = 0;
const t0 = performance.now();
for (const dir of dirs) {
  const r = await validate(dir, seen);
  console.log(`${r.failed ? color.red('✗') : color.green('✓')} ${color.bold(r.name)}`);
  for (const l of r.lines) console.log(l);
  if (r.failed) failed++;
}
const secs = ((performance.now() - t0) / 1000).toFixed(1);
console.log(
  failed
    ? color.red(`\n${failed} of ${dirs.length} problem(s) failed validation (${secs} s)`)
    : color.green(`\nAll ${dirs.length} problem(s) passed validation (${secs} s)`),
);
process.exit(failed ? 1 : 0);
