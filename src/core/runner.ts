/**
 * Compiles and runs a solution against test cases and judges the results.
 *
 *   executeSolution  build (cached) + run through bb-run, returns raw outputs
 *   judge            compares raw outputs with expected answers -> verdict
 *   runSolution      both together
 */

import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { harnessSource } from './codegen';
import { type Checker, type CompareSpec, compareOutput } from './compare';
import { encodeJsonLines, encodeTokens } from './encode';
import { type Json, parseJson } from './json';
import type { Lang } from './lang';
import type { Signature, TestInput } from './signature';
import type { Tool, Toolchains } from './toolchains';
import type { Verdict } from './verdict';

export { type Verdict, VERDICT_LABEL } from './verdict';

export interface ExecuteOptions {
  sig: Signature;
  lang: Lang;
  code: string;
  inputs: TestInput[];
  timeLimitMs: number;
  memoryLimitMb: number;
  toolchains: Toolchains;
  /** Directory for build cache and temporary run folders. */
  cacheDir: string;
  /** Path of the bb-run helper. */
  bbRun: string;
  /** Limit for stdout and stderr each (default 1 MB). */
  outputLimitKb?: number;
  /** What each case reports: its time (default) or the extra heap memory of the call (function signatures only). */
  measure?: 'time' | 'memory';
  /** Build without optimization and with debug information (debugger sessions). */
  debugBuild?: boolean;
}

/** What bb-run reported. */
export interface ProcessReport {
  status: 'exited' | 'signaled' | 'tle' | 'mle' | 'ole' | 'error';
  exitCode: number | null;
  signal: number | null;
  wallMs: number;
  cpuMs: number;
  peakMemKb: number;
  message?: string;
}

export interface CaseOutput {
  /** Raw JSON text written by the harness. */
  text: string;
  timeNs: number;
  stdout: string;
}

export interface ExecuteResult {
  kind: 'ran' | 'compile_error' | 'internal_error';
  /** Outputs of the cases that finished, in order. */
  outputs: CaseOutput[];
  /** Set when a case did not finish: verdict and message for case `outputs.length`. */
  failure?: { verdict: Verdict; message: string; stdout: string };
  /** Resource problems detected after all cases finished (e.g. peak memory). */
  lateFailure?: { verdict: Verdict; message: string };
  report?: ProcessReport;
  compileOutput?: string;
  message?: string;
  compileMs?: number;
  cached?: boolean;
}

const isWin = process.platform === 'win32';
const EXE = isWin ? 'main.exe' : 'main';

/** Locates the bb-run helper (env BB_RUN_PATH overrides). */
export function findBbRun(repoRoot?: string): string {
  if (process.env.BB_RUN_PATH) return process.env.BB_RUN_PATH;
  const root = repoRoot ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const p = path.join(root, 'native', 'bb-run', 'target', 'release', isWin ? 'bb-run.exe' : 'bb-run');
  if (!fs.existsSync(p)) throw new Error(`bb-run helper not found at ${p} – run "npm run build:native" first`);
  return p;
}

function hash(parts: string[]): string {
  const h = crypto.createHash('sha256');
  for (const p of parts) h.update(p).update('\0');
  return h.digest('hex').slice(0, 32);
}

interface ExecResult {
  ok: boolean;
  output: string;
  timedOut: boolean;
}

function exec(cmd: string, args: string[], cwd: string, timeoutMs: number, env?: NodeJS.ProcessEnv): Promise<ExecResult> {
  return new Promise((resolve) => {
    execFile(
      cmd,
      args,
      { cwd, timeout: timeoutMs, windowsHide: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...(env ? { env } : {}) },
      (err, stdout, stderr) => {
        const output = `${stdout ?? ''}${stderr ?? ''}`;
        if (err) {
          const timedOut = (err as NodeJS.ErrnoException & { killed?: boolean }).killed === true;
          resolve({ ok: false, output: output || err.message, timedOut });
        } else resolve({ ok: true, output, timedOut: false });
      },
    );
  });
}

