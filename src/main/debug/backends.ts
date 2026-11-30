/**
 * Debug backends with one interface: Python (Byte Battle's own tracer over a socket)
 * and Rust/C (lldb-dap over the Debug Adapter Protocol).
 */

import { type ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import type { DebugRun } from '../../core/runner';
import type { DebugCommand, DebugFrame, DebugVariable } from '../../shared/api';
import { DapClient, type DapMessage } from './dap';
import { PYTHON_TRACER } from './python-tracer';

export type BackendEvent =
  | { type: 'stopped'; reason: 'breakpoint' | 'step' | 'exception' | 'pause'; text?: string; frames: DebugFrame[] }
  | { type: 'running' }
  | { type: 'output'; text: string }
  | { type: 'exited' };

export interface Backend {
  start(): Promise<void>;
  setBreakpoints(lines: number[]): Promise<void>;
  resume(cmd: DebugCommand): Promise<void>;
  variables(ref: number): Promise<DebugVariable[]>;
  stop(): void;
}

/** Removes the harness' case separators from the program output. */
function cleanOutput(text: string, nonce: string): string {
  return text.split(`\x1fBBSEP${nonce}\x1f`).join('').replace(/\r\n/g, '\n');
}

// ---------------------------------------------------------------------------
// Python
// ---------------------------------------------------------------------------

export class PythonBackend implements Backend {
  private server: net.Server | null = null;
  private socket: net.Socket | null = null;
  private proc: ChildProcess | null = null;
  private nextId = 1;
  private readonly pending = new Map<number, (vars: DebugVariable[]) => void>();
  private exited = false;

  constructor(
    private readonly run: DebugRun,
    private readonly breakpoints: number[],
    private readonly emit: (e: BackendEvent) => void,
  ) {}

  async start(): Promise<void> {
    const server = net.createServer((socket) => this.attach(socket));
    this.server = server;
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject);
      server.listen(0, '127.0.0.1', () => resolve());
    });
    const port = (server.address() as net.AddressInfo).port;
    const tracer = path.join(this.run.runDir, 'bb_debug.py');
    fs.writeFileSync(tracer, PYTHON_TRACER);
    const argv = [...this.run.argv];
    // -u: unbuffered, so that printed output shows up while the program is paused
    argv.splice(argv.indexOf('harness.py'), 0, '-u', tracer);
    const proc = spawn(argv[0]!, argv.slice(1), {
      cwd: this.run.dir,
      env: { ...process.env, BB_DEBUG_PORT: String(port), BB_DEBUG_BREAKPOINTS: JSON.stringify(this.breakpoints) },
      windowsHide: true,
    });
    this.proc = proc;
    proc.stdout!.on('data', (d: Buffer) => this.output(d.toString('utf8')));
    proc.stderr!.on('data', (d: Buffer) => this.output(d.toString('utf8')));
    proc.on('exit', () => this.finish());
    proc.on('error', () => this.finish());
  }

  private output(text: string): void {
    const clean = cleanOutput(text, this.run.nonce);
    if (clean) this.emit({ type: 'output', text: clean });
  }

  private attach(socket: net.Socket): void {
    this.socket = socket;
    let buffer = '';
    socket.setEncoding('utf8');
    socket.on('data', (chunk: string) => {
      buffer += chunk;
      let nl: number;
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl);
        buffer = buffer.slice(nl + 1);
        if (line.trim()) this.message(JSON.parse(line) as Record<string, unknown>);
      }
    });
    socket.on('error', () => {
      // the process ends; 'exit' finishes the session
    });
  }

  private message(m: Record<string, unknown>): void {
    if (m.event === 'stopped') {
      this.emit({
        type: 'stopped',
        reason: (m.reason as 'breakpoint' | 'step' | 'exception') ?? 'step',
        ...(m.text ? { text: String(m.text) } : {}),
        frames: m.frames as DebugFrame[],
      });
    } else if (m.event === 'variables') {
      this.pending.get(m.id as number)?.(m.vars as DebugVariable[]);
      this.pending.delete(m.id as number);
    }
  }

  private send(msg: unknown): void {
    this.socket?.write(`${JSON.stringify(msg)}\n`);
  }

  async setBreakpoints(lines: number[]): Promise<void> {
    this.send({ cmd: 'breakpoints', lines });
  }

  async resume(cmd: DebugCommand): Promise<void> {
    this.emit({ type: 'running' });
    this.send({ cmd });
  }

  variables(ref: number): Promise<DebugVariable[]> {
    if (!this.socket || this.exited) return Promise.resolve([]);
    const id = this.nextId++;
    return new Promise((resolve) => {
      this.pending.set(id, resolve);
      this.send({ cmd: 'variables', id, ref });
      setTimeout(() => {
        if (this.pending.delete(id)) resolve([]);
      }, 10_000);
    });
  }

  private finish(): void {
    if (this.exited) return;
    this.exited = true;
    for (const resolve of this.pending.values()) resolve([]);
    this.pending.clear();
    this.socket?.destroy();
    this.server?.close();
    this.emit({ type: 'exited' });
  }

  stop(): void {
    if (this.proc && this.proc.exitCode === null) this.proc.kill();
    else this.finish();
  }
}

