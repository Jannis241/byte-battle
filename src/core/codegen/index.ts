import type { Lang } from '../lang';
import type { Signature } from '../signature';
import { cHarness, cStarter } from './c';
import { pythonHarness, pythonStarter } from './python';
import { rustHarness, rustStarter } from './rust';

export function starterCode(sig: Signature, lang: Lang): string {
  switch (lang) {
    case 'python':
      return pythonStarter(sig);
    case 'rust':
      return rustStarter(sig);
    case 'c':
      return cStarter(sig);
  }
}

export interface HarnessSource {
  /** File the harness is written to (entry point). */
  harnessFile: string;
  /** File the user's code is written to (referenced by the harness). */
  solutionFile: string;
  content: string;
  /** How the test input file is encoded. */
  input: 'json' | 'tokens';
}

export function harnessSource(sig: Signature, lang: Lang): HarnessSource {
  switch (lang) {
    case 'python':
      return { harnessFile: 'harness.py', solutionFile: 'solution.py', content: pythonHarness(sig), input: 'json' };
    case 'rust':
      return { harnessFile: 'main.rs', solutionFile: 'solution.rs', content: rustHarness(sig), input: 'tokens' };
    case 'c':
      return { harnessFile: 'main.c', solutionFile: 'solution.c', content: cHarness(sig), input: 'tokens' };
  }
}