/** time/memory: optimized builds for judging and analysis; debug: no optimization, full debug info. */
type BuildVariant = 'time' | 'memory' | 'debug';

function compileArgs(lang: Lang, tool: Tool, variant: BuildVariant = 'time'): string[] | null {
  const debug = variant === 'debug';
  if (lang === 'rust') {
    return [
      ...tool.prefixArgs,
      ...(variant === 'memory' ? ['--cfg', 'bb_measure_mem'] : []),
      '--edition',
      '2021',
      '-C',
      debug ? 'opt-level=0' : 'opt-level=2',
      '-C',
      'overflow-checks=on',
      '-C',
      debug ? 'debuginfo=2' : 'debuginfo=0',
      ...(debug && process.platform === 'darwin' ? ['-C', 'split-debuginfo=packed'] : []),
      '--color',
      'never',
      '-o',
      EXE,
      'main.rs',
    ];
  }
  if (lang === 'c') {
    const stack = process.platform === 'darwin' ? ['-Wl,-stack_size,0x10000000'] : isWin ? ['-Wl,--stack,268435456'] : [];
    const opt = debug ? ['-g', '-O0', '-DBB_DEBUG'] : ['-O2'];
    return [...tool.prefixArgs, ...(variant === 'memory' ? ['-DBB_MEASURE_MEM'] : []), '-std=gnu17', ...opt, '-o', EXE, 'main.c', '-lm', ...stack];
  }
  return null;
}

export const COMPILE_TIMEOUT_MS = 60_000;

/** Prepares (and caches) the build directory. Returns its path, or a compile error. */
async function build(
  opts: ExecuteOptions,
  tool: Tool,
): Promise<{ dir: string; cached: boolean; compileMs: number } | { compileError: string } | { internal: string }> {
  const h = harnessSource(opts.sig, opts.lang);
  const args = compileArgs(opts.lang, tool, opts.debugBuild ? 'debug' : opts.measure);
  const key = hash([opts.lang, tool.path, tool.version, h.content, opts.code, JSON.stringify(args)]);
  const dir = path.join(opts.cacheDir, 'build', `${opts.lang}-${key}`);
  const ready = path.join(dir, '.ready');
  if (fs.existsSync(ready)) return { dir, cached: true, compileMs: 0 };

  // Debug builds are compiled where they stay: debug information records absolute paths
  // (sources, and on macOS the object files), which a rename would invalidate.
  const inPlace = !!opts.debugBuild;
  const tmp = inPlace ? dir : `${dir}.tmp-${crypto.randomBytes(6).toString('hex')}`;
  if (inPlace) removeDir(dir);
  fs.mkdirSync(tmp, { recursive: true });
  let done = false;
  try {
    fs.writeFileSync(path.join(tmp, h.harnessFile), h.content);
    fs.writeFileSync(path.join(tmp, h.solutionFile), opts.code);
    const t0 = performance.now();
    if (args) {
      const r = await exec(tool.path, args, tmp, COMPILE_TIMEOUT_MS);
      if (!r.ok) {
        const msg = r.timedOut ? `Compilation took longer than ${COMPILE_TIMEOUT_MS / 1000} s.` : cleanCompilerOutput(r.output, tmp);
        return { compileError: msg };
      }
    }
    const compileMs = performance.now() - t0;
    fs.writeFileSync(path.join(tmp, '.ready'), '');
    if (inPlace) {
      done = true;
      return { dir, cached: false, compileMs };
    }
    // On Windows a virus scanner often holds a freshly linked .exe for a moment,
    // which makes the rename fail with EPERM/EBUSY – retry for a while.
    for (let attempt = 0; ; attempt++) {
      try {
        fs.renameSync(tmp, dir);
        break;
      } catch (e) {
        if (fs.existsSync(ready)) break; // another run built the same thing concurrently
        const code = (e as NodeJS.ErrnoException).code;
        if (attempt >= 40 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) {
          return { internal: `could not create build directory ${dir}: ${(e as Error).message}` };
        }
        await new Promise((resolve) => setTimeout(resolve, 50));
      }
    }
    return { dir, cached: false, compileMs };
  } finally {
    if (!done) removeDir(tmp);
  }
}

