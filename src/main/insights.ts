/**
 * Analysis of submissions (reference comparison, complexity) and statistics.
 * Measurements run one at a time and are cached in the database.
 */

import crypto from 'node:crypto';
import { type ComplexityReport, type MeasuredComplexity, analyzeComplexity } from '../core/analysis';
import { LANGS, type Lang } from '../core/lang';
import { timeLimitFor } from '../core/problem';
import { runSolution } from '../core/runner';
import { TAGS } from '../core/tags';
import type { Toolchains } from '../core/toolchains';
import type { ComplexityAnalysis, ComplexityView, Difficulty, ReferenceRun, Stats, SubmissionInsights } from '../shared/api';
import type { Store } from './db';
import { missingToolchainMessage } from './judge';
import type { ProblemStore } from './problems';

export interface InsightsDeps {
  problems: ProblemStore;
  store: Store;
  toolchains: () => Promise<Toolchains>;
  cacheDir: string;
  bbRun: string;
}

const hash = (...parts: string[]) => crypto.createHash('sha256').update(parts.join('\0')).digest('hex').slice(0, 24);

function view(m: MeasuredComplexity): ComplexityView {
  const fit = m.estimate.fits.find((f) => f.label === m.estimate.label);
  return {
    label: m.estimate.label,
    confidence: m.estimate.confidence,
    ...(m.estimate.note ? { note: m.estimate.note } : {}),
    samples: m.samples,
    ...(fit ? { fit: { label: fit.label, a: fit.a, b: fit.b } } : {}),
  };
}

