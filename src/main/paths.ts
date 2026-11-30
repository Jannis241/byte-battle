import path from 'node:path';
import { app } from 'electron';
import type { ServerLocations } from './lsp/servers';

const isWin = process.platform === 'win32';
const exe = isWin ? 'bb-run.exe' : 'bb-run';
const ra = isWin ? 'rust-analyzer.exe' : 'rust-analyzer';
const target = `${{ darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform as string] ?? process.platform}-${process.arch}`;

export interface AppPaths {
  /** Folder with one sub-folder per problem (problem.json, tests.json, solutions …). */
  problemsDir: string;
  /** The bb-run helper binary. */
  bbRun: string;
  /** Build cache and temporary run folders. */
  cacheDir: string;
  /** SQLite database file. */
  database: string;
  /** Workspace folders of the language servers. */
  lspRoot: string;
  /** Toolchains downloaded by the setup assistant. */
  toolsDir: string;
  lsp: ServerLocations;
}

export function appPaths(): AppPaths {
  const userData = app.getPath('userData');
  const shared = {
    // not "cache": Chromium keeps its HTTP cache in "Cache", and on case-insensitive file
    // systems (macOS, Windows) both would be the same folder – with paths that differ in case
    cacheDir: path.join(userData, 'judge-cache'),
    database: path.join(userData, 'byte-battle.db'),
    lspRoot: path.join(userData, 'lsp'),
    toolsDir: path.join(userData, 'tools'),
  };
  const downloadedClangd = path.join(userData, 'tools', 'clangd', 'bin', isWin ? 'clangd.exe' : 'clangd');
  if (app.isPackaged) {
    const res = process.resourcesPath;
    return {
      ...shared,
      problemsDir: path.join(res, 'problems'),
      bbRun: path.join(res, 'bin', exe),
      lsp: {
        pyright: path.join(res, 'lsp', 'pyright', 'dist', 'pyright-langserver.js'),
        rustAnalyzer: path.join(res, 'lsp', ra),
        downloadedClangd,
      },
    };
  }
  const root = app.getAppPath();
  return {
    ...shared,
    problemsDir: path.join(root, 'problems'),
    bbRun: path.join(root, 'native', 'bb-run', 'target', 'release', exe),
    lsp: {
      pyright: path.join(root, 'node_modules', 'pyright', 'dist', 'pyright-langserver.js'),
      rustAnalyzer: path.join(root, 'build', 'lsp', target, ra),
      downloadedClangd,
    },
  };
}