function removeDir(dir: string): void {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
  } catch {
    // leftovers in the cache directory are harmless
  }
}

function cleanCompilerOutput(text: string, dir: string): string {
  const variants = [dir + path.sep, dir + '/', dir];
  let out = text.replace(/\r\n/g, '\n');
  for (const v of variants) out = out.split(v).join('');
  return out.replace(/\x1b\[[0-9;]*m/g, '').trim();
}

function runArgv(lang: Lang, tool: Tool, dir: string): string[] {
  if (lang === 'python') return [tool.path, ...tool.prefixArgs, '-I', '-B', '-X', 'utf8', 'harness.py', 'solution.py'];
  return [path.join(dir, EXE)];
}

function readFileSafe(file: string): string {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return '';
  }
}

function signalName(sig: number): string | undefined {
  for (const [name, num] of Object.entries(os.constants.signals)) if (num === sig) return name;
  return undefined;
}

const SIGNAL_TEXT: Record<string, string> = {
  SIGSEGV: 'Segmentation fault (invalid memory access)',
  SIGBUS: 'Bus error (invalid memory access)',
  SIGABRT: 'Aborted',
  SIGFPE: 'Floating point exception (e.g. integer division by zero)',
  SIGILL: 'Illegal instruction',
  SIGTRAP: 'Trace/breakpoint trap',
  SIGKILL: 'Killed',
};

const WINDOWS_STATUS: Record<number, string> = {
  0xc0000005: 'Segmentation fault (access violation)',
  0xc00000fd: 'Stack overflow',
  0xc0000094: 'Integer division by zero',
  0xc0000095: 'Integer overflow',
  0xc000008e: 'Floating point division by zero',
  0xc0000409: 'Aborted (stack buffer overrun or fast fail)',
  0xc000001d: 'Illegal instruction',
  0xc0000374: 'Heap corruption',
  0xc0000017: 'Out of memory',
};

function crashDescription(r: ProcessReport): string {
  if (r.status === 'signaled' && r.signal !== null) {
    const name = signalName(r.signal);
    return name ? `${SIGNAL_TEXT[name] ?? name} (${name})` : `Killed by signal ${r.signal}`;
  }
  if (r.exitCode !== null) {
    const code = r.exitCode >>> 0;
    if (WINDOWS_STATUS[code]) return `${WINDOWS_STATUS[code]} (0x${code.toString(16).toUpperCase()})`;
    return `Exited with code ${r.exitCode}`;
  }
  return 'Process ended unexpectedly';
}

function cleanStderr(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => !l.startsWith('note: run with `RUST_BACKTRACE=1`'))
    .join('\n')
    .trim()
    .slice(-8000);
}

