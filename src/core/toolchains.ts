/**
 * Finds Python, rustc and a C compiler on this machine.
 *
 * Apps started from Finder/Explorer don't inherit the shell PATH, so the
 * usual install locations are searched in addition to PATH.
 */

import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Lang } from './lang';

export interface Tool {
  /** Absolute path (or launcher name) of the executable. */
  path: string;
  /** Arguments that always come first (e.g. ["-3"] for the Windows py launcher). */
  prefixArgs: string[];
  version: string;
  /** "clang" or "gcc" for C compilers. */
  flavor?: 'clang' | 'gcc';
}

export type Toolchains = Partial<Record<Lang, Tool>>;

export const MIN_PYTHON: [number, number] = [3, 9];

const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';

function probe(cmd: string, args: string[]): Promise<string | null> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: 15000, windowsHide: true, encoding: 'utf8' }, (err, stdout, stderr) => {
      if (err) return resolve(null);
      resolve(`${stdout}\n${stderr}`.trim());
    });
  });
}

function uniq(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const i of items) {
    const key = isWin ? i.toLowerCase() : i;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(i);
    }
  }
  return out;
}

let extraDirs: string[] = [];

/** Folders searched first, e.g. toolchains downloaded by the setup assistant. */
export function setExtraToolDirs(dirs: string[]): void {
  extraDirs = dirs;
}

function searchDirs(): string[] {
  return uniq([...extraDirs, ...defaultSearchDirs()]);
}

function defaultSearchDirs(): string[] {
  const home = os.homedir();
  const pathDirs = (process.env.PATH ?? '').split(path.delimiter).filter(Boolean);
  if (isWin) {
    const local = process.env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local');
    const programFiles = process.env.ProgramFiles ?? 'C:\\Program Files';
    const pythonRoot = path.join(local, 'Programs', 'Python');
    const pythonDirs = fs.existsSync(pythonRoot)
      ? fs
          .readdirSync(pythonRoot)
          .filter((d) => /^Python3\d+$/i.test(d))
          .map((d) => path.join(pythonRoot, d))
      : [];
    return uniq([
      path.join(home, '.cargo', 'bin'),
      ...pathDirs.filter((d) => !/\\WindowsApps\\?$/i.test(d)),
      ...pythonDirs,
      path.join(programFiles, 'LLVM', 'bin'),
      'C:\\msys64\\ucrt64\\bin',
      'C:\\msys64\\clang64\\bin',
      'C:\\msys64\\mingw64\\bin',
    ]);
  }
  return uniq([path.join(home, '.cargo', 'bin'), '/opt/homebrew/bin', '/usr/local/bin', ...pathDirs, '/usr/bin']);
}

function executableIn(dir: string, name: string): string | null {
  const file = path.join(dir, isWin ? `${name}.exe` : name);
  try {
    const st = fs.statSync(file);
    return st.isFile() ? file : null;
  } catch {
    return null;
  }
}

let xcodeToolsInstalled: boolean | undefined;

/** /usr/bin/clang etc. on macOS are shims that open an install dialog when the Command Line Tools are missing. */
async function appleShimUsable(file: string): Promise<boolean> {
  if (!isMac || !file.startsWith('/usr/bin/')) return true;
  if (xcodeToolsInstalled === undefined) xcodeToolsInstalled = (await probe('/usr/bin/xcode-select', ['-p'])) !== null;
  return xcodeToolsInstalled;
}

function parseVersion(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  return m ? m[1]! : null;
}

function versionAtLeast(v: string, min: [number, number]): boolean {
  const [a, b] = v.split('.').map(Number);
  return a! > min[0] || (a === min[0] && b! >= min[1]);
}

function compareVersions(x: string, y: string): number {
  const a = x.split('.').map(Number);
  const b = y.split('.').map(Number);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}

