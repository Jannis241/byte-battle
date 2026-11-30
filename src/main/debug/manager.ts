/** The debug session of the app: build, start, forward events, evaluate the result. */

import { execFileSync } from 'node:child_process';
import type { Json } from '../../core/json';
import { LANGS } from '../../core/lang';
import { type DebugRun, prepareDebugRun, readDebugResult, removeDebugRun } from '../../core/runner';
import type { Toolchains } from '../../core/toolchains';
import type { DebugCommand, DebugEvent, DebugStartRequest, DebugVariable } from '../../shared/api';
import { formatValue } from '../../shared/format';
import type { Judge } from '../judge';
import { missingToolchainMessage } from '../judge';
import type { ProblemStore } from '../problems';
import { type Backend, type BackendEvent, LldbBackend, PythonBackend } from './backends';
import { debuggerInfo, findLldbDap } from './find';

export interface DebugDeps {
  problems: ProblemStore;
  judge: Judge;
  toolchains: () => Promise<Toolchains>;
  cacheDir: string;
  extraToolDirs: () => string[];
  emit: (e: DebugEvent) => void;
}

interface Session {
  paused: boolean;
  backend: Backend;
  run: DebugRun;
  req: DebugStartRequest;
  expected: Promise<Json | null>;
  userStopped: boolean;
  ended: boolean;
}

export class DebugManager {
  private session: Session | null = null;
  private sysroot: string | null | undefined;

  constructor(private readonly d: DebugDeps) {}

  async debuggers() {
    return debuggerInfo(await this.d.toolchains(), this.d.extraToolDirs());
  }

  private rustSysroot(toolchains: Toolchains): string | null {
    if (this.sysroot !== undefined) return this.sysroot;
    const rust = toolchains.rust;
    try {
      this.sysroot = rust ? execFileSync(rust.path, [...rust.prefixArgs, '--print', 'sysroot'], { encoding: 'utf8', timeout: 10_000 }).trim() : null;
    } catch {
      this.sysroot = null;
    }
    return this.sysroot;
  }

  async start(req: DebugStartRequest): Promise<{ ok: true } | { ok: false; message: string; compileOutput?: string }> {
    this.stop();
    if (!LANGS.includes(req.lang)) return { ok: false, message: 'Unknown language.' };
    const toolchains = await this.d.toolchains();
    if (!toolchains[req.lang]) return { ok: false, message: missingToolchainMessage(req.lang) };
    const problem = this.d.problems.get(req.slug);
    const invalid = await this.d.judge.checkCase(req.slug, req.input);
    if (invalid) return { ok: false, message: `This test case is not valid: ${invalid}` };
    const adapter = req.lang === 'python' ? null : findLldbDap(this.d.extraToolDirs());
    if (req.lang !== 'python' && !adapter) {
      const info = (await this.debuggers()).find((x) => x.lang === req.lang);
      return { ok: false, message: `No debugger for ${req.lang === 'rust' ? 'Rust' : 'C'} was found. ${info?.hint ?? ''}`.trim() };
    }

    const run = await prepareDebugRun({ sig: problem.sig, lang: req.lang, code: req.code, inputs: [req.input], toolchains, cacheDir: this.d.cacheDir });
    if ('compileError' in run) return { ok: false, message: 'Compile Error', compileOutput: run.compileError };
    if ('internal' in run) return { ok: false, message: run.internal };

    const breakpoints = [...new Set(req.breakpoints.filter((l) => Number.isInteger(l) && l > 0))];
    const emit = (e: BackendEvent) => this.backendEvent(session, e);
    const backend: Backend =
      req.lang === 'python'
        ? new PythonBackend(run, breakpoints, emit)
        : new LldbBackend(adapter!, req.lang, run, breakpoints, req.lang === 'rust' ? this.rustSysroot(toolchains) : null, emit);
    const session: Session = {
      backend,
      run,
      req,
      expected: this.d.judge
        .expectedFor(req.slug, req.lang, [req.input])
        .then((e) => e[0] ?? null)
        .catch(() => null),
      userStopped: false,
      ended: false,
      paused: false,
    };
    this.session = session;
    try {
      await backend.start();
    } catch (e) {
      backend.stop();
      this.session = null;
      return { ok: false, message: `The debugger could not be started: ${(e as Error).message}` };
    }
    return { ok: true };
  }

  private backendEvent(session: Session, e: BackendEvent): void {
    if (session.ended) return;
    if (e.type === 'stopped') session.paused = true;
    if (e.type === 'running') session.paused = false;
    if (e.type !== 'exited') {
      this.d.emit(e);
      return;
    }
    session.ended = true;
    if (this.session === session) this.session = null;
    void this.finish(session);
  }

  private async finish(s: Session): Promise<void> {
    const r = readDebugResult(s.run.resultPath);
    removeDebugRun(s.run);
    if (s.userStopped) return this.d.emit({ type: 'ended', outcome: { kind: 'stopped' } });
    if (!r) return this.d.emit({ type: 'ended', outcome: { kind: 'error', message: 'The program ended without an answer (it crashed or was killed).' } });
    if ('error' in r) return this.d.emit({ type: 'ended', outcome: { kind: 'error', message: r.error } });
    const expected = await s.expected;
    if (expected === null) {
      return this.d.emit({ type: 'ended', outcome: { kind: 'result', output: r.output, expected: '?', passed: false, reason: 'the expected answer could not be computed' } });
    }
    const cmp = await this.d.judge.compareCase(s.req.slug, s.req.input, r.output, expected);
    this.d.emit({
      type: 'ended',
      outcome: { kind: 'result', output: r.output, expected: formatValue(expected), passed: cmp.ok, ...(cmp.reason ? { reason: cmp.reason } : {}) },
    });
  }

  async command(cmd: DebugCommand): Promise<void> {
    if (!this.session?.paused) return;
    this.session.paused = false;
    await this.session.backend.resume(cmd);
  }

  /** A debug session exists: debugger keys go to it instead of the menu (F11 is "full screen" there). */
  get active(): boolean {
    return this.session !== null;
  }

  async variables(ref: number): Promise<DebugVariable[]> {
    return this.session ? this.session.backend.variables(ref) : [];
  }

  async setBreakpoints(lines: number[]): Promise<void> {
    await this.session?.backend.setBreakpoints([...new Set(lines.filter((l) => Number.isInteger(l) && l > 0))]);
  }

  stop(): void {
    const s = this.session;
    if (!s) return;
    s.userStopped = true;
    s.backend.stop();
  }
}
