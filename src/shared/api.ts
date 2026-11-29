/**
 * Contract between the main process and the renderer (exposed as `window.bb`).
 * Values that may be large are pre-formatted (and truncated) strings.
 */

import type { Lang } from '../core/lang';
import type { Signature, TestInput } from '../core/signature';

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
}

export const DEFAULT_SETTINGS: Settings = { theme: 'dark', fontSize: 14, defaultLang: 'python', vimMode: false };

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
} as const satisfies Record<keyof BBApi, string>;