// ---------------------------------------------------------------------------
// Rust and C with lldb-dap
// ---------------------------------------------------------------------------

/** Short, readable type names for the variables view. */
export function cleanType(t: string): string {
  return t
    .replace(/, alloc::alloc::Global/g, '')
    .replace(/, std::hash::random::RandomState/g, '')
    .replace(/\b(?:alloc|core|std)::(?:[a-z_]+::)+/g, '')
    .replace(/\bunsigned long\b/g, 'usize');
}

/** "main::Solution::pair_sum::h8e80d2000bb4bc23" → "Solution::pair_sum" */
export function cleanFrameName(name: string): string {
  return name.replace(/::h[0-9a-f]{16}$/, '').replace(/^main::/, '');
}

const SIZE_SUMMARY = /^size=(\d+)$/;

export class LldbBackend implements Backend {
  private dap: DapClient | null = null;
  private threadId = 0;
  /** locals reference → DAP frame id (for evaluating C arrays) */
  private readonly scopeFrames = new Map<number, number>();
  private exited = false;
  private initialized: Promise<void>;
  private markInitialized!: () => void;
  private readonly solutionName: string;

  constructor(
    private readonly adapter: string,
    private readonly lang: 'rust' | 'c',
    private readonly run: DebugRun,
    private readonly breakpoints: number[],
    private readonly rustSysroot: string | null,
    private readonly emit: (e: BackendEvent) => void,
  ) {
    this.initialized = new Promise((resolve) => (this.markInitialized = resolve));
    this.solutionName = path.basename(run.solutionPath);
  }

  async start(): Promise<void> {
    const dap = new DapClient(
      this.adapter,
      [],
      (e) => void this.event(e),
      () => this.finish(),
    );
    this.dap = dap;
    await dap.request('initialize', {
      clientID: 'byte-battle',
      adapterID: 'lldb-dap',
      linesStartAt1: true,
      columnsStartAt1: true,
      pathFormat: 'path',
      supportsVariableType: true,
    });
    const initCommands = ['settings set target.process.thread.step-avoid-regexp "^(std|core|alloc)::"'];
    if (this.lang === 'rust' && this.rustSysroot) {
      const etc = path.join(this.rustSysroot, 'lib', 'rustlib', 'etc');
      if (fs.existsSync(path.join(etc, 'lldb_lookup.py'))) {
        initCommands.push(`command script import "${path.join(etc, 'lldb_lookup.py')}"`, `command source -s 0 "${path.join(etc, 'lldb_commands')}"`);
      }
    }
    const launched = dap.request('launch', {
      program: this.run.argv[0],
      args: this.run.argv.slice(1),
      cwd: this.run.dir,
      stopOnEntry: false,
      initCommands,
    });
    await Promise.race([this.initialized, launched]);
    await this.initialized;
    await this.setBreakpoints(this.breakpoints);
    await dap.request('configurationDone');
    await launched;
  }

  private async event(e: DapMessage): Promise<void> {
    const body = (e.body ?? {}) as Record<string, unknown>;
    switch (e.event) {
      case 'initialized':
        this.markInitialized();
        return;
      case 'output':
        if (body.category === 'stdout' || body.category === 'stderr') {
          const text = cleanOutput(String(body.output ?? ''), this.run.nonce);
          if (text) this.emit({ type: 'output', text });
        }
        return;
      case 'stopped': {
        this.threadId = Number(body.threadId ?? this.threadId);
        const frames = await this.frames().catch(() => []);
        if (frames.length === 0) {
          // stopped outside the solution (e.g. after stepping out of it): keep going
          await this.dap?.request('continue', { threadId: this.threadId }).catch(() => {});
          return;
        }
        const reason = body.reason === 'breakpoint' ? 'breakpoint' : body.reason === 'exception' || body.reason === 'signal' ? 'exception' : body.reason === 'pause' ? 'pause' : 'step';
        const text = (body.description ?? body.text) as string | undefined;
        this.emit({ type: 'stopped', reason, ...(reason === 'exception' && text ? { text } : {}), frames });
        return;
      }
      case 'exited':
      case 'terminated':
        this.finish();
        return;
    }
  }

