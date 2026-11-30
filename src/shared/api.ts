/**
 * Contract between the main process and the renderer (exposed as `window.bb`).
 * Values that may be large are pre-formatted (and truncated) strings.
 */

import type { Lang } from '../core/lang';
import type { Signature, TestInput } from '../core/signature';
import type { BattleConfig, RoundOutcome } from './collab';
import type { ComplexityClass } from '../core/complexity';

export type { Lang } from '../core/lang';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type ProblemStatus = 'solved' | 'attempted' | 'todo';

export interface ProblemSummary {
  id: number;
  slug: string;
  title: string;
  difficulty: Difficulty;
  tags: string[];
  status: ProblemStatus;
}

export interface ExampleView {
  /** One entry per parameter (design: "ops" and "args"). */
  input: { name: string; value: string }[];
  output: string;
  explanation?: string;
}

export interface ProblemDetail extends ProblemSummary {
  description: string;
  editorial: string;
  hints: string[];
  /** Target complexity of a good solution. */
  complexity?: { time: string; space: string };
  examples: ExampleView[];
  /** Raw example inputs, used to pre-fill the test case editor. */
  exampleInputs: TestInput[];
  sig: Signature;
  starter: Record<Lang, string>;
  /** Reference solutions, shown in the editorial. */
  solutions: Record<Lang, string>;
  limits: { timeMs: Record<Lang, number>; memoryMb: number };
}

export type { Verdict } from '../core/verdict';
import type { Verdict } from '../core/verdict';

export interface CaseView {
  status: 'passed' | 'failed' | 'error' | 'not_run';
  input: { name: string; value: string }[];
  output?: string;
  expected: string;
  stdout: string;
  reason?: string;
}

export interface RunRequest {
  slug: string;
  lang: Lang;
  code: string;
  inputs: TestInput[];
}

export type RunResponse =
  | { kind: 'invalid_input'; index: number; message: string }
  | {
      kind: 'result';
      verdict: Verdict;
      cases: CaseView[];
      runtimeMs?: number;
      memoryKb?: number;
      compileOutput?: string;
      message?: string;
    };

export interface SubmitRequest {
  slug: string;
  lang: Lang;
  code: string;
}

export interface SubmissionSummary {
  id: number;
  slug: string;
  lang: Lang;
  verdict: Verdict;
  passed: number;
  total: number;
  runtimeMs: number | null;
  memoryKb: number | null;
  createdAt: number;
}

export interface SubmissionDetail extends SubmissionSummary {
  code: string;
  /** The case that decided a non-accepted verdict (input/output/expected). */
  failedCase?: CaseView;
  compileOutput?: string;
  message?: string;
}

export interface ToolchainInfo {
  lang: Lang;
  available: boolean;
  version?: string;
  path?: string;
}

export interface Settings {
  theme: 'dark' | 'light';
  fontSize: number;
  defaultLang: Lang;
  /** Vim keybindings (motions, operators, :commands) in the editor. */
  vimMode: boolean;
  /** Auto-completion, diagnostics and hover help through language servers. */
  languageServers: boolean;
  /** Name shown to the other person in LAN sessions. */
  displayName: string;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'dark',
  fontSize: 14,
  defaultLang: 'python',
  vimMode: false,
  languageServers: true,
  displayName: 'Player',
};

export interface FoundSession {
  id: string;
  name: string;
  host: string;
  addresses: string[];
  port: number;
}

export type SessionState =
  | { status: 'idle' }
  | { status: 'hosting'; code: string; port: number; addresses: string[] }
  | { status: 'connected'; role: 'host' | 'guest'; peerName: string; code?: string; port?: number; addresses?: string[] };

export interface ComplexityView {
  label: ComplexityClass | null;
  confidence: 'high' | 'medium' | 'low';
  note?: string;
  /** n → nanoseconds (time) or bytes (memory) */
  samples: { n: number; value: number }[];
  /** The chosen curve, for drawing. */
  fit?: { label: ComplexityClass; a: number; b: number };
}

export interface ComplexityAnalysis {
  lang: Lang;
  time: ComplexityView;
  /** null for design problems */
  memory: ComplexityView | null;
  notes: string[];
  /** The reference solution in the same language, measured the same way on this computer. */
  reference: { time: ComplexityView; memory: ComplexityView | null } | null;
  measuredAt: number;
}

export interface ReferenceRun {
  lang: Lang;
  runtimeMs: number | null;
  memoryKb: number | null;
  verdict: Verdict;
}

