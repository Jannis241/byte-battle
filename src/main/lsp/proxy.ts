/**
 * Sits between Monaco's LSP client (in the renderer) and one language server.
 *
 * - The editor uses virtual document URIs (inmemory://bb/<slug>/solution.<ext>); the
 *   server sees real files in its workspace folder. URIs are translated both ways.
 * - Monaco's client sends every open document to every server: documents of other
 *   languages are filtered out, requests for them are answered with an empty result.
 * - The client sends no workspace or initialization options: they are added here.
 * - Server-side requests the client cannot answer (configuration, progress) are
 *   answered here.
 * - Optionally an appendix (the Rust prelude) is added to the end of every document;
 *   results that point into the appendix are removed.
 *
 * No Electron dependency – the manager wires it to processes and message ports.
 */

import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export interface LspMessage {
  jsonrpc: '2.0';
  id?: number | string | null;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: unknown;
}

export interface ProxyOptions {
  /** File extension of the documents this server handles ("py", "rs", "c"). */
  ext: string;
  /** Workspace folder of the server; documents live at <workspace>/<slug>/solution.<ext>. */
  workspaceDir: string;
  /** Appended to every document before the server sees it. */
  appendix?: string;
  initializationOptions?: unknown;
  /** Answers workspace/configuration for a section. */
  configuration?: (section: string | undefined) => unknown;
  /** Server capabilities hidden from the client. */
  dropCapabilities?: string[];
  toServer: (msg: LspMessage) => void;
  toClient: (msg: LspMessage) => void;
  /** Called when the server answered the initialize request. */
  onInitialized?: () => void;
  /**
   * Additional diagnostics (e.g. from the real compiler) for a document; called with
   * the full text the server sees, debounced after every change. Merged with the
   * server's own diagnostics.
   */
  extraDiagnostics?: (uri: string, text: string) => Promise<Diagnostic[]>;
  /** Debounce for extraDiagnostics (ms). */
  extraDiagnosticsDelayMs?: number;
}

export interface Diagnostic {
  range: Range;
  severity?: number;
  code?: string | number;
  source?: string;
  message: string;
}

export const VIRTUAL_PREFIX = 'inmemory://bb/';

interface Position {
  line: number;
  character: number;
}
export interface Range {
  start: Position;
  end: Position;
}
interface ContentChange {
  range?: Range;
  text: string;
}

/** Applies one LSP content change (positions in UTF-16 code units, like JS strings). */
export function applyChange(text: string, change: ContentChange): string {
  if (!change.range) return change.text;
  const offset = (p: Position) => {
    let line = 0;
    let i = 0;
    while (line < p.line) {
      const nl = text.indexOf('\n', i);
      if (nl < 0) return text.length;
      i = nl + 1;
      line++;
    }
    const lineEnd = text.indexOf('\n', i);
    const max = lineEnd < 0 ? text.length : lineEnd;
    return Math.min(i + p.character, max);
  };
  const start = offset(change.range.start);
  const end = offset(change.range.end);
  return text.slice(0, start) + change.text + text.slice(end);
}

function lineCount(text: string): number {
  let n = 1;
  for (let i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) n++;
  return n;
}

/** Empty result for a request about a document this server does not handle. */
function emptyResult(method: string): unknown {
  if (method === 'textDocument/diagnostic') return { kind: 'full', items: [] };
  return null;
}

/** Replaces strings (and object keys) recursively. */
function mapStrings(value: unknown, f: (s: string) => string): unknown {
  if (typeof value === 'string') return f(value);
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, f));
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[f(k)] = mapStrings(v, f);
    return out;
  }
  return value;
}

function firstLine(item: unknown): number | undefined {
  if (item === null || typeof item !== 'object') return undefined;
  const o = item as { range?: Range; position?: Position; location?: { range?: Range } };
  return o.range?.start?.line ?? o.position?.line ?? o.location?.range?.start?.line;
}

export class LspProxy {
  private readonly docs = new Map<string, string>(); // virtual uri -> user text (only with appendix)
  private readonly pending = new Map<number | string, { method: string; uri?: string }>();
  private readonly serverDiagnostics = new Map<string, Diagnostic[]>();
  private readonly extraDiagnostics = new Map<string, Diagnostic[]>();
  private readonly checkTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private readonly checkVersions = new Map<string, number>();
  private readonly rootUri: string;
  private readonly rootPath: string;
  private readonly appendixLines: number;

