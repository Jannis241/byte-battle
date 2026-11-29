/**
 * Setup assistant: what is installed, how to install the rest, one-click fixes
 * where they are safe (rust-src, Command Line Tools, verified downloads), and a
 * self-test that judges a real solution. No Electron dependency.
 */

import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Lang } from '../../core/lang';
import { LANG_LABEL } from '../../core/lang';
import type { Tool, Toolchains } from '../../core/toolchains';
import type { SetupActionId, SetupLanguage, SetupProgress, SetupStatus } from '../../shared/api';
import { type ServerLocations, findClangd } from '../lsp/servers';
import { extractZip } from './zip';

const isWin = process.platform === 'win32';
const isMac = process.platform === 'darwin';

interface Download {
  url: string;
  sha256: string;
  sizeMb: number;
  /** folder inside the ZIP file that becomes `<tools>/<name>` */
  folder: string;
  name: string;
}

const LLVM_MINGW: Download = {
  url: 'https://github.com/mstorsjo/llvm-mingw/releases/download/20261117/llvm-mingw-20261117-ucrt-x86_64.zip',
  sha256: '4d002e330a0f703625aa5ccbc37e96f8f824413e163bfc7336774aabd2c3a412',
  sizeMb: 182,
  folder: 'llvm-mingw-20261117-ucrt-x86_64',
  name: 'llvm-mingw',
};

const CLANGD: Partial<Record<NodeJS.Platform, Download>> = {
  win32: {
    url: 'https://github.com/clangd/clangd/releases/download/23.1.0/clangd-windows-23.1.0.zip',
    sha256: '23412a240756a162e7b98a282f36aa2a23a88db5ce16a0cbc4fef7253768c810',
    sizeMb: 28,
    folder: 'clangd_23.1.0',
    name: 'clangd',
  },
  darwin: {
    url: 'https://github.com/clangd/clangd/releases/download/23.1.0/clangd-mac-23.1.0.zip',
    sha256: '1082e6638223b785ca2daf0939f13afcd0bb95c84ee9a4bbaff4745365159253',
    sizeMb: 95,
    folder: 'clangd_23.1.0',
    name: 'clangd',
  },
  linux: {
    url: 'https://github.com/clangd/clangd/releases/download/23.1.0/clangd-linux-23.1.0.zip',
    sha256: 'e53b1a96196095faedb7642cf64964f7fb9ad4a0c1f00dd2c172a3d9dcbafdfd',
    sizeMb: 112,
    folder: 'clangd_23.1.0',
    name: 'clangd',
  },
};

export interface SetupDeps {
  /** <userData>/tools – downloaded toolchains */
  toolsDir: string;
  locations: ServerLocations;
  toolchains: (refresh?: boolean) => Promise<Toolchains>;
  /** Runs a known-good solution in `lang`; resolves with an error message or null. */
  selfTest: (lang: Lang) => Promise<string | null>;
  onProgress: (p: SetupProgress) => void;
}

export function llvmMingwBin(toolsDir: string): string {
  return path.join(toolsDir, 'llvm-mingw', 'bin');
}

function run(cmd: string, args: string[], timeoutMs = 15_000): Promise<{ ok: boolean; output: string }> {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeoutMs, windowsHide: true, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) =>
      resolve({ ok: !err, output: `${stdout ?? ''}${stderr ?? ''}`.trim() }),
    );
  });
}