export interface SubmissionInsights {
  /** The reference solutions on all tests, measured on this computer. */
  references: ReferenceRun[];
  /** Accepted submissions of this problem (all languages), oldest first. */
  history: { id: number; lang: Lang; runtimeMs: number; memoryKb: number | null; createdAt: number }[];
}

export interface Stats {
  totalProblems: number;
  solved: Record<Difficulty, { solved: number; total: number }>;
  attempted: number;
  submissions: number;
  accepted: number;
  languages: { lang: Lang; submissions: number; solved: number }[];
  topics: { tag: string; label: string; solved: number; attempted: number; total: number }[];
  /** One entry per day for the last 53 weeks (local dates, oldest first). */
  activity: { day: string; submissions: number; accepted: number }[];
  streak: { current: number; longest: number; activeDays: number };
  recent: { slug: string; title: string; difficulty: Difficulty; lang: Lang; createdAt: number }[];
}

export interface ProblemListInfo {
  id: number;
  name: string;
  /** The built-in favorites list cannot be renamed or deleted. */
  kind: 'favorites' | 'custom';
  slugs: string[];
}

export interface MockConfig {
  count: 1 | 2 | 3;
  difficulty: 'easy' | 'medium' | 'hard' | 'mixed';
  minutes: number;
}

export interface MockProblemResult {
  slug: string;
  solved: boolean;
  attempts: number;
  /** ms from the start until the accepted submission was made */
  solvedAfterMs?: number;
  lang?: Lang;
}

export interface MockSession {
  id: number;
  config: MockConfig;
  slugs: string[];
  startedAt: number;
  endsAt: number;
  finishedAt: number | null;
  results: MockProblemResult[] | null;
}

export interface DailyDay {
  /** local date YYYY-MM-DD */
  date: string;
  slug: string;
  done: boolean;
}

export interface DailyInfo {
  today: DailyDay;
  /** Days with a challenge, oldest first (the challenge is chosen when the app is opened that day). */
  days: DailyDay[];
  streak: { current: number; longest: number };
  completed: number;
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  earnedAt?: number;
  progress?: { current: number; target: number };
}

export interface StudyPlan {
  id: string;
  title: string;
  description: string;
  sections: { title: string; slugs: string[] }[];
}

export interface LearnGuide {
  id: string;
  title: string;
  /** A tag id */
  topic: string;
  summary: string;
  /** Markdown */
  body: string;
  slugs: string[];
}

export interface RoadmapTopic {
  id: string;
  title: string;
  summary: string;
  prerequisites: string[];
  /** id of the topic guide */
  guide?: string;
  /** Problems from easy to hard */
  slugs: string[];
  /** Row in the roadmap: the length of the longest prerequisite chain. */
  level: number;
}

export interface ProgramRequest {
  lang: Lang;
  code: string;
  stdin: string;
}

export interface ProgramResponse {
  status: 'ok' | 'compile_error' | 'runtime_error' | 'time_limit_exceeded' | 'memory_limit_exceeded' | 'output_limit_exceeded' | 'internal_error';
  stdout: string;
  stderr: string;
  exitCode: number | null;
  compileOutput?: string;
  message?: string;
  wallMs?: number;
  memoryKb?: number;
}

export interface BackupSummary {
  submissions: number;
  drafts: number;
  battles: number;
  lists: number;
  notes: number;
  mocks: number;
}

export interface DebuggerInfo {
  lang: Lang;
  available: boolean;
  /** e.g. "built in" or "lldb-dap" */
  name?: string;
  path?: string;
  /** How to install it when it is missing. */
  hint?: string;
}

export interface DebugFrame {
  id: number;
  name: string;
  line: number;
  /** Variables reference of the frame's local variables (0: none). */
  locals: number;
}

export interface DebugVariable {
  name: string;
  value: string;
  type: string;
  /** > 0 when the value has children. */
  ref: number;
}

export type DebugOutcome =
  | { kind: 'result'; output: string; expected: string; passed: boolean; reason?: string }
  | { kind: 'error'; message: string }
  | { kind: 'stopped' };

export type DebugEvent =
  | { type: 'stopped'; reason: 'breakpoint' | 'step' | 'exception' | 'pause'; text?: string; frames: DebugFrame[] }
  | { type: 'running' }
  | { type: 'output'; text: string }
  | { type: 'ended'; outcome: DebugOutcome };

