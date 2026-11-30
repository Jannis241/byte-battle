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
import { seedFromString } from '../core/gen';
import type {
  Badge,
  ComplexityAnalysis,
  ComplexityView,
  DailyDay,
  DailyInfo,
  Difficulty,
  MockConfig,
  MockProblemResult,
  MockSession,
  ReferenceRun,
  Stats,
  SubmissionInsights,
} from '../shared/api';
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

  // daily challenge -------------------------------------------------------------

  /** Today's problem: chosen once per day, preferring unsolved problems that were not recent dailies. */
  daily(now = Date.now()): DailyInfo {
    const problems = this.d.problems.all();
    const known = new Set(problems.map((p) => p.slug));
    const today = localDay(now);
    const assigned = new Map(
      this.d.store
        .cacheEntries<string>('daily:')
        .map((e) => [e.key.slice('daily:'.length), e.value] as const)
        .filter(([, slug]) => known.has(slug)),
    );
    const facts = this.d.store.allSubmissionFacts();
    if (!assigned.has(today) && problems.length > 0) {
      const solved = new Set(facts.filter((f) => f.verdict === 'accepted').map((f) => f.slug));
      const recent = new Set([...assigned.entries()].filter(([day]) => day >= addDays(today, -60)).map(([, slug]) => slug));
      const byId = [...problems].sort((a, b) => a.id - b.id);
      const pools = [
        byId.filter((p) => !solved.has(p.slug) && !recent.has(p.slug)),
        byId.filter((p) => !recent.has(p.slug)),
        byId,
      ];
      const pool = pools.find((p) => p.length > 0)!;
      const slug = pool[seedFromString(`daily#${today}`) % pool.length]!.slug;
      this.d.store.cacheSet(`daily:${today}`, slug);
      assigned.set(today, slug);
    }
    const acceptedOn = new Set(facts.filter((f) => f.verdict === 'accepted').map((f) => `${localDay(f.createdAt)}|${f.slug}`));
    const days: DailyDay[] = [...assigned.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, slug]) => ({ date, slug, done: acceptedOn.has(`${date}|${slug}`) }));
    const doneDays = new Set(days.filter((d) => d.done).map((d) => d.date));
    return {
      today: days.find((d) => d.date === today) ?? { date: today, slug: '', done: false },
      days: days.slice(-120),
      streak: streaks(doneDays, today),
      completed: doneDays.size,
    };
  }

  // badges ------------------------------------------------------------------------

  badges(now = Date.now()): Badge[] {
    const problems = this.d.problems.all();
    const bySlug = new Map(problems.map((p) => [p.slug, p]));
    const facts = this.d.store.allSubmissionFacts().filter((f) => bySlug.has(f.slug));
    const accepted = facts.filter((f) => f.verdict === 'accepted');

    // first accepted time per problem, in order
    const firstSolve = new Map<string, number>();
    for (const f of accepted) if (!firstSolve.has(f.slug)) firstSolve.set(f.slug, f.createdAt);
    const solveTimes = [...firstSolve.values()].sort((a, b) => a - b);
    const count = (target: number, id: string, title: string, description: string): Badge => ({
      id,
      title,
      description,
      earned: solveTimes.length >= target,
      ...(solveTimes.length >= target ? { earnedAt: solveTimes[target - 1] } : {}),
      progress: { current: Math.min(solveTimes.length, target), target },
    });
    const once = (id: string, title: string, description: string, at: number | undefined): Badge => ({
      id,
      title,
      description,
      earned: at !== undefined,
      ...(at !== undefined ? { earnedAt: at } : {}),
    });

    const easy = problems.filter((p) => p.difficulty === 'easy');
    const easyTimes = easy.map((p) => firstSolve.get(p.slug));
    const allEasyAt = easy.length > 0 && easyTimes.every((t) => t !== undefined) ? Math.max(...(easyTimes as number[])) : undefined;
    const firstHard = accepted.find((f) => bySlug.get(f.slug)!.difficulty === 'hard')?.createdAt;
    const langFirst = LANGS.map((l) => accepted.find((f) => f.lang === l)?.createdAt);
    const polyglotAt = langFirst.every((t) => t !== undefined) ? Math.max(...(langFirst as number[])) : undefined;

    let trilingualAt: number | undefined;
    const langsBySlug = new Map<string, Set<string>>();
    for (const f of accepted) {
      const set = langsBySlug.get(f.slug) ?? new Set();
      set.add(f.lang);
      langsBySlug.set(f.slug, set);
      if (set.size === LANGS.length && trilingualAt === undefined) trilingualAt = f.createdAt;
    }

    let firstTryAt: number | undefined;
    let persistentAt: number | undefined;
    const failures = new Map<string, number>();
    const seen = new Set<string>();
    for (const f of facts) {
      const first = !seen.has(f.slug);
      seen.add(f.slug);
      if (f.verdict === 'accepted') {
        if (first && firstTryAt === undefined) firstTryAt = f.createdAt;
        if ((failures.get(f.slug) ?? 0) >= 5 && persistentAt === undefined && !firstSolveBefore(f)) persistentAt = f.createdAt;
      } else if (!firstSolveBefore(f)) {
        failures.set(f.slug, (failures.get(f.slug) ?? 0) + 1);
      }
    }
    function firstSolveBefore(f: { slug: string; createdAt: number }): boolean {
      const t = firstSolve.get(f.slug);
      return t !== undefined && t < f.createdAt;
    }

    // streaks: when a run of active days first reached k days (end of that day)
    const days = [...new Set(facts.map((f) => localDay(f.createdAt)))].sort();
    const streakAt = (k: number): number | undefined => {
      let run = 0;
      for (let i = 0; i < days.length; i++) {
        run = i > 0 && addDays(days[i - 1]!, 1) === days[i] ? run + 1 : 1;
        if (run >= k) {
          const [y, m, d] = days[i]!.split('-').map(Number) as [number, number, number];
          return new Date(y, m - 1, d, 23, 59, 59).getTime();
        }
      }
      return undefined;
    };
    const longest = streaks(new Set(days), localDay(now)).longest;
    const streakBadge = (k: number): Badge => ({
      ...once(`streak-${k}`, `${k}-day streak`, `Submit something on ${k} days in a row.`, streakAt(k)),
      progress: { current: Math.min(longest, k), target: k },
    });

    const daily = this.daily(now);
    const dailyDone = daily.days.filter((d) => d.done);
    const battleWin = this.d.store
      .listBattles()
      .filter((b) => b.result === 'win')
      .map((b) => b.createdAt)
      .sort((a, b) => a - b)[0];
    const perfectMock = this.d.store
      .mocks()
      .filter((m) => m.results && m.results.length > 0 && m.results.every((r) => r.solved))
      .map((m) => m.finishedAt!)
      .sort((a, b) => a - b)[0];

    return [
      count(1, 'first-solve', 'First solve', 'Get your first accepted submission.'),
      count(10, 'solved-10', 'Ten down', 'Solve 10 problems.'),
      count(25, 'solved-25', 'Quarter century', 'Solve 25 problems.'),
      count(50, 'solved-50', 'Half a hundred', 'Solve 50 problems.'),
      count(100, 'solved-100', 'Centurion', 'Solve 100 problems.'),
      once('first-hard', 'Hard nut', 'Solve a hard problem.', firstHard),
      once('all-easy', 'Warmed up', 'Solve every easy problem.', allEasyAt),
      once('first-try', 'First try', 'Solve a problem with your first submission.', firstTryAt),
      once('persistent', 'Never give up', 'Solve a problem after at least five rejected submissions.', persistentAt),
      once('polyglot', 'Polyglot', 'Solve problems in Python, Rust and C.', polyglotAt),
      once('trilingual', 'Three ways', 'Solve the same problem in all three languages.', trilingualAt),
      streakBadge(3),
      streakBadge(7),
      streakBadge(30),
      {
        ...once('daily-7', 'Daily habit', 'Complete seven daily challenges.', dailyDone.length >= 7 ? this.dayEnd(dailyDone[6]!.date) : undefined),
        progress: { current: Math.min(dailyDone.length, 7), target: 7 },
      },
      once('battle-win', 'Champion', 'Win a battle against someone.', battleWin),
      once('mock-perfect', 'Hired', 'Solve every problem of a mock interview in time.', perfectMock),
    ];
  }

  private dayEnd(day: string): number {
    const [y, m, d] = day.split('-').map(Number) as [number, number, number];
    return new Date(y, m - 1, d, 23, 59, 59).getTime();
  }

  // mock interviews ---------------------------------------------------------------

  startMock(config: MockConfig, now = Date.now()): MockSession {
    const active = this.mocks(now).find((m) => m.finishedAt === null);
    if (active) throw new Error('A mock interview is already running.');
    const problems = this.d.problems.all();
    const solved = new Set(
      this.d.store
        .allSubmissionFacts()
        .filter((f) => f.verdict === 'accepted')
        .map((f) => f.slug),
    );
    const wanted: Difficulty[] =
      config.difficulty !== 'mixed'
        ? Array.from({ length: config.count }, () => config.difficulty as Difficulty)
        : (['easy', 'medium', 'hard'] as Difficulty[]).slice(config.count === 1 ? 1 : 0, config.count === 1 ? 2 : config.count);
    const slugs: string[] = [];
    for (const d of wanted) {
      const pool = problems.filter((p) => p.difficulty === d && !slugs.includes(p.slug));
      const fresh = pool.filter((p) => !solved.has(p.slug));
      const from = fresh.length > 0 ? fresh : pool.length > 0 ? pool : problems.filter((p) => !slugs.includes(p.slug));
      if (from.length === 0) break;
      slugs.push(from[Math.floor(Math.random() * from.length)]!.slug);
    }
    if (slugs.length === 0) throw new Error('There are no problems for this mock interview.');
    return this.d.store.addMock(config, slugs, now, now + config.minutes * 60_000);
  }

  /** Grace period: submissions started just before the end still count. */
  private static readonly MOCK_GRACE_MS = 15_000;

  finishMock(id: number, now = Date.now()): MockSession {
    const mock = this.d.store.mocks().find((m) => m.id === id);
    if (!mock) throw new Error('This mock interview does not exist.');
    if (mock.finishedAt !== null) return mock;
    const end = Math.min(now, mock.endsAt + Insights.MOCK_GRACE_MS);
    const facts = this.d.store.allSubmissionFacts().filter((f) => f.createdAt >= mock.startedAt && f.createdAt <= end);
    const results: MockProblemResult[] = mock.slugs.map((slug) => {
      const mine = facts.filter((f) => f.slug === slug);
      const ok = mine.find((f) => f.verdict === 'accepted');
      return {
        slug,
        solved: ok !== undefined,
        attempts: mine.length,
        ...(ok ? { solvedAfterMs: ok.createdAt - mock.startedAt, lang: ok.lang } : {}),
      };
    });
    const finishedAt = Math.min(now, mock.endsAt);
    this.d.store.finishMock(id, finishedAt, results);
    return { ...mock, finishedAt, results };
  }

  /** All mock interviews; ones whose time ran out are evaluated first. */
  mocks(now = Date.now()): MockSession[] {
    for (const m of this.d.store.mocks()) {
      if (m.finishedAt === null && now > m.endsAt + Insights.MOCK_GRACE_MS) this.finishMock(m.id, now);
    }
    return this.d.store.mocks();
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