  constructor(private readonly o: ProxyOptions) {
    this.rootPath = path.resolve(o.workspaceDir);
    this.rootUri = pathToFileURL(this.rootPath).href;
    this.appendixLines = o.appendix ? lineCount(o.appendix) : 0;
  }

  private owns(uri: string): boolean {
    return uri.startsWith(VIRTUAL_PREFIX) && uri.endsWith(`.${this.o.ext}`);
  }

  toRealUri(virtual: string): string {
    const rel = virtual.slice(VIRTUAL_PREFIX.length);
    return pathToFileURL(path.join(this.rootPath, ...rel.split('/'))).href;
  }

  toVirtualUri(real: string): string | undefined {
    let p: string;
    try {
      p = fileURLToPath(real);
    } catch {
      return undefined;
    }
    const rel = path.relative(this.rootPath, p);
    const inside = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
    if (!inside) return undefined;
    return VIRTUAL_PREFIX + rel.split(path.sep).join('/');
  }

  private userLines(virtualUri: string): number | undefined {
    const text = this.docs.get(virtualUri);
    return text === undefined ? undefined : lineCount(text);
  }

  // client -> server ------------------------------------------------------------

  fromClient(msg: LspMessage): void {
    const params = msg.params as { textDocument?: { uri?: string; text?: string }; contentChanges?: ContentChange[] } | undefined;
    const uri = params?.textDocument?.uri;
    if (typeof uri === 'string' && !this.owns(uri)) {
      if (msg.method && msg.id !== undefined && msg.id !== null) {
        this.o.toClient({ jsonrpc: '2.0', id: msg.id, result: emptyResult(msg.method) });
      }
      return;
    }

    let out: LspMessage = msg;
    if (msg.method === 'initialize') out = this.patchInitialize(msg);

    if (this.o.appendix && typeof uri === 'string') {
      if (msg.method === 'textDocument/didOpen' && typeof params?.textDocument?.text === 'string') {
        this.docs.set(uri, params.textDocument.text);
        out = { ...msg, params: { ...params, textDocument: { ...params.textDocument, text: params.textDocument.text + this.o.appendix } } };
        this.scheduleCheck(uri);
      } else if (msg.method === 'textDocument/didChange' && params?.contentChanges) {
        let text = this.docs.get(uri) ?? '';
        const changes = params.contentChanges.map((c) => {
          text = applyChange(text, c);
          // a full replacement must carry the appendix again
          return c.range ? c : { text: c.text + this.o.appendix };
        });
        this.docs.set(uri, text);
        out = { ...msg, params: { ...params, contentChanges: changes } };
        this.scheduleCheck(uri);
      } else if (msg.method === 'textDocument/didClose') {
        this.docs.delete(uri);
        const t = this.checkTimers.get(uri);
        if (t) clearTimeout(t);
        this.checkTimers.delete(uri);
        this.serverDiagnostics.delete(uri);
        this.extraDiagnostics.delete(uri);
      }
    }

    if (msg.method && msg.id !== undefined && msg.id !== null) {
      this.pending.set(msg.id, { method: msg.method, ...(typeof uri === 'string' ? { uri } : {}) });
    }
    this.o.toServer(mapStrings(out, (s) => (s.startsWith(VIRTUAL_PREFIX) ? this.toRealUri(s) : s)) as LspMessage);
  }

  private patchInitialize(msg: LspMessage): LspMessage {
    const params = { ...((msg.params as Record<string, unknown>) ?? {}) };
    const caps = { ...((params.capabilities as Record<string, unknown>) ?? {}) };
    caps.workspace = { ...((caps.workspace as Record<string, unknown>) ?? {}), configuration: true, workspaceFolders: true };
    params.capabilities = caps;
    params.rootUri = this.rootUri;
    params.rootPath = this.rootPath;
    params.workspaceFolders = [{ uri: this.rootUri, name: 'byte-battle' }];
    if (this.o.initializationOptions !== undefined) params.initializationOptions = this.o.initializationOptions;
    return { ...msg, params };
  }

  // server -> client ------------------------------------------------------------

