/** Finding a debugger: Python is debugged by Byte Battle itself, Rust and C with lldb-dap. */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, type Lang } from '../../core/lang';
import type { Toolchains } from '../../core/toolchains';
import type { DebuggerInfo } from '../../shared/api';

const isWin = process.platform === 'win32';
const exe = (name: string) => (isWin ? `${name}.exe` : name);

function onPath(name: string): string | null {
  for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
    if (!dir) continue;
    const p = path.join(dir, exe(name));
    if (fs.existsSync(p)) return p;
  }
  return null;
}

let cached: string | null | undefined;
/** An lldb-dap that exists but does not start (e.g. Windows LLVM without its Python DLL). */
let broken: string | null = null;

/** Does the adapter start at all? lldb-dap answers --help and exits. */
function starts(file: string): boolean {
  try {
    execFileSync(file, ['--help'], { timeout: 15_000, stdio: 'ignore', windowsHide: true });
    return true;
  } catch (e) {
    // some versions exit with 1 after printing the help; a missing DLL or binary gives no status or a crash code
    const status = (e as { status?: number | null }).status;
    return status === 1;
  }
}

/** lldb-dap (formerly lldb-vscode): BB_LLDB_DAP, Xcode, Homebrew LLVM, extra tool folders, PATH. */
export function findLldbDap(extraDirs: string[] = []): string | null {
  if (cached !== undefined) return cached;
  const candidates: string[] = [];
  if (process.env.BB_LLDB_DAP) candidates.push(process.env.BB_LLDB_DAP);
  if (process.platform === 'darwin') {
    try {
      candidates.push(execFileSync('xcrun', ['-f', 'lldb-dap'], { encoding: 'utf8', timeout: 5000, stdio: ['ignore', 'pipe', 'ignore'] }).trim());
    } catch {
      // no Xcode command line tools
    }
    candidates.push('/opt/homebrew/opt/llvm/bin/lldb-dap', '/usr/local/opt/llvm/bin/lldb-dap');
  }
  for (const dir of extraDirs) candidates.push(path.join(dir, exe('lldb-dap')));
  if (isWin) candidates.push('C:\\Program Files\\LLVM\\bin\\lldb-dap.exe');
  for (const name of ['lldb-dap', 'lldb-vscode']) {
    const p = onPath(name);
    if (p) candidates.push(p);
  }
  // versioned names of Debian/Ubuntu packages
  for (let v = 25; v >= 14; v--) {
    const p = onPath(`lldb-dap-${v}`) ?? onPath(`lldb-vscode-${v}`);
    if (p) candidates.push(p);
  }
  cached = null;
  for (const c of candidates) {
    if (!c || !fs.existsSync(c)) continue;
    if (starts(c)) {
      cached = c;
      break;
    }
    broken ??= c;
  }
  return cached;
}

function installHint(): string {
  if (broken) {
    return isWin
      ? `lldb-dap was found (${broken}) but does not start – LLDB on Windows needs the Python version it was built with. Installing LLVM with "winget install LLVM.LLVM" and the matching Python usually fixes it.`
      : `lldb-dap was found (${broken}) but does not start. Reinstall LLDB with your package manager.`;
  }
  if (process.platform === 'darwin') return 'Install the Xcode Command Line Tools ("xcode-select --install"); they include lldb-dap.';
  if (isWin) return 'Install LLVM ("winget install LLVM.LLVM"), which includes lldb-dap, and restart Byte Battle.';
  return 'Install LLDB with your package manager, e.g. "sudo pacman -S lldb" (Arch) or "sudo apt install lldb" (Debian/Ubuntu), then restart Byte Battle.';
}

export function debuggerInfo(toolchains: Toolchains, extraDirs: string[] = []): DebuggerInfo[] {
  const lldb = findLldbDap(extraDirs);
  return LANGS.map((lang: Lang) => {
    if (!toolchains[lang]) return { lang, available: false, hint: `Install ${lang === 'python' ? 'Python' : lang === 'rust' ? 'Rust' : 'a C compiler'} first.` };
    if (lang === 'python') return { lang, available: true, name: 'built in' };
    return lldb ? { lang, available: true, name: 'lldb-dap', path: lldb } : { lang, available: false, hint: installHint() };
  });
}
