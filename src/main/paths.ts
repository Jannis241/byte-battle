import path from 'node:path';
import { app } from 'electron';

const exe = process.platform === 'win32' ? 'bb-run.exe' : 'bb-run';

export interface AppPaths {
  /** Folder with one sub-folder per problem (problem.json, tests.json, solutions …). */
  problemsDir: string;
  /** The bb-run helper binary. */
  bbRun: string;
  /** Build cache and temporary run folders. */
  cacheDir: string;
  /** SQLite database file. */
  database: string;
}

export function appPaths(): AppPaths {
  const userData = app.getPath('userData');
  const shared = {
    cacheDir: path.join(userData, 'cache'),
    database: path.join(userData, 'byte-battle.db'),
  };
  if (app.isPackaged) {
    return {
      ...shared,
      problemsDir: path.join(process.resourcesPath, 'problems'),
      bbRun: path.join(process.resourcesPath, 'bin', exe),
    };
  }
  const root = app.getAppPath();
  return {
    ...shared,
    problemsDir: path.join(root, 'problems'),
    bbRun: path.join(root, 'native', 'bb-run', 'target', 'release', exe),
  };
}
