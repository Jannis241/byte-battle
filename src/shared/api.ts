/**
 * Contract between the main process and the renderer (exposed as `window.bb`).
 * Values that may be large are pre-formatted (and truncated) strings.
 */

import type { Lang } from '../core/lang';
import type { Signature, TestInput } from '../core/signature';
import type { BattleConfig, RoundOutcome } from './collab';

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
}

/** Events pushed from the main process (not part of the request/response API). */
export interface BBEvents {
  onLspStatus(listener: (status: LspStatus) => void): () => void;
  onSetupProgress(listener: (progress: SetupProgress) => void): () => void;
  onSessionEvent(listener: (event: SessionEvent) => void): () => void;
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
} as const satisfies Record<keyof BBApi, string>;

export const EVENTS = {
  lspStatus: 'lsp:status',
  lspPort: 'lsp:port',
  setupProgress: 'setup:progress',
  session: 'session:event',
} as const;