  private async frames(): Promise<DebugFrame[]> {
    const dap = this.dap!;
    const st = await dap.request<{ stackFrames: { id: number; name: string; line: number; source?: { path?: string; name?: string } }[] }>('stackTrace', {
      threadId: this.threadId,
      startFrame: 0,
      levels: 64,
    });
    this.scopeFrames.clear();
    const mine = st.stackFrames.filter((f) => path.basename(f.source?.path ?? f.source?.name ?? '') === this.solutionName);
    const out: DebugFrame[] = [];
    for (const f of mine) {
      const scopes = await dap.request<{ scopes: { name: string; variablesReference: number }[] }>('scopes', { frameId: f.id });
      const locals = scopes.scopes.find((s) => /^locals?$/i.test(s.name))?.variablesReference ?? scopes.scopes[0]?.variablesReference ?? 0;
      if (locals) this.scopeFrames.set(locals, f.id);
      out.push({ id: f.id, name: cleanFrameName(f.name), line: f.line, locals });
    }
    return out;
  }

  async setBreakpoints(lines: number[]): Promise<void> {
    await this.dap?.request('setBreakpoints', { source: { path: this.run.solutionPath }, breakpoints: lines.map((line) => ({ line })) });
  }

  async resume(cmd: DebugCommand): Promise<void> {
    this.emit({ type: 'running' });
    await this.dap?.request(cmd, { threadId: this.threadId });
  }

  async variables(ref: number): Promise<DebugVariable[]> {
    const dap = this.dap;
    if (!dap || this.exited) return [];
    const r = await dap.request<{ variables: { name: string; value: string; type?: string; variablesReference: number }[] }>('variables', {
      variablesReference: ref,
    });
    const vars: DebugVariable[] = r.variables.map((v) => ({ name: v.name, value: v.value, type: cleanType(v.type ?? ''), ref: v.variablesReference }));
    const frameId = this.scopeFrames.get(ref);
    for (const v of vars) {
      // C: show "int *nums" next to "int numsSize" as the array it points to
      if (this.lang === 'c' && frameId !== undefined) {
        const size = vars.find((s) => s.name === `${v.name}Size`);
        const elem = /^(.+?)\s*\*$/.exec(v.type)?.[1];
        const n = size ? Number(size.value) : NaN;
        if (elem && elem !== 'char' && Number.isInteger(n) && n > 0 && n <= 100_000) {
          const e = await dap
            .request<{ result: string; variablesReference: number }>('evaluate', { expression: `*(${elem}(*)[${n}])${v.name}`, frameId, context: 'watch' })
            .catch(() => null);
          if (e && e.variablesReference) {
            v.ref = e.variablesReference;
            v.type = `${elem}[${n}]`;
            v.value = await this.preview(e.variablesReference, n);
          }
        }
      }
      // Rust collections: "size=4" → "[4, 9, 1, 7]"
      const m = SIZE_SUMMARY.exec(v.value);
      if (m && v.ref > 0 && Number(m[1]) <= 50) v.value = await this.preview(v.ref, Number(m[1]));
    }
    return vars;
  }

  private async preview(ref: number, count: number): Promise<string> {
    const r = await this.dap!.request<{ variables: { value: string }[] }>('variables', { variablesReference: ref, start: 0, count: Math.min(count, 20) }).catch(() => null);
    if (!r) return `size=${count}`;
    const items = r.variables.slice(0, 20).map((x) => x.value);
    return `[${items.join(', ')}${count > 20 ? ', …' : ''}]`;
  }

  private finish(): void {
    if (this.exited) return;
    this.exited = true;
    this.emit({ type: 'exited' });
    setTimeout(() => this.dap?.kill(), 200);
  }

  stop(): void {
    if (!this.dap || this.exited) return this.finish();
    void this.dap.request('disconnect', { terminateDebuggee: true }).catch(() => {});
    setTimeout(() => this.finish(), 1500);
  }
}
