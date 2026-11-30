/** Run (examples / custom cases) and Submit (all tests) for the app. */

import { compareOutput } from '../core/compare';
import { jsonEqual, type Json, parseJson } from '../core/json';
import { LANGS, type Lang } from '../core/lang';
import { timeLimitFor } from '../core/problem';
import { type CaseResult, type JudgeCase, type RunResult, runSolution } from '../core/runner';
import { type Signature, type TestInput, checkInput } from '../core/signature';
import { referenceAnswers } from '../core/testgen';
import type { Toolchains } from '../core/toolchains';
import type { CaseView, RunResponse, SubmissionDetail } from '../shared/api';
import { formatInput, formatValue, truncate } from '../shared/format';
import type { Store } from './db';
import type { ProblemStore } from './problems';

export const MAX_CUSTOM_CASES = 10;

export interface JudgeDeps {
  problems: ProblemStore;
  store: Store;
  toolchains: () => Promise<Toolchains>;
  cacheDir: string;
  bbRun: string;
}

function caseView(sig: Signature, input: TestInput, r: CaseResult): CaseView {
  const v: CaseView = {
    status: r.status,
    input: formatInput(sig, input),
    expected: formatValue(r.expected),
    stdout: truncate(r.stdout),
  };
  if (r.outputText !== undefined) v.output = truncate(r.outputText);
  if (r.reason) v.reason = r.reason;
  return v;
}

const INSTALL_HINT: Record<Lang, Partial<Record<NodeJS.Platform, string>> & { default: string }> = {
  python: {
    darwin: 'Install it with "brew install python" or from python.org.',
    win32: 'Install it with "winget install Python.Python.3.12" or from python.org.',
    linux: 'Install it with your package manager, e.g. "sudo apt install python3".',
    default: 'Install Python 3.9 or newer from python.org.',
  },
  rust: {
    win32: 'Install it with "winget install Rustlang.Rustup" (see rustup.rs).',
    default: 'Install it from rustup.rs.',
  },
  c: {
    darwin: 'Install the Command Line Tools with "xcode-select --install".',
    win32: 'Install llvm-mingw (github.com/mstorsjo/llvm-mingw) and add its bin folder to PATH.',
    linux: 'Install it with your package manager, e.g. "sudo apt install build-essential".',
    default: 'Install clang or gcc.',
  },
};

const LANG_TOOL: Record<Lang, string> = { python: 'Python 3', rust: 'Rust (rustc)', c: 'A C compiler (clang or gcc)' };

export function missingToolchainMessage(lang: Lang): string {
  const hints = INSTALL_HINT[lang];
  const hint = hints[process.platform] ?? hints.default;
  return `${LANG_TOOL[lang]} was not found on this computer. ${hint} Restart Byte Battle afterwards.`;
}

export class Judge {
  constructor(private readonly deps: JudgeDeps) {}

  private async prepare(slug: string, lang: Lang) {
    if (!LANGS.includes(lang)) throw new Error(`unknown language ${lang}`);
    const problem = this.deps.problems.get(slug);
    const checker = await this.deps.problems.checker(slug);
    const toolchains = await this.deps.toolchains();
    if (!toolchains[lang]) throw new Error(missingToolchainMessage(lang));
    return { problem, checker, toolchains };
  }

  private async execute(slug: string, lang: Lang, code: string, cases: JudgeCase[]): Promise<RunResult> {
    const { problem, checker, toolchains } = await this.prepare(slug, lang);
    return runSolution({
      sig: problem.sig,
      lang,
      code,
      cases,
      compare: problem.compare,
      ...(checker ? { checker } : {}),
      timeLimitMs: timeLimitFor(problem, lang),
      memoryLimitMb: problem.limits.memoryMb,
      toolchains,
      cacheDir: this.deps.cacheDir,
      bbRun: this.deps.bbRun,
    });
  }