export async function executeSolution(opts: ExecuteOptions): Promise<ExecuteResult> {
  const tool = opts.toolchains[opts.lang];
  if (!tool) return { kind: 'internal_error', outputs: [], message: `No ${opts.lang} toolchain installed.` };

  const b = await build(opts, tool);
  if ('compileError' in b) return { kind: 'compile_error', outputs: [], compileOutput: b.compileError };
  if ('internal' in b) return { kind: 'internal_error', outputs: [], message: b.internal };

  const runDir = path.join(opts.cacheDir, 'runs', crypto.randomBytes(8).toString('hex'));
  fs.mkdirSync(runDir, { recursive: true });
  try {
    const h = harnessSource(opts.sig, opts.lang);
    const testsPath = path.join(runDir, 'tests.txt');
    const resultPath = path.join(runDir, 'results.txt');
    const stdoutPath = path.join(runDir, 'stdout.txt');
    const stderrPath = path.join(runDir, 'stderr.txt');
    fs.writeFileSync(testsPath, h.input === 'json' ? encodeJsonLines(opts.sig, opts.inputs) : encodeTokens(opts.sig, opts.inputs));
    fs.writeFileSync(resultPath, '');

    const nonce = crypto.randomBytes(8).toString('hex');
    const bbArgs = [
      '--time-ms',
      String(opts.timeLimitMs),
      '--mem-mb',
      String(opts.memoryLimitMb),
      '--output-kb',
      String(opts.outputLimitKb ?? 1024),
      '--stdout',
      stdoutPath,
      '--stderr',
      stderrPath,
      '--',
      ...runArgv(opts.lang, tool, b.dir),
      testsPath,
      resultPath,
      nonce,
    ];
    const env = opts.measure === 'memory' ? { ...process.env, BB_MEASURE: 'memory' } : undefined;
    const r = await exec(opts.bbRun, bbArgs, b.dir, opts.timeLimitMs + 30_000, env);
    let report: ProcessReport;
    try {
      report = JSON.parse(r.output.trim().split('\n').pop() ?? '') as ProcessReport;
    } catch {
      return { kind: 'internal_error', outputs: [], message: `bb-run failed: ${r.output.slice(0, 2000)}` };
    }
    if (report.status === 'error') {
      return { kind: 'internal_error', outputs: [], message: report.message ?? 'bb-run error', report };
    }

    const sep = `\x1fBBSEP${nonce}\x1f\n`;
    const stdoutParts = readFileSafe(stdoutPath).split(sep);
    const lines = readFileSafe(resultPath).split('\n');
    if (lines[lines.length - 1] === '') lines.pop();

    const outputs: CaseOutput[] = [];
    let errorMessage: string | undefined;
    for (const line of lines) {
      if (line.startsWith('C ')) {
        return {
          kind: 'compile_error',
          outputs: [],
          compileOutput: String(parseJson(line.slice(2))),
          report,
          compileMs: b.compileMs,
          cached: b.cached,
        };
      }
      if (line.startsWith('E ')) {
        errorMessage = String(parseJson(line.slice(2)));
        break;
      }
      const sp = line.indexOf(' ');
      if (sp < 0) break; // truncated line (process killed while writing)
      outputs.push({ timeNs: Number(line.slice(0, sp)), text: line.slice(sp + 1), stdout: stdoutParts[outputs.length] ?? '' });
    }

    const result: ExecuteResult = { kind: 'ran', outputs, report, compileMs: b.compileMs, cached: b.cached };
    const stdoutOfFailing = stdoutParts[outputs.length] ?? '';
    const resourceVerdict = (): { verdict: Verdict; message: string } | undefined => {
      if (report.status === 'tle') return { verdict: 'time_limit_exceeded', message: `Time limit of ${opts.timeLimitMs} ms exceeded.` };
      if (report.status === 'mle') {
        return {
          verdict: 'memory_limit_exceeded',
          message: `Memory limit of ${opts.memoryLimitMb} MB exceeded (peak ${(report.peakMemKb / 1024).toFixed(1)} MB).`,
        };
      }
      if (report.status === 'ole') return { verdict: 'output_limit_exceeded', message: 'Your program printed too much output.' };
      return undefined;
    };

    if (outputs.length < opts.inputs.length) {
      const res = resourceVerdict();
      if (res) {
        result.failure = { ...res, stdout: stdoutOfFailing };
      } else {
        const stderr = cleanStderr(readFileSafe(stderrPath));
        const parts: string[] = [];
        if (errorMessage) {
          parts.push(errorMessage);
        } else {
          if (stderr) parts.push(stderr);
          // a Rust panic (exit code 101) is fully described by its message
          const rustPanic = opts.lang === 'rust' && report.status === 'exited' && report.exitCode === 101 && stderr !== '';
          if (!rustPanic) parts.push(crashDescription(report));
        }
        result.failure = { verdict: 'runtime_error', message: parts.join('\n\n') || crashDescription(report), stdout: stdoutOfFailing };
      }
    } else {
      const res = resourceVerdict();
      if (res) result.lateFailure = res;
    }
    return result;
  } finally {
    if (!process.env.BB_KEEP_RUNS) removeDir(runDir);
  }
}