export interface DebugStartRequest {
  slug: string;
  lang: Lang;
  code: string;
  input: TestInput;
  /** 1-based lines of the solution */
  breakpoints: number[];
}

export type DebugCommand = 'continue' | 'next' | 'stepIn' | 'stepOut';

export interface BattleRecord {
  id: number;
  opponent: string;
  role: 'host' | 'guest';
  config: BattleConfig;
  rounds: RoundOutcome[];
  result: 'win' | 'loss' | 'draw';
  myWins: number;
  theirWins: number;
  createdAt: number;
}

export type SessionEvent =
  | { type: 'state'; state: SessionState }
  | { type: 'message'; data: unknown }
  | { type: 'found'; sessions: FoundSession[] }
  /** Automatic discovery does not work here (multicast blocked); joining by address still does. */
  | { type: 'discovery-unavailable'; message: string }
  | { type: 'error'; message: string };

export interface LspStatus {
  lang: Lang;
  state: 'off' | 'starting' | 'ready' | 'unavailable' | 'crashed';
  /** Name of the language server. */
  server?: string;
  /** Why it is unavailable, or a warning while ready. */
  detail?: string;
}

export interface BBApi {
  listProblems(): Promise<ProblemSummary[]>;
  getProblem(slug: string): Promise<ProblemDetail>;
  toolchains(): Promise<ToolchainInfo[]>;
  run(req: RunRequest): Promise<RunResponse>;
  submit(req: SubmitRequest): Promise<SubmissionDetail>;
  listSubmissions(slug: string): Promise<SubmissionSummary[]>;
  getSubmission(id: number): Promise<SubmissionDetail>;
  loadDraft(slug: string, lang: Lang): Promise<string | null>;
  saveDraft(slug: string, lang: Lang, code: string): Promise<void>;
  deleteDraft(slug: string, lang: Lang): Promise<void>;
  getSettings(): Promise<Settings>;
  setSettings(patch: Partial<Settings>): Promise<Settings>;
  /** Starts the language server; its message port arrives as a window message {type: 'bb-lsp-port', lang}. */
  lspConnect(lang: Lang): Promise<LspStatus>;
  /** What is installed; `refresh` re-detects the toolchains. */
  setupStatus(refresh?: boolean): Promise<SetupStatus>;
  setupRun(action: SetupActionId): Promise<SetupResult>;
  /** Compiles, runs and judges a known-good solution. */
  setupTest(lang: Lang): Promise<SetupResult>;
  sessionState(): Promise<SessionState>;
  /** Opens a session on this computer and waits for a guest. */
  sessionHost(): Promise<SessionState>;
  sessionJoin(target: { address: string; port: number; code: string }): Promise<SessionState>;
  sessionLeave(): Promise<void>;
  /** Sends a message to the other person; false when not connected. */
  sessionSend(data: unknown): Promise<boolean>;
  /** Starts or stops looking for sessions in the LAN (results arrive as 'found' events). */
  sessionDiscover(on: boolean): Promise<void>;
  saveBattle(record: Omit<BattleRecord, 'id' | 'createdAt'>): Promise<BattleRecord>;
  listBattles(): Promise<BattleRecord[]>;
  /** Runtime and memory of a submission next to the reference solutions. */
  submissionInsights(id: number): Promise<SubmissionInsights>;
  /** The stored complexity analysis of a submission, if there is one. */
  cachedAnalysis(id: number): Promise<ComplexityAnalysis | null>;
  /** Measures the submission at growing input sizes (takes several seconds). */
  analyzeSubmission(id: number): Promise<ComplexityAnalysis>;
  stats(): Promise<Stats>;
  lists(): Promise<ProblemListInfo[]>;
  createList(name: string): Promise<ProblemListInfo>;
  renameList(id: number, name: string): Promise<void>;
  deleteList(id: number): Promise<void>;
  setInList(id: number, slug: string, member: boolean): Promise<void>;
  getNote(slug: string): Promise<string>;
  saveNote(slug: string, text: string): Promise<void>;
  daily(): Promise<DailyInfo>;
  badges(): Promise<Badge[]>;
  studyPlans(): Promise<StudyPlan[]>;
  roadmap(): Promise<RoadmapTopic[]>;
  learnGuides(): Promise<LearnGuide[]>;
  startMock(config: MockConfig): Promise<MockSession>;
  /** Finishes a mock interview (also when its time ran out) and evaluates it. */
  finishMock(id: number): Promise<MockSession>;
  mocks(): Promise<MockSession[]>;
  runProgram(req: ProgramRequest): Promise<ProgramResponse>;
  /** Asks for a file and writes all progress into it; null when cancelled. */
  exportBackup(): Promise<{ path: string; summary: BackupSummary } | null>;
  /** Asks for a backup file and replaces all progress with it; null when cancelled. */
  importBackup(): Promise<BackupSummary | null>;
  debuggers(): Promise<DebuggerInfo[]>;
  /** Compiles with debug information and starts the solution on one test case. */
  debugStart(req: DebugStartRequest): Promise<{ ok: true } | { ok: false; message: string; compileOutput?: string }>;
  debugCommand(cmd: DebugCommand): Promise<void>;
  debugVariables(ref: number): Promise<DebugVariable[]>;
  debugSetBreakpoints(lines: number[]): Promise<void>;
  debugStop(): Promise<void>;
}