async function findPython(dirs: string[]): Promise<Tool | undefined> {
  const candidates: { path: string; prefixArgs: string[] }[] = [];
  for (const d of dirs) {
    for (const name of isWin ? ['python', 'python3'] : ['python3']) {
      const f = executableIn(d, name);
      if (f) candidates.push({ path: f, prefixArgs: [] });
    }
  }
  if (isWin) candidates.push({ path: 'py', prefixArgs: ['-3'] });
  let best: Tool | undefined;
  for (const c of candidates) {
    if (!(await appleShimUsable(c.path))) continue;
    const out = await probe(c.path, [...c.prefixArgs, '--version']);
    const v = out && parseVersion(out, /Python (\d+\.\d+\.\d+)/);
    if (!v || !versionAtLeast(v, MIN_PYTHON)) continue;
    if (!best || compareVersions(v, best.version) > 0) best = { ...c, version: v };
  }
  return best;
}

async function findRust(dirs: string[]): Promise<Tool | undefined> {
  for (const d of dirs) {
    const f = executableIn(d, 'rustc');
    if (!f) continue;
    const out = await probe(f, ['--version']);
    const v = out && parseVersion(out, /rustc (\d+\.\d+\.\d+)/);
    if (v) return { path: f, prefixArgs: [], version: v };
  }
  return undefined;
}

async function findC(dirs: string[]): Promise<Tool | undefined> {
  const names = isMac ? ['clang', 'cc', 'gcc'] : ['clang', 'gcc', 'cc'];
  for (const d of dirs) {
    for (const name of names) {
      const f = executableIn(d, name);
      if (!f || !(await appleShimUsable(f))) continue;
      const out = await probe(f, ['--version']);
      if (!out) continue;
      const clang = parseVersion(out, /clang version (\d+\.\d+\.\d+)/);
      if (clang) return { path: f, prefixArgs: [], version: clang, flavor: 'clang' };
      const gcc = parseVersion(out, /^(?:gcc|cc)\S*\s.*?(\d+\.\d+\.\d+)/m);
      if (gcc) return { path: f, prefixArgs: [], version: gcc, flavor: 'gcc' };
    }
  }
  return undefined;
}

/** Explicit tool paths win over detection: BB_PYTHON, BB_RUSTC, BB_CC. */
async function fromOverride(lang: Lang): Promise<Tool | undefined> {
  const file = process.env[{ python: 'BB_PYTHON', rust: 'BB_RUSTC', c: 'BB_CC' }[lang]];
  if (!file) return undefined;
  const out = await probe(file, ['--version']);
  if (!out) throw new Error(`${file} (set by environment) does not run`);
  if (lang === 'python') {
    const v = parseVersion(out, /Python (\d+\.\d+\.\d+)/);
    if (!v || !versionAtLeast(v, MIN_PYTHON)) throw new Error(`${file} is not Python ${MIN_PYTHON.join('.')} or newer`);
    return { path: file, prefixArgs: [], version: v };
  }
  if (lang === 'rust') {
    const v = parseVersion(out, /rustc (\d+\.\d+\.\d+)/);
    if (!v) throw new Error(`${file} is not rustc`);
    return { path: file, prefixArgs: [], version: v };
  }
  const clang = parseVersion(out, /clang version (\d+\.\d+\.\d+)/);
  if (clang) return { path: file, prefixArgs: [], version: clang, flavor: 'clang' };
  return { path: file, prefixArgs: [], version: parseVersion(out, /(\d+\.\d+\.\d+)/) ?? 'unknown', flavor: 'gcc' };
}

let cached: Promise<Toolchains> | undefined;

export function detectToolchains(refresh = false): Promise<Toolchains> {
  if (!cached || refresh) {
    cached = (async () => {
      const dirs = searchDirs();
      const [python, rust, c] = await Promise.all([
        fromOverride('python').then((t) => t ?? findPython(dirs)),
        fromOverride('rust').then((t) => t ?? findRust(dirs)),
        fromOverride('c').then((t) => t ?? findC(dirs)),
      ]);
      const t: Toolchains = {};
      if (python) t.python = python;
      if (rust) t.rust = rust;
      if (c) t.c = c;
      return t;
    })();
  }
  return cached;
}