// ---------------------------------------------------------------------------
// Judging
// ---------------------------------------------------------------------------

export interface JudgeCase {
  input: TestInput;
  expected: Json;
}

export interface CaseResult {
  status: 'passed' | 'failed' | 'error' | 'not_run';
  /** Parsed output (undefined when it could not be parsed). */
  output?: Json;
  outputText?: string;
  expected: Json;
  stdout: string;
  timeMs?: number;
  reason?: string;
}

export interface RunResult {
  verdict: Verdict;
  cases: CaseResult[];
  passed: number;
  total: number;
  /** Index of the case that decided a non-accepted verdict. */
  failedIndex?: number;
  /** Sum of the measured solution time over all cases (ms). */
  runtimeMs?: number;
  memoryKb?: number;
  wallMs?: number;
  compileOutput?: string;
  message?: string;
}

export function judge(
  sig: Signature,
  cases: JudgeCase[],
  exec: ExecuteResult,
  spec: CompareSpec,
  checker?: Checker,
): RunResult {
  const results: CaseResult[] = cases.map((c) => ({ status: 'not_run', expected: c.expected, stdout: '' }));
  const base = { cases: results, passed: 0, total: cases.length };
  if (exec.kind === 'compile_error') return { ...base, verdict: 'compile_error', compileOutput: exec.compileOutput ?? '' };
  if (exec.kind === 'internal_error') return { ...base, verdict: 'internal_error', message: exec.message ?? 'internal error' };

  let firstBad: number | undefined;
  let passed = 0;
  let totalNs = 0;
  exec.outputs.forEach((o, i) => {
    const c = cases[i]!;
    const r = results[i]!;
    r.outputText = o.text;
    r.stdout = o.stdout;
    r.timeMs = o.timeNs / 1e6;
    totalNs += o.timeNs;
    let parsed: Json | undefined;
    try {
      parsed = parseJson(o.text);
      r.output = parsed;
    } catch {
      r.status = 'failed';
      r.reason = 'The output is not a valid value (e.g. NaN or infinity).';
      firstBad ??= i;
      return;
    }
    const cmp = compareOutput(sig, c.input, parsed, c.expected, spec, checker);
    if (cmp.ok) {
      r.status = 'passed';
      passed++;
    } else {
      r.status = 'failed';
      if (cmp.reason) r.reason = cmp.reason;
      firstBad ??= i;
    }
  });

  const out: RunResult = {
    ...base,
    passed,
    verdict: 'accepted',
    runtimeMs: totalNs / 1e6,
    memoryKb: exec.report?.peakMemKb,
    wallMs: exec.report?.wallMs,
  };

  if (exec.failure) {
    const i = exec.outputs.length;
    const r = results[i]!;
    r.status = 'error';
    r.stdout = exec.failure.stdout;
    r.reason = exec.failure.message;
  }

  if (firstBad !== undefined) {
    out.verdict = 'wrong_answer';
    out.failedIndex = firstBad;
  } else if (exec.failure) {
    out.verdict = exec.failure.verdict;
    out.failedIndex = exec.outputs.length;
    out.message = exec.failure.message;
  } else if (exec.lateFailure) {
    out.verdict = exec.lateFailure.verdict;
    out.message = exec.lateFailure.message;
  }
  return out;
}

export interface RunOptions extends Omit<ExecuteOptions, 'inputs'> {
  cases: JudgeCase[];
  compare: CompareSpec;
  checker?: Checker;
}

export async function runSolution(opts: RunOptions): Promise<RunResult> {
  const exec = await executeSolution({ ...opts, inputs: opts.cases.map((c) => c.input) });
  return judge(opts.sig, opts.cases, exec, opts.compare, opts.checker);
}