/** Events pushed from the main process (not part of the request/response API). */
export interface BBEvents {
  onLspStatus(listener: (status: LspStatus) => void): () => void;
  onSetupProgress(listener: (progress: SetupProgress) => void): () => void;
  onSessionEvent(listener: (event: SessionEvent) => void): () => void;
  onDebugEvent(listener: (event: DebugEvent) => void): () => void;
}

export const LSP_PORT_MESSAGE = 'bb-lsp-port';

export type SetupActionId = 'install-rust-src' | 'install-xcode-tools' | 'download-llvm-mingw' | 'download-clangd';

export interface SetupItem {
  id: 'compiler' | 'language-server' | 'rust-src';
  label: string;
  ok: boolean;
  detail: string;
}

export interface SetupLanguage {
  lang: Lang;
  items: SetupItem[];
  /** One-click fixes. */
  actions: { id: SetupActionId; label: string; sizeMb?: number }[];
  /** Commands to run yourself (package managers need a terminal and sudo). */
  commands: { label: string; command: string }[];
}

export interface SetupStatus {
  platform: string;
  languages: SetupLanguage[];
}

export interface SetupProgress {
  action: SetupActionId;
  phase: 'download' | 'verify' | 'extract' | 'run' | 'done' | 'error';
  received?: number;
  total?: number;
  message?: string;
}

export interface SetupResult {
  ok: boolean;
  message: string;
}

export const IPC = {
  listProblems: 'problems:list',
  getProblem: 'problems:get',
  toolchains: 'toolchains:get',
  run: 'judge:run',
  submit: 'judge:submit',
  listSubmissions: 'submissions:list',
  getSubmission: 'submissions:get',
  loadDraft: 'drafts:load',
  saveDraft: 'drafts:save',
  deleteDraft: 'drafts:delete',
  getSettings: 'settings:get',
  setSettings: 'settings:set',
  lspConnect: 'lsp:connect',
  setupStatus: 'setup:status',
  setupRun: 'setup:run',
  setupTest: 'setup:test',
  sessionState: 'session:state',
  sessionHost: 'session:host',
  sessionJoin: 'session:join',
  sessionLeave: 'session:leave',
  sessionSend: 'session:send',
  sessionDiscover: 'session:discover',
  saveBattle: 'battles:save',
  listBattles: 'battles:list',
  submissionInsights: 'insights:submission',
  cachedAnalysis: 'insights:cached-analysis',
  analyzeSubmission: 'insights:analyze',
  stats: 'insights:stats',
  lists: 'lists:all',
  createList: 'lists:create',
  renameList: 'lists:rename',
  deleteList: 'lists:delete',
  setInList: 'lists:set',
  getNote: 'notes:get',
  saveNote: 'notes:save',
  daily: 'daily:get',
  badges: 'badges:get',
  studyPlans: 'content:plans',
  roadmap: 'content:roadmap',
  learnGuides: 'content:learn',
  startMock: 'mock:start',
  finishMock: 'mock:finish',
  mocks: 'mock:all',
  runProgram: 'playground:run',
  exportBackup: 'backup:export',
  importBackup: 'backup:import',
  debuggers: 'debug:debuggers',
  debugStart: 'debug:start',
  debugCommand: 'debug:command',
  debugVariables: 'debug:variables',
  debugSetBreakpoints: 'debug:breakpoints',
  debugStop: 'debug:stop',
} as const satisfies Record<keyof BBApi, string>;

export const EVENTS = {
  lspStatus: 'lsp:status',
  lspPort: 'lsp:port',
  setupProgress: 'setup:progress',
  session: 'session:event',
  debug: 'debug:event',
} as const;
