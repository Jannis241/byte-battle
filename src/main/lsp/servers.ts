/**
 * How to start and configure the language server of each language, and how to
 * prepare its workspace folder. No Electron dependency (paths are passed in).
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Lang } from '../../core/lang';
import { C_DEFINITIONS, RUST_DEFINITIONS, pythonBuiltinsStub } from '../../core/preludes';
import type { Tool, Toolchains } from '../../core/toolchains';
import { type Diagnostic, VIRTUAL_PREFIX } from './proxy';

export interface ServerLocations {
  /** pyright-langserver.js */
  pyright: string;
  /** rust-analyzer executable shipped with the app */
  rustAnalyzer: string;
  /** clangd downloaded by the setup assistant (may not exist) */
  downloadedClangd: string;
}

export interface ServerSpec {
  name: string;
  command: string;
  args: string[];
  env: NodeJS.ProcessEnv;
  workspaceDir: string;
  ext: string;
  appendix?: string;
  initializationOptions?: unknown;
  configuration?: (section: string | undefined) => unknown;
  dropCapabilities?: string[];
  /** Something works but not fully (e.g. Rust std sources missing). */
  warning?: string;
  /** Compiler diagnostics merged with the server's (see LspProxy). */
  extraDiagnostics?: (uri: string, text: string) => Promise<Diagnostic[]>;
}

export type SpecResult = { ok: true; spec: ServerSpec } | { ok: false; reason: string };

const isWin = process.platform === 'win32';

function exists(p: string): boolean {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

function writeIfChanged(file: string, content: string): void {
  try {
    if (fs.readFileSync(file, 'utf8') === content) return;
  } catch {
    // missing
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

function run(cmd: string, args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 15_000, windowsHide: true, encoding: 'utf8' }, (err, stdout) => resolve(err ? null : stdout.trim()));
  });
}

/** PATH with the folder of a tool in front (language servers call rustc, the C compiler …). */
function pathWith(tool: Tool | undefined): NodeJS.ProcessEnv {
  if (!tool || !path.isAbsolute(tool.path)) return { ...process.env };
  const key = Object.keys(process.env).find((k) => k.toUpperCase() === 'PATH') ?? 'PATH';
  return { ...process.env, [key]: [path.dirname(tool.path), process.env[key] ?? ''].join(path.delimiter) };
}

// ---------------------------------------------------------------------------
// Python: Pyright, run with Electron's own Node.js
// ---------------------------------------------------------------------------

function pythonSpec(root: string, loc: ServerLocations, tools: Toolchains): SpecResult {
  if (!exists(loc.pyright)) return { ok: false, reason: `Pyright is missing (${loc.pyright}).` };
  const workspaceDir = path.join(root, 'python');
  writeIfChanged(path.join(workspaceDir, '__builtins__.pyi'), pythonBuiltinsStub());
  const analysis = {
    typeCheckingMode: 'basic',
    autoImportCompletions: false,
    diagnosticSeverityOverrides: {
      // Optional[...] values (linked lists, trees) are usually checked with `while node:`;
      // flagging every attribute access would be noise in solutions
      reportOptionalMemberAccess: 'none',
      reportOptionalSubscript: 'none',
      reportOptionalIterable: 'none',
      reportOptionalCall: 'none',
      reportOptionalOperand: 'none',
      reportReturnType: 'warning',
    },
  };
  return {
    ok: true,
    spec: {
      name: 'Pyright',
      command: process.execPath,
      args: [loc.pyright, '--stdio'],
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' },
      workspaceDir,
      ext: 'py',
      configuration: (section) => {
        if (section === 'python') return { pythonPath: tools.python?.path, analysis };
        if (section === 'python.analysis') return analysis;
        return {};
      },
    },
  };
}

// ---------------------------------------------------------------------------
// Rust: rust-analyzer with an inline project – one crate per problem
// ---------------------------------------------------------------------------

interface RustcSpan {
  file_name: string;
  line_start: number;
  line_end: number;
  column_start: number;
  column_end: number;
  is_primary: boolean;
  label: string | null;
}

