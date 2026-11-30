/**
 * Messages between two Byte Battle apps in a LAN session, and the battle rules.
 * Pure TypeScript (used by the renderer and by tests).
 */

import type { Verdict } from '../core/verdict';
import type { Difficulty, Lang } from './api';

export type Role = 'host' | 'guest';
export type CollabMode = 'pair' | 'battle';

export interface BattleConfig {
  /** Random problem per round (filtered by difficulty) or one fixed problem. */
  pick: 'random' | 'specific';
  slug?: string;
  difficulty: 'any' | Difficulty;
  /** Random problems only from this topic (a tag id). */
  topic?: string;
  minutes: number;
  rounds: 1 | 3 | 5;
  /** Added to the solve time for every wrong submission before solving. */
  penaltyMinutes: number;
}

export const DEFAULT_BATTLE: BattleConfig = { pick: 'random', difficulty: 'easy', minutes: 15, rounds: 1, penaltyMinutes: 0 };

export interface PlayerProgress {
  submissions: number;
  /** Submissions that were not accepted (before solving). */
  wrong: number;
  /** Most tests passed by one submission. */
  bestPassed: number;
  total: number;
  /** Elapsed ms (since round start) when bestPassed was first reached. */
  bestAtMs?: number;
  /** Elapsed ms when the problem was solved (when the accepted submission was started). */
  solvedAtMs?: number;
  /** Elapsed ms when a submission that is still being judged was started. */
  pendingAtMs?: number;
  runtimeMs?: number;
  memoryKb?: number;
  lang?: Lang;
}

export const EMPTY_PROGRESS: PlayerProgress = { submissions: 0, wrong: 0, bestPassed: 0, total: 0 };

export interface RoundOutcome {
  winner: Role | 'draw';
  reason: string;
  host: PlayerProgress;
  guest: PlayerProgress;
}

export type CollabMessage =
  | { t: 'mode'; mode: CollabMode | null }
  | { t: 'open'; slug: string; lang: Lang }
  | { t: 'yjs'; u: string }
  | { t: 'doc-ready'; key: string }
  | { t: 'cursor'; key: string; anchor: string; head: string }
  | { t: 'chat'; text: string; at: number }
  | { t: 'result'; kind: 'run' | 'submit'; slug: string; lang: Lang; verdict: Verdict | 'invalid_input'; passed?: number; total?: number; runtimeMs?: number }
  | { t: 'interview'; interviewer: Role | null }
  | { t: 'hint'; slug: string; index: number }
  | { t: 'ping'; at: number }
  | { t: 'pong'; at: number; hostTime: number }
  | { t: 'battle-config'; config: BattleConfig }
  | { t: 'battle-round'; round: number; slug: string; startsAt: number; durationMs: number }
  | { t: 'battle-progress'; round: number; progress: PlayerProgress }
  | { t: 'battle-round-end'; round: number; outcome: RoundOutcome }
  | { t: 'battle-code'; round: number; lang: Lang; code: string }
  /** The player is editing (sent at most every few seconds). */
  | { t: 'battle-typing'; round: number }
  | { t: 'battle-end' }
  /** Sent after a window reload: the other side sends its state again. */
  | { t: 'sync-request' };

export function isCollabMessage(x: unknown): x is CollabMessage {
  return typeof x === 'object' && x !== null && typeof (x as { t?: unknown }).t === 'string';
}

// ---------------------------------------------------------------------------
// battle rules
// ---------------------------------------------------------------------------

/** Solve time plus penalties – lower is better. */
export function adjustedTime(p: PlayerProgress, penaltyMs: number): number {
  return (p.solvedAtMs ?? Infinity) + penaltyMs * p.wrong;
}

const other = (r: Role): Role => (r === 'host' ? 'guest' : 'host');

/**
 * Decides a round, or returns null while it is still open.
 *   - Both solved: lower solve time + penalties wins; then the earlier solve; else draw.
 *   - One solved: it is over as soon as the other cannot beat that time any more
 *     (immediately without penalties) or the time is up.
 *   - Nobody solved when the time is up: more tests passed wins; then whoever reached
 *     that count first; else draw.
 * A submission that is still being judged (pendingAtMs) may still win, so the round
 * waits for it. Times are measured from the round start; a submission counts from the
 * moment it was started, so a slower computer does not lose time while judging.
 */
export function decideRound(host: PlayerProgress, guest: PlayerProgress, elapsedMs: number, durationMs: number, penaltyMs: number): RoundOutcome | null {
  const timeUp = elapsedMs >= durationMs;
  const p = { host, guest };
  const solved = (r: Role) => p[r].solvedAtMs !== undefined;
  const pending = (r: Role) => p[r].pendingAtMs !== undefined;
  /** The best adjusted time `r` could still reach. */
  const earliest = (r: Role) => Math.min(elapsedMs, p[r].pendingAtMs ?? Infinity) + penaltyMs * p[r].wrong;
  const result = (winner: Role | 'draw', reason: string): RoundOutcome => ({ winner, reason, host, guest });

  if (solved('host') && solved('guest')) {
    const h = adjustedTime(host, penaltyMs);
    const g = adjustedTime(guest, penaltyMs);
    if (h !== g) return result(h < g ? 'host' : 'guest', penaltyMs > 0 ? 'faster solution (including penalties)' : 'faster solution');
    if (host.solvedAtMs !== guest.solvedAtMs) return result(host.solvedAtMs! < guest.solvedAtMs! ? 'host' : 'guest', 'solved earlier');
    return result('draw', 'same time');
  }
  for (const r of ['host', 'guest'] as Role[]) {
    if (solved(r) && !solved(other(r))) {
      if (earliest(other(r)) >= adjustedTime(p[r], penaltyMs)) return result(r, 'solved the problem');
      if (timeUp && !pending(other(r))) return result(r, 'solved the problem');
      return null;
    }
  }
  if (!timeUp || pending('host') || pending('guest')) return null;
  if (host.bestPassed !== guest.bestPassed) return result(host.bestPassed > guest.bestPassed ? 'host' : 'guest', 'more tests passed');
  if (host.bestPassed > 0 && host.bestAtMs !== guest.bestAtMs && host.bestAtMs !== undefined && guest.bestAtMs !== undefined) {
    return result(host.bestAtMs < guest.bestAtMs ? 'host' : 'guest', 'reached the same number of tests earlier');
  }
  return result('draw', 'nobody solved it');
}

export interface MatchScore {
  host: number;
  guest: number;
  played: number;
}

export function matchScore(outcomes: RoundOutcome[]): MatchScore {
  return {
    host: outcomes.filter((o) => o.winner === 'host').length,
    guest: outcomes.filter((o) => o.winner === 'guest').length,
    played: outcomes.length,
  };
}

/** The match is over when someone has a majority of the rounds or all rounds are played. */
export function matchWinner(outcomes: RoundOutcome[], rounds: number): Role | 'draw' | null {
  const s = matchScore(outcomes);
  const needed = Math.floor(rounds / 2) + 1;
  if (s.host >= needed) return 'host';
  if (s.guest >= needed) return 'guest';
  if (s.played >= rounds) return s.host === s.guest ? 'draw' : s.host > s.guest ? 'host' : 'guest';
  return null;
}
