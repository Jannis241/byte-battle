/** One running language server, connected to a client through the proxy. No Electron dependency. */

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { readMessages, writeMessage } from './framing';
import { type LspMessage, LspProxy } from './proxy';
import type { ServerSpec } from './servers';

export interface SessionEvents {
  onInitialized?: () => void;
  onExit?: (detail: string) => void;
}

export interface Session {
  fromClient(msg: LspMessage): void;
  stop(): void;
}

export function startSession(spec: ServerSpec, toClient: (msg: LspMessage) => void, events: SessionEvents = {}): Session {
  const proc = spawn(spec.command, spec.args, {
    env: spec.env,
    cwd: spec.workspaceDir,
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let stderr = '';
  let stopped = false;
  // BB_LSP_DEBUG=1 writes every message and the server's stderr to <workspace>/../<ext>.log
  const logFile = process.env.BB_LSP_DEBUG ? path.join(path.dirname(spec.workspaceDir), `${spec.ext}.log`) : null;
  const log = (line: string) => {
    if (logFile) fs.appendFileSync(logFile, `${new Date().toISOString()} ${line.slice(0, 4000)}\n`);
  };
  log(`start ${spec.command} ${spec.args.join(' ')} (cwd ${spec.workspaceDir})`);
  proc.stderr.on('data', (d: Buffer) => {
    stderr = (stderr + d.toString('utf8')).slice(-4000);
    log(`stderr ${d.toString('utf8')}`);
  });
  proc.stdin.on('error', () => {
    // the server went away; reported through 'exit'
  });

  const proxy = new LspProxy({
    ext: spec.ext,
    workspaceDir: spec.workspaceDir,
    ...(spec.appendix ? { appendix: spec.appendix } : {}),
    ...(spec.initializationOptions !== undefined ? { initializationOptions: spec.initializationOptions } : {}),
    ...(spec.configuration ? { configuration: spec.configuration } : {}),
    ...(spec.dropCapabilities ? { dropCapabilities: spec.dropCapabilities } : {}),
    ...(spec.extraDiagnostics ? { extraDiagnostics: spec.extraDiagnostics } : {}),
    toServer: (m) => {
      log(`-> ${JSON.stringify(m)}`);
      if (!proc.stdin.destroyed) writeMessage(proc.stdin, m);
    },
    toClient,
    ...(events.onInitialized ? { onInitialized: events.onInitialized } : {}),
  });
  readMessages(proc.stdout, (m) => {
    log(`<- ${JSON.stringify(m)}`);
    proxy.fromServer(m);
  });

  let exited = false;
  const report = (detail: string) => {
    if (exited) return;
    exited = true;
    if (!stopped) events.onExit?.(detail);
  };
  proc.on('error', (e) => report(`${spec.name} could not be started: ${e.message}`));
  proc.on('exit', (code, signal) => {
    log(`exit ${signal ?? code}`);
    const tail = stderr.trim().split('\n').slice(-5).join('\n');
    report(`${spec.name} stopped (${signal ?? `exit code ${code}`})${tail ? `:\n${tail}` : ''}`);
  });

  return {
    fromClient: (msg) => proxy.fromClient(msg),
    stop: () => {
      stopped = true;
      if (proc.exitCode === null && !proc.killed) proc.kill();
    },
  };
}