function exists(p: string): boolean {
  try {
    fs.accessSync(p);
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Linux distribution → install commands
// ---------------------------------------------------------------------------

type Family = 'arch' | 'debian' | 'fedora' | 'suse' | 'other';

export function linuxFamily(osRelease: string): Family {
  const field = (k: string) => new RegExp(`^${k}=["']?([^"'\\n]*)`, 'm').exec(osRelease)?.[1]?.toLowerCase() ?? '';
  const ids = `${field('ID')} ${field('ID_LIKE')}`;
  if (/\barch\b/.test(ids)) return 'arch';
  if (/\b(debian|ubuntu)\b/.test(ids)) return 'debian';
  if (/\b(fedora|rhel|centos)\b/.test(ids)) return 'fedora';
  if (/\b(suse|opensuse)\b/.test(ids)) return 'suse';
  return 'other';
}

function family(): Family {
  if (process.platform !== 'linux') return 'other';
  try {
    return linuxFamily(fs.readFileSync('/etc/os-release', 'utf8'));
  } catch {
    return 'other';
  }
}

const RUSTUP_SH = "curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh";

function installCommands(lang: Lang, fam: Family): { label: string; command: string }[] {
  if (lang === 'python') {
    if (isMac) return [{ label: 'With Homebrew', command: 'brew install python' }];
    if (isWin) return [{ label: 'With winget', command: 'winget install Python.Python.3.12' }];
    return [
      {
        label: 'Install Python 3',
        command: { arch: 'sudo pacman -S python', debian: 'sudo apt install python3', fedora: 'sudo dnf install python3', suse: 'sudo zypper install python3', other: 'Install python3 with your package manager' }[fam],
      },
    ];
  }
  if (lang === 'rust') {
    if (isWin) return [{ label: 'With winget', command: 'winget install Rustlang.Rustup' }];
    if (fam === 'arch') return [{ label: 'Install rustup', command: 'sudo pacman -S rustup && rustup default stable' }];
    return [{ label: 'Install rustup', command: RUSTUP_SH }];
  }
  if (isMac) return [{ label: 'Command Line Tools', command: 'xcode-select --install' }];
  if (isWin) return [];
  return [
    {
      label: 'Install a C compiler and clangd',
      command: {
        arch: 'sudo pacman -S clang',
        debian: 'sudo apt install clang clangd',
        fedora: 'sudo dnf install clang clang-tools-extra',
        suse: 'sudo zypper install clang',
        other: 'Install clang (or gcc) and clangd with your package manager',
      }[fam],
    },
  ];
}

// ---------------------------------------------------------------------------
// status
// ---------------------------------------------------------------------------

async function rustSrc(rustc: Tool): Promise<{ ok: boolean; sysroot?: string }> {
  const r = await run(rustc.path, [...rustc.prefixArgs, '--print', 'sysroot']);
  if (!r.ok) return { ok: false };
  const sysroot = r.output.split('\n').pop()!.trim();
  return { ok: exists(path.join(sysroot, 'lib', 'rustlib', 'src', 'rust', 'library')), sysroot };
}

function rustupNextTo(rustc: Tool): string | null {
  const candidate = path.join(path.dirname(rustc.path), isWin ? 'rustup.exe' : 'rustup');
  return path.isAbsolute(rustc.path) && exists(candidate) ? candidate : null;
}

export async function setupStatus(deps: SetupDeps, refresh = false): Promise<SetupStatus> {
  const tools = await deps.toolchains(refresh);
  const fam = family();
  const languages: SetupLanguage[] = [];

  // Python
  {
    const py = tools.python;
    const pyright = exists(deps.locations.pyright);
    languages.push({
      lang: 'python',
      items: [
        { id: 'compiler', label: 'Python 3.9 or newer', ok: !!py, detail: py ? `Python ${py.version} – ${py.path}` : 'not found' },
        { id: 'language-server', label: 'Pyright (IntelliSense)', ok: pyright, detail: pyright ? 'included in Byte Battle' : 'missing from this installation' },
      ],
      actions: [],
      commands: py ? [] : installCommands('python', fam),
    });
  }

  // Rust
  {
    const rustc = tools.rust;
    const analyzer = exists(process.env.BB_RUST_ANALYZER ?? deps.locations.rustAnalyzer);
    const src = rustc ? await rustSrc(rustc) : { ok: false };
    const rustup = rustc ? rustupNextTo(rustc) : null;
    languages.push({
      lang: 'rust',
      items: [
        { id: 'compiler', label: 'Rust compiler (rustc)', ok: !!rustc, detail: rustc ? `rustc ${rustc.version} – ${rustc.path}` : 'not found' },
        { id: 'language-server', label: 'rust-analyzer (IntelliSense)', ok: analyzer, detail: analyzer ? 'included in Byte Battle' : 'missing from this installation' },
        {
          id: 'rust-src',
          label: 'Standard library sources (rust-src)',
          ok: src.ok,
          detail: src.ok ? 'installed – completions for std are available' : rustc ? 'missing – no completions for std' : 'needs Rust',
        },
      ],
      actions: rustc && !src.ok && rustup ? [{ id: 'install-rust-src', label: 'Install rust-src' }] : [],
      commands: !rustc ? installCommands('rust', fam) : !src.ok ? [{ label: 'Install rust-src', command: 'rustup component add rust-src' }] : [],
    });
  }

  // C
  {
    const cc = tools.c;
    const clangd = await findClangd(deps.locations, tools);
    const actions: SetupLanguage['actions'] = [];
    if (!cc && isMac) actions.push({ id: 'install-xcode-tools', label: 'Install Command Line Tools' });
    if (!cc && isWin) actions.push({ id: 'download-llvm-mingw', label: 'Download llvm-mingw (C compiler + clangd)', sizeMb: LLVM_MINGW.sizeMb });
    if (cc && !clangd && CLANGD[process.platform]) {
      actions.push({ id: 'download-clangd', label: 'Download clangd', sizeMb: CLANGD[process.platform]!.sizeMb });
    }
    languages.push({
      lang: 'c',
      items: [
        { id: 'compiler', label: 'C compiler (clang or gcc)', ok: !!cc, detail: cc ? `${cc.flavor ?? 'cc'} ${cc.version} – ${cc.path}` : 'not found' },
        { id: 'language-server', label: 'clangd (IntelliSense)', ok: !!clangd, detail: clangd ?? 'not found' },
      ],
      actions,
      commands: !cc || !clangd ? installCommands('c', fam) : [],
    });
  }

  return { platform: process.platform, languages };
}

// ---------------------------------------------------------------------------
// actions
// ---------------------------------------------------------------------------

async function download(d: Download, id: SetupActionId, deps: SetupDeps): Promise<string> {
  const res = await fetch(d.url, { redirect: 'follow' });
  if (!res.ok || !res.body) throw new Error(`download failed: HTTP ${res.status}`);
  const total = Number(res.headers.get('content-length')) || d.sizeMb * 1024 * 1024;
  const chunks: Buffer[] = [];
  let received = 0;
  let lastReport = 0;
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(Buffer.from(value));
    received += value.length;
    if (received - lastReport > 512 * 1024) {
      lastReport = received;
      deps.onProgress({ action: id, phase: 'download', received, total });
    }
  }
  const data = Buffer.concat(chunks);
  deps.onProgress({ action: id, phase: 'verify' });
  const digest = createHash('sha256').update(data).digest('hex');
  if (digest !== d.sha256) throw new Error('the download is damaged or was changed (SHA-256 does not match)');
  deps.onProgress({ action: id, phase: 'extract' });
  const tmp = path.join(deps.toolsDir, `.extract-${Date.now()}`);
  fs.rmSync(tmp, { recursive: true, force: true });
  extractZip(data, tmp);
  const final = path.join(deps.toolsDir, d.name);
  fs.rmSync(final, { recursive: true, force: true });
  fs.renameSync(path.join(tmp, d.folder), final);
  fs.rmSync(tmp, { recursive: true, force: true });
  return final;
}

export async function runSetupAction(id: SetupActionId, deps: SetupDeps): Promise<{ ok: boolean; message: string }> {
  try {
    fs.mkdirSync(deps.toolsDir, { recursive: true });
    const tools = await deps.toolchains();
    switch (id) {
      case 'install-rust-src': {
        const rustup = tools.rust ? rustupNextTo(tools.rust) : null;
        if (!rustup) throw new Error('rustup was not found next to rustc');
        deps.onProgress({ action: id, phase: 'run', message: 'rustup component add rust-src' });
        const r = await run(rustup, ['component', 'add', 'rust-src'], 15 * 60_000);
        if (!r.ok) throw new Error(r.output || 'rustup failed');
        break;
      }
      case 'install-xcode-tools': {
        if (!isMac) throw new Error('only available on macOS');
        await run('/usr/bin/xcode-select', ['--install']);
        deps.onProgress({ action: id, phase: 'done' });
        return { ok: true, message: 'Follow the installer that macOS opened, then click "Check again".' };
      }
      case 'download-llvm-mingw': {
        if (!isWin) throw new Error('only available on Windows');
        await download(LLVM_MINGW, id, deps);
        break;
      }
      case 'download-clangd': {
        const d = CLANGD[process.platform];
        if (!d) throw new Error('no clangd download for this system');
        await download(d, id, deps);
        break;
      }
    }
    await deps.toolchains(true);
    deps.onProgress({ action: id, phase: 'done' });
    return { ok: true, message: 'Done.' };
  } catch (e) {
    const message = (e as Error).message;
    deps.onProgress({ action: id, phase: 'error', message });
    return { ok: false, message };
  }
}

/** Judges a known-good solution; on failure explains the most common causes. */
export async function runSelfTest(lang: Lang, deps: SetupDeps): Promise<{ ok: boolean; message: string }> {
  const error = await deps.selfTest(lang);
  if (error === null) return { ok: true, message: `${LANG_LABEL[lang]} works: a solution was compiled, run and accepted.` };
  let hint = '';
  if (isWin && lang === 'rust' && /link\.exe|linker/i.test(error)) {
    hint =
      '\n\nRust on Windows needs the Visual Studio Build Tools for linking:\nwinget install Microsoft.VisualStudio.2022.BuildTools --override "--quiet --wait --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"';
  }
  return { ok: false, message: error + hint };
}