interface RustcDiagnostic {
  $message_type?: string;
  message: string;
  level: string;
  code: { code: string } | null;
  spans: RustcSpan[];
  children: RustcDiagnostic[];
}

const RUSTC_SEVERITY: Record<string, number> = { error: 1, 'error: internal compiler error': 1, warning: 2, note: 3, help: 4 };

/** Parses rustc's --error-format=json output into LSP diagnostics. */
export function parseRustcDiagnostics(stderr: string): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const line of stderr.split('\n')) {
    if (!line.startsWith('{')) continue;
    let d: RustcDiagnostic;
    try {
      d = JSON.parse(line) as RustcDiagnostic;
    } catch {
      continue;
    }
    if (d.$message_type && d.$message_type !== 'diagnostic') continue;
    const span = d.spans.find((sp) => sp.is_primary) ?? d.spans[0];
    if (!span || !(d.level in RUSTC_SEVERITY)) continue;
    const details = [
      span.label,
      ...d.children.filter((c) => c.message).map((c) => `${c.level}: ${c.message}`),
    ].filter(Boolean);
    out.push({
      range: {
        start: { line: span.line_start - 1, character: span.column_start - 1 },
        end: { line: span.line_end - 1, character: span.column_end - 1 },
      },
      severity: RUSTC_SEVERITY[d.level]!,
      ...(d.code?.code ? { code: d.code.code } : {}),
      source: 'rustc',
      message: details.length ? `${d.message}\n${details.join('\n')}` : d.message,
    });
  }
  return out;
}

/** Type-checks a document with the real compiler (the same one that judges the code). */
function rustcChecker(rustc: Tool, workspaceDir: string): (uri: string, text: string) => Promise<Diagnostic[]> {
  return (uri, text) =>
    new Promise((resolve) => {
      const rel = uri.slice(VIRTUAL_PREFIX.length).split('/');
      const dir = path.join(workspaceDir, '.check', ...rel.slice(0, -1));
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, 'solution.rs');
      fs.writeFileSync(file, text);
      const args = [
        ...rustc.prefixArgs,
        '--crate-type', 'lib',
        '--crate-name', 'solution',
        '--edition', '2021',
        '--error-format', 'json',
        '--emit', 'metadata',
        '-C', 'overflow-checks=on',
        '-A', 'dead_code',
        '-A', 'unused_imports',
        '-A', 'non_snake_case',
        '-A', 'non_camel_case_types',
        '--out-dir', dir,
        file,
      ];
      execFile(rustc.path, args, { timeout: 30_000, windowsHide: true, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }, (_err, _stdout, stderr) =>
        resolve(parseRustcDiagnostics(stderr ?? '')),
      );
    });
}

export const RUST_APPENDIX = `\n\n// ---- Byte Battle definitions (not part of your code) ----\n${RUST_DEFINITIONS}`;

async function rustSpec(root: string, loc: ServerLocations, tools: Toolchains, slugs: string[]): Promise<SpecResult> {
  const analyzer = process.env.BB_RUST_ANALYZER ?? loc.rustAnalyzer;
  if (!exists(analyzer)) return { ok: false, reason: `rust-analyzer is missing (${analyzer}).` };
  const rustc = tools.rust;
  if (!rustc) return { ok: false, reason: 'Rust is not installed.' };
  const sysroot = await run(rustc.path, [...rustc.prefixArgs, '--print', 'sysroot']);
  const workspaceDir = path.join(root, 'rust');
  const crates = slugs.map((slug) => {
    const file = path.join(workspaceDir, slug, 'solution.rs');
    writeIfChanged(file, RUST_APPENDIX);
    return { root_module: file, edition: '2021', deps: [], is_workspace_member: true };
  });
  const project: Record<string, unknown> = { crates };
  let warning: string | undefined;
  if (sysroot) {
    project.sysroot = sysroot;
    const src = path.join(sysroot, 'lib', 'rustlib', 'src', 'rust', 'library');
    if (exists(src)) project.sysroot_src = src;
    else warning = 'The Rust standard library sources (rust-src) are missing: completions for std are not available.';
  } else {
    warning = 'Could not determine the Rust sysroot: completions for std are not available.';
  }
  const options = {
    linkedProjects: [project],
    checkOnSave: false,
    cargo: { buildScripts: { enable: false } },
    procMacro: { enable: false },
    completion: { autoimport: { enable: true }, postfix: { enable: true } },
    inlayHints: {
      typeHints: { enable: true },
      parameterHints: { enable: false },
      chainingHints: { enable: false },
      closingBraceHints: { enable: false },
    },
    lens: { enable: false },
    diagnostics: { disabled: ['inactive-code', 'unlinked-file'] },
  };
  return {
    ok: true,
    spec: {
      name: 'rust-analyzer',
      command: analyzer,
      args: [],
      env: pathWith(rustc),
      workspaceDir,
      ext: 'rs',
      appendix: RUST_APPENDIX,
      initializationOptions: options,
      configuration: (section) => (section === 'rust-analyzer' ? options : null),
      dropCapabilities: ['semanticTokensProvider'],
      extraDiagnostics: rustcChecker(rustc, workspaceDir),
      ...(warning ? { warning } : {}),
    },
  };
}

