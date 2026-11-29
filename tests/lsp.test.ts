/**
 * Language-server layer: the proxy on its own, and the real servers (Pyright,
 * rust-analyzer, clangd) behind it, driven like Monaco's LSP client drives them.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import type { Lang } from '../src/core/lang';
import { type LspMessage, LspProxy, VIRTUAL_PREFIX, applyChange } from '../src/main/lsp/proxy';
import { type ServerLocations, findClangd, serverSpec } from '../src/main/lsp/servers';
import { startSession } from '../src/main/lsp/session';
import { REPO_ROOT, toolchains } from './helpers';

// ---------------------------------------------------------------------------
// proxy unit tests
// ---------------------------------------------------------------------------

function proxyHarness(opts: Partial<ConstructorParameters<typeof LspProxy>[0]> = {}) {
  const ws = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-proxy-'));
  const toServer: LspMessage[] = [];
  const toClient: LspMessage[] = [];
  const proxy = new LspProxy({
    ext: 'rs',
    workspaceDir: ws,
    toServer: (m) => toServer.push(m),
    toClient: (m) => toClient.push(m),
    ...opts,
  });
  return { ws, proxy, toServer, toClient };
}

describe('lsp proxy', () => {
  it('applies incremental changes', () => {
    expect(applyChange('abc\ndef', { range: { start: { line: 1, character: 1 }, end: { line: 1, character: 2 } }, text: 'X' })).toBe('abc\ndXf');
    expect(applyChange('abc', { range: { start: { line: 0, character: 3 }, end: { line: 0, character: 3 } }, text: '\nnew' })).toBe('abc\nnew');
    expect(applyChange('a\nb', { text: 'full' })).toBe('full');
  });

  it('maps virtual URIs to workspace files and back', () => {
    const { ws, proxy } = proxyHarness();
    const real = proxy.toRealUri(`${VIRTUAL_PREFIX}pair-sum/solution.rs`);
    expect(real).toBe(pathToFileURL(path.join(ws, 'pair-sum', 'solution.rs')).href);
    expect(proxy.toVirtualUri(real)).toBe(`${VIRTUAL_PREFIX}pair-sum/solution.rs`);
    expect(proxy.toVirtualUri(pathToFileURL('/somewhere/else.rs').href)).toBeUndefined();
  });

  it('adds workspace and options to initialize', () => {
    const { ws, proxy, toServer } = proxyHarness({ initializationOptions: { a: 1 } });
    proxy.fromClient({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { rootUri: null, capabilities: {} } });
    const p = toServer[0]!.params as { rootUri: string; workspaceFolders: { uri: string }[]; initializationOptions: unknown; capabilities: { workspace: { configuration: boolean } } };
    expect(p.rootUri).toBe(pathToFileURL(ws).href);
    expect(p.workspaceFolders[0]!.uri).toBe(pathToFileURL(ws).href);
    expect(p.initializationOptions).toEqual({ a: 1 });
    expect(p.capabilities.workspace.configuration).toBe(true);
  });

  it('ignores documents of other languages and answers their requests with empty results', () => {
    const { proxy, toServer, toClient } = proxyHarness();
    proxy.fromClient({ jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument: { uri: `${VIRTUAL_PREFIX}x/solution.py`, text: 'x' } } });
    proxy.fromClient({ jsonrpc: '2.0', id: 7, method: 'textDocument/completion', params: { textDocument: { uri: `${VIRTUAL_PREFIX}x/solution.py` } } });
    proxy.fromClient({ jsonrpc: '2.0', id: 8, method: 'textDocument/diagnostic', params: { textDocument: { uri: `${VIRTUAL_PREFIX}x/solution.c` } } });
    expect(toServer).toHaveLength(0);
    expect(toClient).toEqual([
      { jsonrpc: '2.0', id: 7, result: null },
      { jsonrpc: '2.0', id: 8, result: { kind: 'full', items: [] } },
    ]);
  });

  it('appends the appendix and hides results that point into it', () => {
    const { ws, proxy, toServer, toClient } = proxyHarness({ appendix: '\n\n// hidden\nstruct Hidden;\n' });
    const uri = `${VIRTUAL_PREFIX}p/solution.rs`;
    const real = pathToFileURL(path.join(ws, 'p', 'solution.rs')).href;
    proxy.fromClient({ jsonrpc: '2.0', method: 'textDocument/didOpen', params: { textDocument: { uri, text: 'fn a() {}' } } });
    expect((toServer[0]!.params as { textDocument: { text: string } }).textDocument.text).toBe('fn a() {}\n\n// hidden\nstruct Hidden;\n');
    proxy.fromClient({
      jsonrpc: '2.0',
      method: 'textDocument/didChange',
      params: { textDocument: { uri }, contentChanges: [{ range: { start: { line: 0, character: 9 }, end: { line: 0, character: 9 } }, text: '\nfn b() {}' }] },
    });
    // two user lines now; diagnostics on line 3 (the appendix) are dropped
    proxy.fromServer({
      jsonrpc: '2.0',
      method: 'textDocument/publishDiagnostics',
      params: {
        uri: real,
        diagnostics: [
          { range: { start: { line: 1, character: 0 }, end: { line: 1, character: 2 } }, message: 'user' },
          { range: { start: { line: 3, character: 0 }, end: { line: 3, character: 2 } }, message: 'appendix' },
        ],
      },
    });
    const diag = toClient.at(-1)!.params as { uri: string; diagnostics: { message: string }[] };
    expect(diag.uri).toBe(uri);
    expect(diag.diagnostics.map((d) => d.message)).toEqual(['user']);
    // array results (e.g. inlay hints) are filtered the same way
    proxy.fromClient({ jsonrpc: '2.0', id: 3, method: 'textDocument/inlayHint', params: { textDocument: { uri } } });
    proxy.fromServer({ jsonrpc: '2.0', id: 3, result: [{ position: { line: 0, character: 1 } }, { position: { line: 4, character: 0 } }] });
    expect(toClient.at(-1)!.result).toEqual([{ position: { line: 0, character: 1 } }]);
  });

  it('answers configuration and progress requests of the server', () => {
    const { proxy, toServer, toClient } = proxyHarness({ configuration: (s) => (s === 'rust-analyzer' ? { x: 1 } : null) });
    proxy.fromServer({ jsonrpc: '2.0', id: 'c1', method: 'workspace/configuration', params: { items: [{ section: 'rust-analyzer' }, { section: 'other' }] } });
    proxy.fromServer({ jsonrpc: '2.0', id: 'c2', method: 'window/workDoneProgress/create', params: {} });
    proxy.fromServer({ jsonrpc: '2.0', method: '$/progress', params: {} });
    proxy.fromServer({ jsonrpc: '2.0', id: 'c3', method: 'workspace/diagnostic/refresh' });
    proxy.fromServer({ jsonrpc: '2.0', id: 'c4', method: 'workspace/inlayHint/refresh' });
    expect(toServer).toEqual([
      { jsonrpc: '2.0', id: 'c1', result: [{ x: 1 }, null] },
      { jsonrpc: '2.0', id: 'c2', result: null },
      { jsonrpc: '2.0', id: 'c3', result: null },
      { jsonrpc: '2.0', id: 'c4', result: null },
    ]);
    expect(toClient).toHaveLength(0);
  });
});

// ---------------------------------------------------------------------------
// real language servers
// ---------------------------------------------------------------------------

const LSP_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-lsp-test-'));
const target = `${{ darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform as string]}-${process.arch}`;
const LOCATIONS: ServerLocations = {
  pyright: path.join(REPO_ROOT, 'node_modules', 'pyright', 'dist', 'pyright-langserver.js'),
  rustAnalyzer: path.join(REPO_ROOT, 'build', 'lsp', target, process.platform === 'win32' ? 'rust-analyzer.exe' : 'rust-analyzer'),
  downloadedClangd: path.join(LSP_ROOT, 'none'),
};
const SLUGS = ['pair-sum', 'lru-cache'];

afterAll(async () => {
  // Windows keeps files of just-stopped server processes locked for a moment
  await new Promise((r) => setTimeout(r, 500));
  try {
    fs.rmSync(LSP_ROOT, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 });
  } catch {
    // a leftover folder in the temp directory is harmless
  }
});

/** Behaves like Monaco's client: no workspace, virtual URIs, incremental changes. */
async function withServer(lang: Lang, run: (c: TestClient) => Promise<void>): Promise<void> {
  const spec = await serverSpec(lang, LSP_ROOT, LOCATIONS, toolchains, SLUGS);
  if (!spec.ok) throw new Error(spec.reason);
  const pending = new Map<number, (m: LspMessage) => void>();
  const diagnostics = new Map<string, { message: string; range: { start: { line: number } } }[]>();
  const session = startSession(spec.spec, (m) => {
    if (m.id !== undefined && m.id !== null && !m.method) {
      pending.get(m.id as number)?.(m);
      pending.delete(m.id as number);
    } else if (m.method === 'textDocument/publishDiagnostics') {
      const p = m.params as { uri: string; diagnostics: { message: string; range: { start: { line: number } } }[] };
      diagnostics.set(p.uri, p.diagnostics);
    } else if (m.id !== undefined && m.method) {
      session.fromClient({ jsonrpc: '2.0', id: m.id, result: null });
    }
  });
  let nextId = 1;
  const request = (method: string, params: unknown) =>
    new Promise<LspMessage>((resolve, reject) => {
      const id = nextId++;
      const timer = setTimeout(() => reject(new Error(`${method} timed out`)), 60_000);
      pending.set(id, (m) => {
        clearTimeout(timer);
        resolve(m);
      });
      session.fromClient({ jsonrpc: '2.0', id, method, params });
    });
  try {
    const init = await request('initialize', { processId: null, rootUri: null, capabilities: { textDocument: { completion: { completionItem: { snippetSupport: true } } } } });
    expect(init.error).toBeUndefined();
    session.fromClient({ jsonrpc: '2.0', method: 'initialized', params: {} });
    await run({ request, notify: (method, params) => session.fromClient({ jsonrpc: '2.0', method, params }), diagnostics });
  } finally {
    session.stop();
  }
}