// ---------------------------------------------------------------------------
// Playground: a whole program with stdin, no test harness
// ---------------------------------------------------------------------------

export interface ProgramOptions {
  lang: Lang;
  code: string;
  stdin: string;
  toolchains: Toolchains;
  cacheDir: string;
  bbRun: string;
  timeLimitMs?: number;
  memoryLimitMb?: number;
}

export interface ProgramResult {
  status: 'ok' | 'compile_error' | 'runtime_error' | 'time_limit_exceeded' | 'memory_limit_exceeded' | 'output_limit_exceeded' | 'internal_error';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  compileOutput?: string;
  message?: string;
  wallMs?: number;
  cpuMs?: number;
  memoryKb?: number;
}

const PROGRAM_FILE: Record<Lang, string> = { python: 'main.py', rust: 'main.rs', c: 'main.c' };

export async function runProgram(opts: ProgramOptions): Promise<ProgramResult> {
  const tool = opts.toolchains[opts.lang];
  const empty = { stdout: '', stderr: '', exitCode: null };
  if (!tool) return { status: 'internal_error', ...empty, message: `No ${opts.lang} toolchain installed.` };
  const timeLimitMs = opts.timeLimitMs ?? 10_000;
  const memoryLimitMb = opts.memoryLimitMb ?? 1024;

  // build (cached by code)
  const args = compileArgs(opts.lang, tool)?.map((a) => (a === 'main.rs' || a === 'main.c' ? PROGRAM_FILE[opts.lang] : a)) ?? null;
  const key = hash([opts.lang, tool.path, tool.version, 'program', opts.code, JSON.stringify(args)]);
  const dir = path.join(opts.cacheDir, 'build', `program-${opts.lang}-${key}`);
  if (!fs.existsSync(path.join(dir, '.ready'))) {
    const tmp = `${dir}.tmp-${crypto.randomBytes(6).toString('hex')}`;
    fs.mkdirSync(tmp, { recursive: true });
    try {
      fs.writeFileSync(path.join(tmp, PROGRAM_FILE[opts.lang]), opts.code);
      if (args) {
        const r = await exec(tool.path, args, tmp, COMPILE_TIMEOUT_MS);
        if (!r.ok) {
          const msg = r.timedOut ? `Compilation took longer than ${COMPILE_TIMEOUT_MS / 1000} s.` : cleanCompilerOutput(r.output, tmp);
          return { status: 'compile_error', ...empty, compileOutput: msg };
        }
      }
      fs.writeFileSync(path.join(tmp, '.ready'), '');
      try {
        fs.renameSync(tmp, dir);
      } catch {
        if (!fs.existsSync(path.join(dir, '.ready'))) return { status: 'internal_error', ...empty, message: `could not create ${dir}` };
      }
    } finally {
      removeDir(tmp);
    }
  }

  const runDir = path.join(opts.cacheDir, 'runs', crypto.randomBytes(8).toString('hex'));
  fs.mkdirSync(runDir, { recursive: true });
  try {
    const stdinPath = path.join(runDir, 'stdin.txt');
    const stdoutPath = path.join(runDir, 'stdout.txt');
    const stderrPath = path.join(runDir, 'stderr.txt');
    fs.writeFileSync(stdinPath, opts.stdin);
    const argv =
      opts.lang === 'python' ? [tool.path, ...tool.prefixArgs, '-B', '-X', 'utf8', PROGRAM_FILE.python] : [path.join(dir, EXE)];
    const r = await exec(
      opts.bbRun,
      ['--time-ms', String(timeLimitMs), '--mem-mb', String(memoryLimitMb), '--output-kb', '1024', '--stdout', stdoutPath, '--stderr', stderrPath, '--stdin', stdinPath, '--', ...argv],
      dir,
      timeLimitMs + 30_000,
    );
    let report: ProcessReport;
    try {
      report = JSON.parse(r.output.trim().split('\n').pop() ?? '') as ProcessReport;
    } catch {
      return { status: 'internal_error', ...empty, message: `bb-run failed: ${r.output.slice(0, 2000)}` };
    }
    const base = {
      stdout: readFileSafe(stdoutPath).replace(/\r\n/g, '\n'),
      stderr: cleanStderr(readFileSafe(stderrPath)),
      exitCode: report.exitCode,
      wallMs: report.wallMs,
      cpuMs: report.cpuMs,
      memoryKb: report.peakMemKb,
    };
    switch (report.status) {
      case 'exited':
        return report.exitCode === 0 ? { status: 'ok', ...base } : { status: 'runtime_error', ...base, message: crashDescription(report) };
      case 'signaled':
        return { status: 'runtime_error', ...base, message: crashDescription(report) };
      case 'tle':
        return { status: 'time_limit_exceeded', ...base, message: `Stopped after ${timeLimitMs / 1000} s.` };
      case 'mle':
        return { status: 'memory_limit_exceeded', ...base, message: `Used more than ${memoryLimitMb} MB of memory.` };
      case 'ole':
        return { status: 'output_limit_exceeded', ...base, message: 'The program printed more than 1 MB.' };
      default:
        return { status: 'internal_error', ...base, message: report.message ?? 'bb-run error' };
    }
  } finally {
    if (!process.env.BB_KEEP_RUNS) removeDir(runDir);
  }
}