  fromServer(msg: LspMessage): void {
    const mapped = mapStrings(msg, (s) => (s.startsWith('file:') ? (this.toVirtualUri(s) ?? s) : s)) as LspMessage;

    // requests from the server
    if (mapped.method && mapped.id !== undefined && mapped.id !== null) {
      const reply = (result: unknown) => this.o.toServer({ jsonrpc: '2.0', id: mapped.id!, result });
      switch (mapped.method) {
        case 'workspace/configuration': {
          const items = ((mapped.params as { items?: { section?: string }[] })?.items ?? []).map((i) => i.section);
          reply(items.map((s) => this.o.configuration?.(s) ?? null));
          return;
        }
        case 'workspace/workspaceFolders':
          reply([{ uri: this.rootUri, name: 'byte-battle' }]);
          return;
        case 'window/workDoneProgress/create':
        case 'window/showMessageRequest':
          reply(null);
          return;
        default:
          // "please re-request X" (diagnostics, inlay hints, semantic tokens …): Monaco's client
          // has no handler and answers with an error, which makes Pyright exit. The client
          // re-requests on every edit anyway.
          if (/^workspace\/[A-Za-z]+\/refresh$/.test(mapped.method)) {
            reply(null);
            return;
          }
          this.o.toClient(mapped); // e.g. client/registerCapability, workspace/applyEdit
          return;
      }
    }

    // notifications from the server
    if (mapped.method) {
      if (mapped.method === '$/progress' || mapped.method === 'window/logMessage' || mapped.method === 'telemetry/event') return;
      if (mapped.method === 'textDocument/publishDiagnostics') {
        const p = mapped.params as { uri: string; diagnostics: { range: Range }[] };
        if (!this.owns(p.uri)) return; // e.g. diagnostics for the workspace files themselves
        if (this.docs.has(p.uri)) {
          this.serverDiagnostics.set(p.uri, p.diagnostics as Diagnostic[]);
          this.publish(p.uri);
          return;
        }
      }
      this.o.toClient(mapped);
      return;
    }

    // responses to client requests
    if (mapped.id !== undefined && mapped.id !== null) {
      const req = this.pending.get(mapped.id);
      this.pending.delete(mapped.id);
      let result = mapped.result;
      if (req?.method === 'initialize' && mapped.error === undefined) this.o.onInitialized?.();
      if (req?.method === 'initialize' && result && typeof result === 'object' && this.o.dropCapabilities?.length) {
        const r = result as { capabilities?: Record<string, unknown> };
        const capabilities = { ...(r.capabilities ?? {}) };
        for (const c of this.o.dropCapabilities) delete capabilities[c];
        result = { ...r, capabilities };
      }
      if (req?.uri && Array.isArray(result)) {
        const lines = this.userLines(req.uri);
        if (lines !== undefined) result = result.filter((item) => (firstLine(item) ?? 0) < lines);
      }
      this.o.toClient(result === mapped.result ? mapped : { ...mapped, result });
    }
  }

  // compiler diagnostics ------------------------------------------------------------

  private scheduleCheck(uri: string): void {
    if (!this.o.extraDiagnostics) return;
    const old = this.checkTimers.get(uri);
    if (old) clearTimeout(old);
    const version = (this.checkVersions.get(uri) ?? 0) + 1;
    this.checkVersions.set(uri, version);
    this.checkTimers.set(
      uri,
      setTimeout(() => {
        this.checkTimers.delete(uri);
        const text = this.docs.get(uri);
        if (text === undefined) return;
        this.o.extraDiagnostics!(uri, text + (this.o.appendix ?? '')).then(
          (diags) => {
            // only the result for the latest text counts
            if (this.checkVersions.get(uri) !== version || !this.docs.has(uri)) return;
            this.extraDiagnostics.set(uri, diags);
            this.publish(uri);
          },
          () => {
            // a failing check must not break editing
          },
        );
      }, this.o.extraDiagnosticsDelayMs ?? 500),
    );
  }

  /** Server diagnostics + compiler diagnostics, without anything inside the appendix. */
  private publish(uri: string): void {
    const lines = this.userLines(uri) ?? Number.MAX_SAFE_INTEGER;
    const extra = (this.extraDiagnostics.get(uri) ?? []).filter((d) => d.range.start.line < lines);
    // the compiler is authoritative: drop server diagnostics on lines it already reports errors for
    const errorLines = new Set(extra.filter((d) => d.severity === 1).map((d) => d.range.start.line));
    const server = (this.serverDiagnostics.get(uri) ?? []).filter((d) => d.range.start.line < lines && !errorLines.has(d.range.start.line));
    this.o.toClient({ jsonrpc: '2.0', method: 'textDocument/publishDiagnostics', params: { uri, diagnostics: [...server, ...extra] } });
  }

}