interface TestClient {
  request(method: string, params: unknown): Promise<LspMessage>;
  notify(method: string, params: unknown): void;
  diagnostics: Map<string, { message: string; range: { start: { line: number } } }[]>;
}

/** Asks for completions until the server is ready (indexing can take a moment). */
async function completions(c: TestClient, uri: string, line: number, character: number, expected: string): Promise<string[]> {
  let labels: string[] = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    const r = await c.request('textDocument/completion', { textDocument: { uri }, position: { line, character } });
    const result = r.result as { items?: { label: string; filterText?: string }[] } | { label: string; filterText?: string }[] | null;
    const items = Array.isArray(result) ? result : (result?.items ?? []);
    labels = items.map((i) => (i.filterText ?? i.label).replace(/\(.*$/, '').trim());
    if (labels.includes(expected)) return labels;
    await new Promise((r) => setTimeout(r, 500));
  }
  return labels;
}

describe('language servers', () => {
  it('Python (Pyright): prelude names are known and completions work', async () => {
    await withServer('python', async (c) => {
      const uri = `${VIRTUAL_PREFIX}pair-sum/solution.py`;
      const text = 'class Solution:\n    def pairSum(self, nums: List[int], target: int) -> List[int]:\n        q = deque()\n        node = ListNode(1)\n        return []\n';
      c.notify('textDocument/didOpen', { textDocument: { uri, languageId: 'python', version: 1, text } });
      c.notify('textDocument/didChange', {
        textDocument: { uri, version: 2 },
        contentChanges: [{ range: { start: { line: 4, character: 8 }, end: { line: 4, character: 8 } }, text: 'q.\n        ' }],
      });
      expect(await completions(c, uri, 4, 10, 'popleft')).toEqual(expect.arrayContaining(['append', 'popleft']));
      // no "undefined name" diagnostics for List, deque or ListNode
      await new Promise((r) => setTimeout(r, 1500));
      const messages = (c.diagnostics.get(uri) ?? []).map((d) => d.message).join('\n');
      expect(messages).not.toMatch(/"(List|deque|ListNode)" is not defined/);
    });
  });

  it('Rust (rust-analyzer): prelude types and std completions work, appendix stays hidden', async () => {
    await withServer('rust', async (c) => {
      const uri = `${VIRTUAL_PREFIX}pair-sum/solution.rs`;
      const text = 'impl Solution {\n    pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        let node = ListNode::new(1);\n        let x: i32 = "no";\n        vec![]\n    }\n}\n';
      c.notify('textDocument/didOpen', { textDocument: { uri, languageId: 'rust', version: 1, text } });
      c.notify('textDocument/didChange', {
        textDocument: { uri, version: 2 },
        contentChanges: [{ range: { start: { line: 4, character: 8 }, end: { line: 4, character: 8 } }, text: 'node.\n        ' }],
      });
      // fields of the prelude type ListNode (proves the hidden appendix is in scope)
      expect(await completions(c, uri, 4, 13, 'val')).toEqual(expect.arrayContaining(['val', 'next']));
      // the type error on line 3 is reported, nothing from the appendix
      let diags: { message: string; range: { start: { line: number } } }[] = [];
      for (let i = 0; i < 40 && !diags.some((d) => d.range.start.line === 3); i++) {
        await new Promise((r) => setTimeout(r, 500));
        diags = c.diagnostics.get(uri) ?? [];
      }
      expect(diags.some((d) => d.range.start.line === 3 && /mismatched types|expected i32/.test(d.message))).toBe(true);
      expect(diags.every((d) => d.range.start.line < 9)).toBe(true);
    });
  });

  it('C (clangd): prelude headers and structs are known', async (ctx) => {
    if (!(await findClangd(LOCATIONS, toolchains))) {
      if (process.env.CI) throw new Error('clangd is required in CI');
      ctx.skip();
    }
    await withServer('c', async (c) => {
      const uri = `${VIRTUAL_PREFIX}pair-sum/solution.c`;
      const text = 'int* pairSum(int* nums, int numsSize, int target, int* returnSize) {\n    struct ListNode* n = malloc(sizeof(struct ListNode));\n    n->\n    return NULL;\n}\n';
      c.notify('textDocument/didOpen', { textDocument: { uri, languageId: 'c', version: 1, text } });
      expect(await completions(c, uri, 2, 7, 'val')).toEqual(expect.arrayContaining(['val', 'next']));
    });
  });
});
