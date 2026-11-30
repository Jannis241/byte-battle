/** Local data: submissions, code drafts and settings (SQLite, built into Node). */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { type BattleRecord, DEFAULT_SETTINGS, type Lang, type Settings, type SubmissionDetail, type SubmissionSummary, type Verdict } from '../shared/api';

const MIGRATIONS: string[] = [
  `CREATE TABLE submissions (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     problem_slug TEXT NOT NULL,
     lang TEXT NOT NULL,
     code TEXT NOT NULL,
     verdict TEXT NOT NULL,
     passed INTEGER NOT NULL,
     total INTEGER NOT NULL,
     runtime_ms REAL,
     memory_kb INTEGER,
     detail TEXT NOT NULL,
     created_at INTEGER NOT NULL
   );
   CREATE INDEX idx_submissions_problem ON submissions(problem_slug, created_at);
   CREATE TABLE drafts (
     problem_slug TEXT NOT NULL,
     lang TEXT NOT NULL,
     code TEXT NOT NULL,
     updated_at INTEGER NOT NULL,
     PRIMARY KEY (problem_slug, lang)
   );
   CREATE TABLE settings (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL
   );`,
  `CREATE TABLE battles (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     opponent TEXT NOT NULL,
     role TEXT NOT NULL,
     config TEXT NOT NULL,
     rounds TEXT NOT NULL,
     result TEXT NOT NULL,
     my_wins INTEGER NOT NULL,
     their_wins INTEGER NOT NULL,
     created_at INTEGER NOT NULL
   );`,
  // measurements that are expensive to repeat (reference runs, complexity analyses)
  `CREATE TABLE cache (
     key TEXT PRIMARY KEY,
     value TEXT NOT NULL,
     created_at INTEGER NOT NULL
   );`,
];

/** One row per submission, for statistics. */
export interface SubmissionFact {
  id: number;
  slug: string;
  lang: Lang;
  verdict: Verdict;
  runtimeMs: number | null;
  memoryKb: number | null;
  createdAt: number;
}

interface SubmissionRow {
  id: number;
  problem_slug: string;
  lang: string;
  code: string;
  verdict: string;
  passed: number;
  total: number;
  runtime_ms: number | null;
  memory_kb: number | null;
  detail: string;
  created_at: number;
}

export type NewSubmission = Omit<SubmissionDetail, 'id' | 'createdAt'>;
export type NewBattle = Omit<BattleRecord, 'id' | 'createdAt'>;

export class Store {
  private readonly db: DatabaseSync;

  constructor(file: string) {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.db = new DatabaseSync(file);
    this.db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    this.migrate();
  }

  private migrate(): void {
    const current = (this.db.prepare('PRAGMA user_version').get() as { user_version: number }).user_version;
    for (let v = current; v < MIGRATIONS.length; v++) {
      this.db.exec('BEGIN');
      try {
        this.db.exec(MIGRATIONS[v]!);
        this.db.exec(`PRAGMA user_version = ${v + 1}`);
        this.db.exec('COMMIT');
      } catch (e) {
        this.db.exec('ROLLBACK');
        throw e;
      }
    }
  }

  close(): void {
    this.db.close();
  }

  // submissions ------------------------------------------------------------

