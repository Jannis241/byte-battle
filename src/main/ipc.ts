import { ipcMain } from 'electron';
import { starterCode } from '../core/codegen';
import { LANGS, type Lang } from '../core/lang';
import { timeLimitFor } from '../core/problem';
import type { TestInput } from '../core/signature';
import type { Toolchains } from '../core/toolchains';
import { type BBApi, IPC, type MockConfig, type ProblemDetail, type ProgramRequest, type ProgramResponse, type SetupActionId, type Settings } from '../shared/api';
import { formatInput, formatValue } from '../shared/format';
import type { Store } from './db';
import type { Judge } from './judge';
import type { ProblemStore } from './problems';
import { type SetupDeps, runSelfTest, runSetupAction, setupStatus } from './setup';
import type { SessionManager } from './net/manager';
import type { Insights } from './insights';
import { readBackup, writeBackup } from './backup';
import type { DebugManager } from './debug/manager';
import { learnGuides, roadmap, studyPlans } from './content';

export interface Services {
  problems: ProblemStore;
  store: Store;
  judge: Judge;
  toolchains: () => Promise<Toolchains>;
  setup: SetupDeps;
  session: SessionManager;
  insights: Insights;
  debug: DebugManager;
  /** Runs a whole program (playground). */
  runProgram: (req: ProgramRequest) => Promise<ProgramResponse>;
  backup: {
    appVersion: string;
    /** Native file dialogs; null when the person cancels. */
    pickSave: (defaultName: string) => Promise<string | null>;
    pickOpen: () => Promise<string | null>;
  };
}

const SETUP_ACTIONS: readonly SetupActionId[] = ['install-rust-src', 'install-xcode-tools', 'download-llvm-mingw', 'download-clangd'];

function isLang(x: unknown): x is Lang {
  return typeof x === 'string' && (LANGS as readonly string[]).includes(x);
}

function str(x: unknown, what: string): string {
  if (typeof x !== 'string') throw new Error(`${what} must be a string`);
  return x;
}

function int(x: unknown, what: string): number {
  if (typeof x !== 'number' || !Number.isSafeInteger(x)) throw new Error(`${what} must be an integer`);
  return x;
}

function lang(x: unknown): Lang {
  if (!isLang(x)) throw new Error(`unknown language ${String(x)}`);
  return x;
}

export type InvokeApi = Omit<BBApi, 'lspConnect'>;

