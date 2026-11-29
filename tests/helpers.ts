import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findBbRun } from '../src/core/runner';
import { detectToolchains } from '../src/core/toolchains';

export const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const CACHE_DIR = path.join(REPO_ROOT, '.bb-cache', 'test');
export const BB_RUN = findBbRun(REPO_ROOT);

/** Detected toolchains; BB_PYTHON / BB_RUSTC / BB_CC force specific tools (e.g. the minimum Python version). */
export const toolchains = await detectToolchains();

export function requireAllToolchains(): void {
  for (const lang of ['python', 'rust', 'c'] as const) {
    if (!toolchains[lang]) throw new Error(`tests need a ${lang} toolchain`);
  }
}