// ---------------------------------------------------------------------------
// C: clangd from the C toolchain (or downloaded by the setup assistant)
// ---------------------------------------------------------------------------

export async function findClangd(loc: ServerLocations, tools: Toolchains): Promise<string | null> {
  const exe = isWin ? 'clangd.exe' : 'clangd';
  const candidates: string[] = [];
  if (process.env.BB_CLANGD) candidates.push(process.env.BB_CLANGD);
  if (tools.c && path.isAbsolute(tools.c.path)) candidates.push(path.join(path.dirname(tools.c.path), exe));
  if (process.platform === 'darwin' && tools.c) {
    const xcrun = await run('/usr/bin/xcrun', ['--find', 'clangd']);
    if (xcrun) candidates.push(xcrun);
  }
  for (const dir of (process.env.PATH ?? '').split(path.delimiter).filter(Boolean)) candidates.push(path.join(dir, exe));
  if (!isWin) candidates.push('/usr/bin/clangd', '/usr/local/bin/clangd', '/opt/homebrew/opt/llvm/bin/clangd');
  candidates.push(loc.downloadedClangd);
  for (const c of candidates) {
    if (exists(c) && (await run(c, ['--version']))) return c;
  }
  return null;
}

async function cSpec(root: string, loc: ServerLocations, tools: Toolchains): Promise<SpecResult> {
  const clangd = await findClangd(loc, tools);
  if (!clangd) return { ok: false, reason: 'clangd (C language support) was not found.' };
  const workspaceDir = path.join(root, 'c');
  const prelude = path.join(workspaceDir, 'bb_prelude.h');
  writeIfChanged(prelude, `/* Byte Battle definitions (generated) */\n#pragma once\n${C_DEFINITIONS}`);
  writeIfChanged(path.join(workspaceDir, 'compile_flags.txt'), ['-xc', '-std=gnu17', '-Wall', '-include', prelude].join('\n') + '\n');
  const args = ['--background-index=false', '--header-insertion=never', '--clang-tidy=false', '--log=error', '--pch-storage=memory'];
  if (tools.c && path.isAbsolute(tools.c.path)) args.push(`--query-driver=${tools.c.path}`);
  return {
    ok: true,
    spec: {
      name: 'clangd',
      command: clangd,
      args,
      env: pathWith(tools.c),
      workspaceDir,
      ext: 'c',
    },
  };
}

export async function serverSpec(lang: Lang, root: string, loc: ServerLocations, tools: Toolchains, slugs: string[]): Promise<SpecResult> {
  fs.mkdirSync(root, { recursive: true });
  if (lang === 'python') return pythonSpec(root, loc, tools);
  if (lang === 'rust') return rustSpec(root, loc, tools, slugs);
  return cSpec(root, loc, tools);
}

export function defaultLspRoot(): string {
  return path.join(os.tmpdir(), 'byte-battle-lsp');
}