/** Local calendar day (YYYY-MM-DD) of a timestamp. */
export function localDay(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(day: string, delta: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return localDay(new Date(y, m - 1, d + delta, 12).getTime());
}

/** Current and longest run of consecutive active days; today may still be empty. */
export function streaks(activeDays: Set<string>, today: string): { current: number; longest: number } {
  let longest = 0;
  for (const day of activeDays) {
    if (activeDays.has(addDays(day, -1))) continue; // not the start of a run
    let len = 1;
    while (activeDays.has(addDays(day, len))) len++;
    longest = Math.max(longest, len);
  }
  let current = 0;
  let day = activeDays.has(today) ? today : addDays(today, -1);
  while (activeDays.has(day)) {
    current++;
    day = addDays(day, -1);
  }
  return { current, longest };
}

export class Insights {
  private chain: Promise<unknown> = Promise.resolve();

  constructor(private readonly d: InsightsDeps) {}

  /** Measurements compete for the CPU: run them one after another. */
  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.chain.then(fn, fn);
    this.chain = run.catch(() => undefined);
    return run;
  }

  private toolKey(toolchains: Toolchains, lang: Lang): string {
    const t = toolchains[lang];
    return t ? `${t.path}@${t.version}` : 'none';
  }

  /** The reference solutions on all tests (cached per toolchain and test set). */
  async references(slug: string): Promise<ReferenceRun[]> {
    const problem = this.d.problems.get(slug);
    const tests = this.d.problems.tests(slug);
    const cases = [...tests.examples, ...tests.tests];
    const testsHash = hash(JSON.stringify(cases));
    const toolchains = await this.d.toolchains();
    const checker = await this.d.problems.checker(slug);
    const out: ReferenceRun[] = [];
    for (const lang of LANGS) {
      if (!toolchains[lang]) continue;
      const code = this.d.problems.referenceSolution(slug, lang);
      const key = `ref:${slug}:${lang}:${hash(code, this.toolKey(toolchains, lang), testsHash)}`;
      let r = this.d.store.cacheGet<ReferenceRun>(key);
      if (!r) {
        r = await this.serial(async () => {
          const res = await runSolution({
            sig: problem.sig,
            lang,
            code,
            cases,
            compare: problem.compare,
            ...(checker ? { checker } : {}),
            timeLimitMs: timeLimitFor(problem, lang),
            memoryLimitMb: problem.limits.memoryMb,
            toolchains,
            cacheDir: this.d.cacheDir,
            bbRun: this.d.bbRun,
          });
          return { lang, runtimeMs: res.runtimeMs ?? null, memoryKb: res.memoryKb ?? null, verdict: res.verdict };
        });
        if (r.verdict === 'accepted') this.d.store.cacheSet(key, r);
      }
      out.push(r);
    }
    return out;
  }

  async submissionInsights(id: number): Promise<SubmissionInsights> {
    const s = this.d.store.getSubmission(id);
    const history = this.d.store
      .allSubmissionFacts()
      .filter((f) => f.slug === s.slug && f.verdict === 'accepted' && f.runtimeMs !== null)
      .map((f) => ({ id: f.id, lang: f.lang, runtimeMs: f.runtimeMs!, memoryKb: f.memoryKb, createdAt: f.createdAt }));
    return { references: await this.references(s.slug), history };
  }

  cachedAnalysis(id: number): ComplexityAnalysis | null {
    return this.d.store.cacheGet<ComplexityAnalysis>(`analysis:${id}`) ?? null;
  }

  async analyzeSubmission(id: number): Promise<ComplexityAnalysis> {
    const s = this.d.store.getSubmission(id);
    if (s.verdict === 'compile_error') throw new Error('The code does not compile.');
    const problem = this.d.problems.get(s.slug);
    const gen = await this.d.problems.generator(s.slug);
    const toolchains = await this.d.toolchains();
    if (!toolchains[s.lang]) throw new Error(missingToolchainMessage(s.lang));
    const base = { problem, gen, lang: s.lang, toolchains, cacheDir: this.d.cacheDir, bbRun: this.d.bbRun };

    const mine = await this.serial(() => analyzeComplexity({ ...base, code: s.code }));
    if ('error' in mine) throw new Error(mine.error);

    // the reference solution, measured the same way (cached per toolchain)
    const refCode = this.d.problems.referenceSolution(s.slug, s.lang);
    const refKey = `refcx:${s.slug}:${s.lang}:${hash(refCode, this.toolKey(toolchains, s.lang))}`;
    let reference = this.d.store.cacheGet<ComplexityAnalysis['reference']>(refKey) ?? null;
    if (!reference) {
      const r: ComplexityReport | { error: string } = await this.serial(() => analyzeComplexity({ ...base, code: refCode }));
      if (!('error' in r)) {
        reference = { time: view(r.time), memory: r.memory ? view(r.memory) : null };
        this.d.store.cacheSet(refKey, reference);
      }
    }

    const result: ComplexityAnalysis = {
      lang: s.lang,
      time: view(mine.time),
      memory: mine.memory ? view(mine.memory) : null,
      notes: mine.notes,
      reference,
      measuredAt: Date.now(),
    };
    this.d.store.cacheSet(`analysis:${id}`, result);
    return result;
  }

  stats(now = Date.now()): Stats {
    const problems = this.d.problems.all();
    const known = new Map(problems.map((p) => [p.slug, p]));
    const facts = this.d.store.allSubmissionFacts().filter((f) => known.has(f.slug));
    const solved = new Set(facts.filter((f) => f.verdict === 'accepted').map((f) => f.slug));
    const attempted = new Set(facts.map((f) => f.slug));

    const byDifficulty = Object.fromEntries(
      (['easy', 'medium', 'hard'] as Difficulty[]).map((d) => {
        const all = problems.filter((p) => p.difficulty === d);
        return [d, { solved: all.filter((p) => solved.has(p.slug)).length, total: all.length }];
      }),
    ) as Stats['solved'];

    const languages = LANGS.map((lang) => {
      const mine = facts.filter((f) => f.lang === lang);
      return { lang, submissions: mine.length, solved: new Set(mine.filter((f) => f.verdict === 'accepted').map((f) => f.slug)).size };
    });

    const topics = Object.entries(TAGS)
      .map(([tag, label]) => {
        const all = problems.filter((p) => (p.tags as string[]).includes(tag));
        return {
          tag,
          label,
          total: all.length,
          solved: all.filter((p) => solved.has(p.slug)).length,
          attempted: all.filter((p) => attempted.has(p.slug)).length,
        };
      })
      .filter((t) => t.total > 0);

    // activity: 53 full weeks ending with the current week (weeks start on Monday)
    const today = localDay(now);
    const weekday = (new Date(now).getDay() + 6) % 7; // Monday = 0
    const first = addDays(today, -(52 * 7 + weekday));
    const perDay = new Map<string, { submissions: number; accepted: number }>();
    for (const f of facts) {
      const day = localDay(f.createdAt);
      const e = perDay.get(day) ?? { submissions: 0, accepted: 0 };
      e.submissions++;
      if (f.verdict === 'accepted') e.accepted++;
      perDay.set(day, e);
    }
    const activity: Stats['activity'] = [];
    for (let day = first; day <= today; day = addDays(day, 1)) {
      activity.push({ day, ...(perDay.get(day) ?? { submissions: 0, accepted: 0 }) });
    }

    const recent: Stats['recent'] = [];
    for (const f of [...facts].reverse()) {
      if (f.verdict !== 'accepted' || recent.some((r) => r.slug === f.slug)) continue;
      const p = known.get(f.slug)!;
      recent.push({ slug: f.slug, title: p.title, difficulty: p.difficulty, lang: f.lang, createdAt: f.createdAt });
      if (recent.length >= 8) break;
    }

    const activeDays = new Set(perDay.keys());
    return {
      totalProblems: problems.length,
      solved: byDifficulty,
      attempted: attempted.size,
      submissions: facts.length,
      accepted: facts.filter((f) => f.verdict === 'accepted').length,
      languages,
      topics,
      activity,
      streak: { ...streaks(activeDays, today), activeDays: activeDays.size },
      recent,
    };
  }
}
