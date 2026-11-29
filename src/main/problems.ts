/**
 * All problems of the app. Data files are read from disk; generator.ts and
 * checker.ts are compiled into the main bundle (import.meta.glob), so the
 * packaged app needs no TypeScript runtime.
 */

import fs from 'node:fs';
import path from 'node:path';
import type { Checker } from '../core/compare';
import type { ProblemGenerator } from '../core/gen';
import type { Lang } from '../core/lang';
import { type Problem, type TestsFile, listProblemDirs, loadProblem, loadTestsFile, solutionPath } from '../core/problem';

const generators = import.meta.glob<{ default: ProblemGenerator }>('../../problems/*/generator.ts');
const checkers = import.meta.glob<{ default: Checker }>('../../problems/*/checker.ts');

function moduleKey(dir: string, file: string): string {
  return `../../problems/${path.basename(dir)}/${file}`;
}

export class ProblemStore {
  private readonly bySlug = new Map<string, Problem>();
  private readonly ordered: Problem[] = [];

  constructor(problemsDir: string) {
    for (const dir of listProblemDirs(problemsDir)) {
      const p = loadProblem(dir);
      this.bySlug.set(p.slug, p);
      this.ordered.push(p);
    }
    this.ordered.sort((a, b) => a.id - b.id);
  }

  all(): Problem[] {
    return this.ordered;
  }

  get(slug: string): Problem {
    const p = this.bySlug.get(slug);
    if (!p) throw new Error(`unknown problem "${slug}"`);
    return p;
  }

  tests(slug: string): TestsFile {
    const t = loadTestsFile(this.get(slug).dir);
    if (!t) throw new Error(`tests.json missing for "${slug}"`);
    return t;
  }

  async generator(slug: string): Promise<ProblemGenerator> {
    const load = generators[moduleKey(this.get(slug).dir, 'generator.ts')];
    if (!load) throw new Error(`no generator compiled into the app for "${slug}"`);
    return (await load()).default;
  }

  async checker(slug: string): Promise<Checker | undefined> {
    const p = this.get(slug);
    if (p.compare.mode !== 'checker') return undefined;
    const load = checkers[moduleKey(p.dir, 'checker.ts')];
    if (!load) throw new Error(`no checker compiled into the app for "${slug}"`);
    return (await load()).default;
  }

  referenceSolution(slug: string, lang: Lang): string {
    return fs.readFileSync(solutionPath(this.get(slug).dir, lang, 'optimal'), 'utf8');
  }
}