// ---------------------------------------------------------------------------
// Debugging: build once with debug information and prepare one test case
// ---------------------------------------------------------------------------

export interface DebugRun {
  /** Build directory with the harness, the solution and (for Rust/C) the executable. */
  dir: string;
  /** Run folder with the test input and the result file. */
  runDir: string;
  /** Program and arguments that run the harness on the prepared case. */
  argv: string[];
  solutionPath: string;
  resultPath: string;
  nonce: string;
}

export async function prepareDebugRun(
  opts: Omit<ExecuteOptions, 'timeLimitMs' | 'memoryLimitMb' | 'measure' | 'debugBuild' | 'bbRun'>,
): Promise<DebugRun | { compileError: string } | { internal: string }> {
  const tool = opts.toolchains[opts.lang];
  if (!tool) return { internal: `No ${opts.lang} toolchain installed.` };
  const b = await build({ ...opts, timeLimitMs: 0, memoryLimitMb: 0, bbRun: '', debugBuild: true }, tool);
  if ('compileError' in b || 'internal' in b) return b;
  const h = harnessSource(opts.sig, opts.lang);
  // debug information records real paths (macOS: /var is a link to /private/var); breakpoints must match them
  const dir = fs.realpathSync(b.dir);
  const runDir = path.join(fs.realpathSync(opts.cacheDir), 'runs', `debug-${crypto.randomBytes(8).toString('hex')}`);
  fs.mkdirSync(runDir, { recursive: true });
  const testsPath = path.join(runDir, 'tests.txt');
  const resultPath = path.join(runDir, 'results.txt');
  fs.writeFileSync(testsPath, h.input === 'json' ? encodeJsonLines(opts.sig, opts.inputs) : encodeTokens(opts.sig, opts.inputs));
  fs.writeFileSync(resultPath, '');
  const nonce = crypto.randomBytes(8).toString('hex');
  return {
    dir,
    runDir,
    argv: [...runArgv(opts.lang, tool, dir), testsPath, resultPath, nonce],
    solutionPath: path.join(dir, h.solutionFile),
    resultPath,
    nonce,
  };
}

/** The first case's outcome from a result file written by the harness. */
export function readDebugResult(resultPath: string): { output: string } | { error: string } | null {
  const line = readFileSafe(resultPath).split('\n')[0] ?? '';
  if (line.startsWith('E ') || line.startsWith('C ')) return { error: String(parseJson(line.slice(2))) };
  const sp = line.indexOf(' ');
  return sp > 0 ? { output: line.slice(sp + 1) } : null;
}

export function removeDebugRun(run: DebugRun): void {
  removeDir(run.runDir);
}
