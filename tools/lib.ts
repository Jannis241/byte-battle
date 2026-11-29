import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBbRun } from '../src/core/runner';
import { detectToolchains, type Toolchains } from '../src/core/toolchains';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const PROBLEMS_DIR = path.join(REPO_ROOT, 'problems');
export const CACHE_DIR = path.join(REPO_ROOT, '.bb-cache', 'tools');

export function bbRun(): string {
  return findBbRun(REPO_ROOT);
}

export async function toolchainsOrExit(langs: readonly ('python' | 'rust' | 'c')[]): Promise<Toolchains> {
  const t = await detectToolchains();
  const missing = langs.filter((l) => !t[l]);
  if (missing.length) {
    console.error(`Missing toolchains: ${missing.join(', ')}`);
    process.exit(2);
  }
  return t;
}

/** Problem folders selected by CLI args (slug, folder name or path); all when empty. */
export function selectProblemDirs(args: string[], all: string[]): string[] {
  if (args.length === 0) return all;
  return args.map((a) => {
    const hit = all.find((d) => {
      const base = path.basename(d);
      return base === a || base.slice(5) === a || path.resolve(a) === d;
    });
    if (!hit) {
      console.error(`No problem matches "${a}"`);
      process.exit(2);
    }
    return hit;
  });
}

export function readFile(file: string): string {
  return fs.readFileSync(file, 'utf8');
}

export const color = {
  green: (s: string) => `\x1b[32m${s}\x1b[0m`,
  red: (s: string) => `\x1b[31m${s}\x1b[0m`,
  yellow: (s: string) => `\x1b[33m${s}\x1b[0m`,
  dim: (s: string) => `\x1b[2m${s}\x1b[0m`,
  bold: (s: string) => `\x1b[1m${s}\x1b[0m`,
};