export function createApi(s: Services): InvokeApi {
  return {
    async listProblems() {
      const status = s.store.problemStatus();
      return s.problems.all().map((p) => ({
        id: p.id,
        slug: p.slug,
        title: p.title,
        difficulty: p.difficulty,
        tags: p.tags,
        status: status.get(p.slug) ?? 'todo',
      }));
    },

    async getProblem(slug) {
      const p = s.problems.get(str(slug, 'slug'));
      const tests = s.problems.tests(p.slug);
      const status = s.store.problemStatus().get(p.slug) ?? 'todo';
      const detail: ProblemDetail = {
        id: p.id,
        slug: p.slug,
        title: p.title,
        difficulty: p.difficulty,
        tags: p.tags,
        status,
        description: p.description,
        editorial: p.editorial,
        ...(p.complexity ? { complexity: p.complexity } : {}),
        hints: p.hints,
        examples: tests.examples.map((e, i) => ({
          input: formatInput(p.sig, e.input),
          output: formatValue(e.expected),
          ...(p.examples[i]?.explanation ? { explanation: p.examples[i]!.explanation! } : {}),
        })),
        exampleInputs: p.examples.map((e) => e.input),
        sig: p.sig,
        starter: { python: starterCode(p.sig, 'python'), rust: starterCode(p.sig, 'rust'), c: starterCode(p.sig, 'c') },
        solutions: {
          python: s.problems.referenceSolution(p.slug, 'python'),
          rust: s.problems.referenceSolution(p.slug, 'rust'),
          c: s.problems.referenceSolution(p.slug, 'c'),
        },
        limits: {
          timeMs: { python: timeLimitFor(p, 'python'), rust: timeLimitFor(p, 'rust'), c: timeLimitFor(p, 'c') },
          memoryMb: p.limits.memoryMb,
        },
      };
      return detail;
    },

    async toolchains() {
      const t = await s.toolchains();
      return LANGS.map((l) => {
        const tool = t[l];
        return tool ? { lang: l, available: true, version: tool.version, path: tool.path } : { lang: l, available: false };
      });
    },

    async run(req) {
      if (!Array.isArray(req?.inputs)) throw new Error('inputs must be an array');
      return s.judge.run(str(req.slug, 'slug'), lang(req.lang), str(req.code, 'code'), req.inputs as TestInput[]);
    },

    async submit(req) {
      return s.judge.submit(str(req?.slug, 'slug'), lang(req.lang), str(req.code, 'code'));
    },

    async listSubmissions(slug) {
      return s.store.listSubmissions(str(slug, 'slug'));
    },

    async getSubmission(id) {
      if (typeof id !== 'number' || !Number.isInteger(id)) throw new Error('id must be an integer');
      return s.store.getSubmission(id);
    },

    async loadDraft(slug, l) {
      return s.store.loadDraft(str(slug, 'slug'), lang(l));
    },

    async saveDraft(slug, l, code) {
      s.store.saveDraft(str(slug, 'slug'), lang(l), str(code, 'code'));
    },

    async deleteDraft(slug, l) {
      s.store.deleteDraft(str(slug, 'slug'), lang(l));
    },

    async getSettings() {
      return s.store.getSettings();
    },

    async setSettings(patch: Partial<Settings>) {
      return s.store.setSettings(patch ?? {});
    },

    async setupStatus(refresh) {
      return setupStatus(s.setup, refresh === true);
    },

    async setupRun(action) {
      if (!SETUP_ACTIONS.includes(action)) throw new Error(`unknown setup action ${String(action)}`);
      return runSetupAction(action, s.setup);
    },

    async setupTest(l) {
      return runSelfTest(lang(l), s.setup);
    },

    async sessionState() {
      return s.session.getState();
    },

    async sessionHost() {
      return s.session.host();
    },

    async sessionJoin(target) {
      const address = str(target?.address, 'address').trim();
      const port = Number(target?.port);
      const code = str(target?.code, 'code').replace(/\s+/g, '');
      if (!/^[0-9a-fA-F.:]+$/.test(address) && !/^[a-zA-Z0-9.-]+$/.test(address)) throw new Error('Invalid address.');
      if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid port.');
      if (!/^\d{6}$/.test(code)) throw new Error('The code has 6 digits.');
      return s.session.join(address, port, code);
    },

    async sessionLeave() {
      s.session.leave();
    },

    async sessionSend(data) {
      return s.session.send(data);
    },

    async sessionDiscover(on) {
      s.session.discover(on === true);
    },

    async saveBattle(record) {
      if (!record || typeof record !== 'object') throw new Error('invalid battle');
      const result = record.result;
      if (result !== 'win' && result !== 'loss' && result !== 'draw') throw new Error('invalid battle result');
      return s.store.addBattle({
        opponent: str(record.opponent, 'opponent').slice(0, 40),
        role: record.role === 'host' ? 'host' : 'guest',
        config: record.config,
        rounds: Array.isArray(record.rounds) ? record.rounds : [],
        result,
        myWins: Number(record.myWins) || 0,
        theirWins: Number(record.theirWins) || 0,
      });
    },

    async listBattles() {
      return s.store.listBattles();
    },

    async submissionInsights(id) {
      return s.insights.submissionInsights(int(id, 'id'));
    },

    async cachedAnalysis(id) {
      return s.insights.cachedAnalysis(int(id, 'id'));
    },

    async analyzeSubmission(id) {
      return s.insights.analyzeSubmission(int(id, 'id'));
    },

    async stats() {
      return s.insights.stats();
    },

    async lists() {
      return s.store.lists();
    },

    async createList(name) {
      return s.store.createList(listName(name));
    },

    async renameList(id, name) {
      s.store.renameList(int(id, 'id'), listName(name));
    },

    async deleteList(id) {
      s.store.deleteList(int(id, 'id'));
    },

    async setInList(id, slug, member) {
      s.store.setInList(int(id, 'id'), s.problems.get(str(slug, 'slug')).slug, member === true);
    },

    async getNote(slug) {
      return s.store.getNote(str(slug, 'slug'));
    },

    async saveNote(slug, text) {
      const t = str(text, 'text');
      if (t.length > 100_000) throw new Error('The note is too long.');
      s.store.saveNote(s.problems.get(str(slug, 'slug')).slug, t);
    },

    async daily() {
      return s.insights.daily();
    },

    async badges() {
      return s.insights.badges();
    },

    async studyPlans() {
      const known = new Set(s.problems.all().map((p) => p.slug));
      return studyPlans().map((p) => ({ ...p, sections: p.sections.map((sec) => ({ ...sec, slugs: sec.slugs.filter((x) => known.has(x)) })) }));
    },

    async roadmap() {
      const known = new Set(s.problems.all().map((p) => p.slug));
      return roadmap().map((t) => ({ ...t, slugs: t.slugs.filter((x) => known.has(x)) }));
    },

    async learnGuides() {
      const known = new Set(s.problems.all().map((p) => p.slug));
      return learnGuides().map((g) => ({ ...g, slugs: g.slugs.filter((x) => known.has(x)) }));
    },

    async startMock(config) {
      const c = config as Partial<MockConfig> | undefined;
      const count = c?.count === 1 || c?.count === 2 || c?.count === 3 ? c.count : null;
      const difficulty = ['easy', 'medium', 'hard', 'mixed'].includes(String(c?.difficulty)) ? (c!.difficulty as MockConfig['difficulty']) : null;
      const minutes = typeof c?.minutes === 'number' && Number.isInteger(c.minutes) && c.minutes >= 1 && c.minutes <= 240 ? c.minutes : null;
      if (!count || !difficulty || !minutes) throw new Error('invalid mock interview settings');
      return s.insights.startMock({ count, difficulty, minutes });
    },

    async finishMock(id) {
      return s.insights.finishMock(int(id, 'id'));
    },

    async mocks() {
      return s.insights.mocks();
    },

    async runProgram(req) {
      const code = str(req?.code, 'code');
      const stdin = str(req?.stdin ?? '', 'stdin');
      if (code.length > 200_000) throw new Error('The program is too long.');
      if (stdin.length > 1_000_000) throw new Error('The input is too long (at most 1 MB).');
      return s.runProgram({ lang: lang(req?.lang), code, stdin });
    },

    async exportBackup() {
      const day = new Date().toISOString().slice(0, 10);
      const file = await s.backup.pickSave(`byte-battle-backup-${day}.json`);
      if (!file) return null;
      return { path: file, summary: writeBackup(s.store, file, s.backup.appVersion) };
    },

    async debuggers() {
      return s.debug.debuggers();
    },

    async debugStart(req) {
      if (!req || typeof req !== 'object') throw new Error('invalid debug request');
      const code = str(req.code, 'code');
      if (code.length > 200_000) throw new Error('The code is too long.');
      if (!Array.isArray(req.breakpoints)) throw new Error('breakpoints must be a list');
      if (typeof req.input !== 'object' || req.input === null) throw new Error('invalid test case');
      return s.debug.start({ slug: s.problems.get(str(req.slug, 'slug')).slug, lang: lang(req.lang), code, input: req.input, breakpoints: req.breakpoints.map(Number) });
    },

    async debugCommand(cmd) {
      if (cmd !== 'continue' && cmd !== 'next' && cmd !== 'stepIn' && cmd !== 'stepOut') throw new Error('unknown debug command');
      await s.debug.command(cmd);
    },

    async debugVariables(ref) {
      return s.debug.variables(int(ref, 'ref'));
    },

    async debugSetBreakpoints(lines) {
      if (!Array.isArray(lines)) throw new Error('breakpoints must be a list');
      await s.debug.setBreakpoints(lines.map(Number));
    },

    async debugStop() {
      s.debug.stop();
    },

    async importBackup() {
      const file = await s.backup.pickOpen();
      if (!file) return null;
      return readBackup(s.store, file);
    },
  };
}

function listName(x: unknown): string {
  const name = str(x, 'name').trim();
  if (!name || name.length > 60) throw new Error('A list name has 1 to 60 characters.');
  return name;
}

export function registerIpc(api: InvokeApi): void {
  for (const [method, channel] of Object.entries(IPC) as [keyof BBApi, string][]) {
    if (method === 'lspConnect') continue; // needs the sender, registered in index.ts
    ipcMain.handle(channel, (_event, ...args: unknown[]) => (api[method] as (...a: unknown[]) => Promise<unknown>)(...args));
  }
}

export function parseLang(x: unknown): Lang {
  return lang(x);
}