  /** Runs the code on the given inputs; expected answers come from tests.json or the reference solution. */
  async run(slug: string, lang: Lang, code: string, inputs: TestInput[]): Promise<RunResponse> {
    const { problem, toolchains } = await this.prepare(slug, lang);
    if (inputs.length === 0) return { kind: 'invalid_input', index: 0, message: 'Add at least one test case.' };
    if (inputs.length > MAX_CUSTOM_CASES) {
      return { kind: 'invalid_input', index: MAX_CUSTOM_CASES, message: `At most ${MAX_CUSTOM_CASES} test cases.` };
    }
    const gen = await this.deps.problems.generator(slug);
    for (let i = 0; i < inputs.length; i++) {
      const err = checkInput(problem.sig, inputs[i]!) ?? gen.validate(inputs[i]!);
      if (err) return { kind: 'invalid_input', index: i, message: err };
    }

    const expected = await this.expectedFor(slug, lang, inputs);
    const cases: JudgeCase[] = inputs.map((input, i) => ({ input, expected: expected[i]! }));
    const r = await this.execute(slug, lang, code, cases);
    if (r.verdict === 'time_limit_exceeded' && problem.complexity) {
      r.message = `${r.message ?? 'Time limit exceeded.'}\n\nA good solution runs in ${problem.complexity.time} time – the hints show the idea.`;
    }
    return {
      kind: 'result',
      verdict: r.verdict,
      cases: r.cases.map((c, i) => caseView(problem.sig, inputs[i]!, c)),
      ...(r.verdict === 'accepted' ? { runtimeMs: r.runtimeMs, memoryKb: r.memoryKb } : {}),
      ...(r.compileOutput !== undefined ? { compileOutput: truncate(r.compileOutput) } : {}),
      ...(r.message !== undefined ? { message: truncate(r.message) } : {}),
    };
  }

  /** Expected answers: known for the examples, computed by the reference solution otherwise. */
  async expectedFor(slug: string, lang: Lang, inputs: TestInput[]): Promise<Json[]> {
    const { problem, toolchains } = await this.prepare(slug, lang);
    const examples = this.deps.problems.tests(slug).examples;
    const known: (Json | undefined)[] = inputs.map((inp) => examples.find((e) => jsonEqual(e.input as never, inp as never))?.expected);
    const missing = inputs.map((inp, i) => ({ inp, i })).filter((x) => known[x.i] === undefined);
    if (missing.length > 0) {
      const answers = await referenceAnswers(
        problem,
        missing.map((m) => m.inp),
        { toolchains, cacheDir: this.deps.cacheDir, bbRun: this.deps.bbRun, lang },
      );
      missing.forEach((m, k) => (known[m.i] = answers[k]!));
    }
    return known as Json[];
  }

  /** Why an input is not allowed for this problem, or null. */
  async checkCase(slug: string, input: TestInput): Promise<string | null> {
    const problem = this.deps.problems.get(slug);
    const gen = await this.deps.problems.generator(slug);
    return checkInput(problem.sig, input) ?? gen.validate(input);
  }

  /** Compares one output (JSON text from the harness) with the expected answer. */
  async compareCase(slug: string, input: TestInput, outputText: string, expected: Json): Promise<{ ok: boolean; reason?: string }> {
    const problem = this.deps.problems.get(slug);
    const checker = await this.deps.problems.checker(slug);
    let output: Json;
    try {
      output = parseJson(outputText);
    } catch {
      return { ok: false, reason: 'the output could not be read' };
    }
    return compareOutput(problem.sig, input, output, expected, problem.compare, checker);
  }

  /** Judges the code on all tests (examples first) and stores the submission. */
  async submit(slug: string, lang: Lang, code: string): Promise<SubmissionDetail> {
    const problem = this.deps.problems.get(slug);
    const tests = this.deps.problems.tests(slug);
    const cases: JudgeCase[] = [...tests.examples, ...tests.tests];
    const r = await this.execute(slug, lang, code, cases);
    if (r.verdict === 'time_limit_exceeded' && problem.complexity) {
      r.message = `${r.message ?? 'Time limit exceeded.'}\n\nYour solution works, but it is too slow for the largest inputs. A good solution runs in ${problem.complexity.time} time – the hints show the idea.`;
    }
    const failed = r.failedIndex !== undefined ? caseView(problem.sig, cases[r.failedIndex]!.input, r.cases[r.failedIndex]!) : undefined;
    const accepted = r.verdict === 'accepted';
    return this.deps.store.addSubmission({
      slug,
      lang,
      code,
      verdict: r.verdict,
      passed: r.passed,
      total: r.total,
      runtimeMs: accepted ? (r.runtimeMs ?? null) : null,
      memoryKb: accepted ? (r.memoryKb ?? null) : null,
      ...(failed ? { failedCase: failed } : {}),
      ...(r.compileOutput !== undefined ? { compileOutput: truncate(r.compileOutput) } : {}),
      ...(r.message !== undefined ? { message: truncate(r.message) } : {}),
    });
  }
}