  addSubmission(s: NewSubmission): SubmissionDetail {
    const createdAt = Date.now();
    const detail = JSON.stringify({ failedCase: s.failedCase, compileOutput: s.compileOutput, message: s.message });
    const r = this.db
      .prepare(
        `INSERT INTO submissions (problem_slug, lang, code, verdict, passed, total, runtime_ms, memory_kb, detail, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      // node:sqlite refuses undefined – missing numbers are stored as NULL
      .run(s.slug, s.lang, s.code, s.verdict, s.passed, s.total, s.runtimeMs ?? null, s.memoryKb ?? null, detail, createdAt);
    return { ...s, runtimeMs: s.runtimeMs ?? null, memoryKb: s.memoryKb ?? null, id: Number(r.lastInsertRowid), createdAt };
  }

  listSubmissions(slug: string): SubmissionSummary[] {
    const rows = this.db
      .prepare('SELECT * FROM submissions WHERE problem_slug = ? ORDER BY created_at DESC, id DESC')
      .all(slug) as unknown as SubmissionRow[];
    return rows.map(toSummary);
  }

  getSubmission(id: number): SubmissionDetail {
    const row = this.db.prepare('SELECT * FROM submissions WHERE id = ?').get(id) as unknown as SubmissionRow | undefined;
    if (!row) throw new Error(`submission ${id} not found`);
    const detail = JSON.parse(row.detail) as Pick<SubmissionDetail, 'failedCase' | 'compileOutput' | 'message'>;
    return { ...toSummary(row), code: row.code, ...stripUndefined(detail) };
  }

  /** Status per problem: solved (any accepted submission) or attempted. */
  problemStatus(): Map<string, 'solved' | 'attempted'> {
    const rows = this.db
      .prepare(
        `SELECT problem_slug AS slug, MAX(CASE WHEN verdict = 'accepted' THEN 1 ELSE 0 END) AS solved
         FROM submissions GROUP BY problem_slug`,
      )
      .all() as unknown as { slug: string; solved: number }[];
    return new Map(rows.map((r) => [r.slug, r.solved ? 'solved' : 'attempted']));
  }

  allSubmissionFacts(): SubmissionFact[] {
    const rows = this.db
      .prepare('SELECT id, problem_slug, lang, verdict, runtime_ms, memory_kb, created_at FROM submissions ORDER BY created_at, id')
      .all() as unknown as SubmissionRow[];
    return rows.map((r) => ({
      id: r.id,
      slug: r.problem_slug,
      lang: r.lang as Lang,
      verdict: r.verdict as Verdict,
      runtimeMs: r.runtime_ms,
      memoryKb: r.memory_kb,
      createdAt: r.created_at,
    }));
  }

  // cache ---------------------------------------------------------------------

  cacheGet<T>(key: string): T | undefined {
    const row = this.db.prepare('SELECT value FROM cache WHERE key = ?').get(key) as { value: string } | undefined;
    return row ? (JSON.parse(row.value) as T) : undefined;
  }

  cacheSet(key: string, value: unknown): void {
    this.db.prepare('INSERT OR REPLACE INTO cache (key, value, created_at) VALUES (?, ?, ?)').run(key, JSON.stringify(value), Date.now());
  }

  // battles -------------------------------------------------------------------

  addBattle(b: NewBattle): BattleRecord {
    const createdAt = Date.now();
    const r = this.db
      .prepare(
        `INSERT INTO battles (opponent, role, config, rounds, result, my_wins, their_wins, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(b.opponent, b.role, JSON.stringify(b.config), JSON.stringify(b.rounds), b.result, b.myWins, b.theirWins, createdAt);
    return { ...b, id: Number(r.lastInsertRowid), createdAt };
  }

  listBattles(): BattleRecord[] {
    const rows = this.db.prepare('SELECT * FROM battles ORDER BY created_at DESC, id DESC').all() as unknown as {
      id: number;
      opponent: string;
      role: string;
      config: string;
      rounds: string;
      result: string;
      my_wins: number;
      their_wins: number;
      created_at: number;
    }[];
    return rows.map((r) => ({
      id: r.id,
      opponent: r.opponent,
      role: r.role as BattleRecord['role'],
      config: JSON.parse(r.config) as BattleRecord['config'],
      rounds: JSON.parse(r.rounds) as BattleRecord['rounds'],
      result: r.result as BattleRecord['result'],
      myWins: r.my_wins,
      theirWins: r.their_wins,
      createdAt: r.created_at,
    }));
  }

  // drafts -------------------------------------------------------------------

  loadDraft(slug: string, lang: Lang): string | null {
    const row = this.db.prepare('SELECT code FROM drafts WHERE problem_slug = ? AND lang = ?').get(slug, lang) as
      | { code: string }
      | undefined;
    return row ? row.code : null;
  }

  saveDraft(slug: string, lang: Lang, code: string): void {
    this.db
      .prepare(
        `INSERT INTO drafts (problem_slug, lang, code, updated_at) VALUES (?, ?, ?, ?)
         ON CONFLICT (problem_slug, lang) DO UPDATE SET code = excluded.code, updated_at = excluded.updated_at`,
      )
      .run(slug, lang, code, Date.now());
  }

  deleteDraft(slug: string, lang: Lang): void {
    this.db.prepare('DELETE FROM drafts WHERE problem_slug = ? AND lang = ?').run(slug, lang);
  }

  // settings -------------------------------------------------------------------

  getSettings(): Settings {
    const rows = this.db.prepare('SELECT key, value FROM settings').all() as unknown as { key: string; value: string }[];
    const stored: Record<string, unknown> = {};
    for (const r of rows) {
      try {
        stored[r.key] = JSON.parse(r.value);
      } catch {
        // ignore corrupt values
      }
    }
    return sanitizeSettings({ ...DEFAULT_SETTINGS, ...stored });
  }

  setSettings(patch: Partial<Settings>): Settings {
    const next = sanitizeSettings({ ...this.getSettings(), ...patch });
    const stmt = this.db.prepare(
      'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value',
    );
    for (const [k, v] of Object.entries(next)) stmt.run(k, JSON.stringify(v));
    return next;
  }
}

function sanitizeSettings(s: Record<string, unknown>): Settings {
  const theme = s.theme === 'light' ? 'light' : 'dark';
  const fontSize = typeof s.fontSize === 'number' && s.fontSize >= 10 && s.fontSize <= 28 ? Math.round(s.fontSize) : DEFAULT_SETTINGS.fontSize;
  const defaultLang = s.defaultLang === 'rust' || s.defaultLang === 'c' ? s.defaultLang : 'python';
  const vimMode = s.vimMode === true;
  const languageServers = s.languageServers !== false;
  const name = typeof s.displayName === 'string' ? s.displayName.trim().slice(0, 32) : '';
  const displayName = name || defaultDisplayName();
  return { theme, fontSize, defaultLang, vimMode, languageServers, displayName };
}

function defaultDisplayName(): string {
  try {
    const user = os.userInfo().username;
    if (user) return user.charAt(0).toUpperCase() + user.slice(1);
  } catch {
    // no user name available
  }
  return os.hostname().split('.')[0] || DEFAULT_SETTINGS.displayName;
}

function toSummary(r: SubmissionRow): SubmissionSummary {
  return {
    id: r.id,
    slug: r.problem_slug,
    lang: r.lang as Lang,
    verdict: r.verdict as Verdict,
    passed: r.passed,
    total: r.total,
    runtimeMs: r.runtime_ms,
    memoryKb: r.memory_kb,
    createdAt: r.created_at,
  };
}

function stripUndefined<T extends object>(o: T): T {
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null)) as T;
}
