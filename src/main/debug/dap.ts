/** A minimal Debug Adapter Protocol client over a child process' stdio. */

import { type ChildProcess, spawn } from 'node:child_process';
import fs from 'node:fs';
import { readMessages, writeMessage } from '../lsp/framing';

export interface DapMessage {
  seq: number;
  type: 'request' | 'response' | 'event';
  command?: string;
  event?: string;
  request_seq?: number;
  success?: boolean;
  message?: string;
  body?: Record<string, unknown>;
  arguments?: unknown;
}

/** BB_DEBUG_LOG=<file> records all debugger traffic (for finding problems). */
function log(direction: string, msg: unknown): void {
  const file = process.env.BB_DEBUG_LOG;
  if (file) fs.appendFileSync(file, `${new Date().toISOString()} ${direction} ${typeof msg === 'string' ? msg : JSON.stringify(msg)}\n`);
}

export class DapClient {
  private readonly proc: ChildProcess;
  private seq = 1;
  private readonly pending = new Map<number, { resolve: (m: DapMessage) => void; reject: (e: Error) => void }>();
  private closed = false;

  constructor(
    command: string,
    args: string[],
    private readonly onEvent: (e: DapMessage) => void,
    onExit: (code: number | null) => void,
  ) {
    this.proc = spawn(command, args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    readMessages(this.proc.stdout!, (m) => this.receive(m as unknown as DapMessage));
    this.proc.stderr!.on('data', (d: Buffer) => log('stderr', d.toString('utf8')));
    log('spawn', [command, ...args]);
    this.proc.on('error', () => this.fail('The debugger could not be started.'));
    this.proc.on('exit', (code, signal) => {
      this.fail(`The debugger stopped (${signal ?? `exit code ${code}`}).`);
      onExit(code);
    });
  }

  private fail(message: string): void {
    this.closed = true;
    for (const p of this.pending.values()) p.reject(new Error(message));
    this.pending.clear();
  }

  private receive(m: DapMessage): void {
    log('<-', m);
    if (m.type === 'response' && m.request_seq !== undefined) {
      const p = this.pending.get(m.request_seq);
      this.pending.delete(m.request_seq);
      if (!p) return;
      if (m.success) p.resolve(m);
      else p.reject(new Error(m.message || `${m.command} failed`));
    } else if (m.type === 'event') {
      this.onEvent(m);
    } else if (m.type === 'request') {
      // reverse requests (runInTerminal, startDebugging) are not supported
      writeMessage(this.proc.stdin!, { seq: this.seq++, type: 'response', request_seq: m.seq, command: m.command, success: false } as never);
    }
  }

  request<T = Record<string, unknown>>(command: string, args: unknown = {}): Promise<T> {
    if (this.closed) return Promise.reject(new Error('The debugger is not running.'));
    const seq = this.seq++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(seq, { resolve: (m) => resolve((m.body ?? {}) as T), reject });
      log('->', { seq, command, arguments: args });
      writeMessage(this.proc.stdin!, { seq, type: 'request', command, arguments: args } as never);
    });
  }

  kill(): void {
    this.closed = true;
    this.proc.kill();
  }
}
