import { describe, expect, it } from 'vitest';
import { type PlayerProgress, type RoundOutcome, decideRound, matchWinner } from '../src/shared/collab';

const MIN = 60_000;
const p = (x: Partial<PlayerProgress>): PlayerProgress => ({ submissions: 0, wrong: 0, bestPassed: 0, total: 10, ...x });

describe('battle rounds', () => {
  it('stays open while nobody solved and time remains', () => {
    expect(decideRound(p({}), p({ bestPassed: 5 }), 5 * MIN, 15 * MIN, 0)).toBeNull();
  });

  it('without penalties the first accepted solution wins immediately', () => {
    const o = decideRound(p({ solvedAtMs: 3 * MIN, bestPassed: 10 }), p({ bestPassed: 9, wrong: 2 }), 3 * MIN, 15 * MIN, 0);
    expect(o?.winner).toBe('host');
  });

  it('with penalties the round stays open while the other can still be faster', () => {
    const penalty = 2 * MIN;
    // host solved at 3 min with 2 wrong submissions -> 7 min adjusted
    const host = p({ solvedAtMs: 3 * MIN, wrong: 2 });
    expect(decideRound(host, p({ wrong: 0 }), 4 * MIN, 15 * MIN, penalty)).toBeNull();
    // guest solves at 5 min without mistakes -> 5 min < 7 min: guest wins
    expect(decideRound(host, p({ solvedAtMs: 5 * MIN }), 5 * MIN, 15 * MIN, penalty)?.winner).toBe('guest');
    // at 7 min the guest cannot beat 7 min any more
    expect(decideRound(host, p({ wrong: 0 }), 7 * MIN, 15 * MIN, penalty)?.winner).toBe('host');
    // the guest's own wrong submissions count against them
    expect(decideRound(host, p({ wrong: 1 }), 5 * MIN, 15 * MIN, penalty)?.winner).toBe('host');
  });

  it('both solved: penalties, then solve time, then draw', () => {
    const penalty = MIN;
    expect(decideRound(p({ solvedAtMs: 5 * MIN, wrong: 3 }), p({ solvedAtMs: 6 * MIN }), 6 * MIN, 15 * MIN, penalty)?.winner).toBe('guest');
    expect(decideRound(p({ solvedAtMs: 4 * MIN, wrong: 1 }), p({ solvedAtMs: 5 * MIN }), 6 * MIN, 15 * MIN, penalty)?.winner).toBe('host');
    expect(decideRound(p({ solvedAtMs: 5 * MIN }), p({ solvedAtMs: 5 * MIN }), 6 * MIN, 15 * MIN, 0)?.winner).toBe('draw');
  });

  it('time up: more tests passed wins, then whoever reached them first', () => {
    expect(decideRound(p({ bestPassed: 7 }), p({ bestPassed: 4 }), 15 * MIN, 15 * MIN, 0)?.winner).toBe('host');
    expect(decideRound(p({ bestPassed: 7, bestAtMs: 9 * MIN }), p({ bestPassed: 7, bestAtMs: 8 * MIN }), 15 * MIN, 15 * MIN, 0)?.winner).toBe('guest');
    expect(decideRound(p({}), p({}), 15 * MIN, 15 * MIN, 0)?.winner).toBe('draw');
  });

  it('waits for submissions that are still being judged', () => {
    const host = p({ solvedAtMs: 3 * MIN });
    // the guest started a submission before the host's accepted one
    expect(decideRound(host, p({ pendingAtMs: 2 * MIN }), 4 * MIN, 15 * MIN, 0)).toBeNull();
    // ... and one after it: that cannot win any more
    expect(decideRound(host, p({ pendingAtMs: 3.5 * MIN }), 4 * MIN, 15 * MIN, 0)?.winner).toBe('host');
    // time is up, but a submission from before is still running
    expect(decideRound(p({ bestPassed: 3 }), p({ pendingAtMs: 14 * MIN }), 15 * MIN, 15 * MIN, 0)).toBeNull();
    expect(decideRound(p({ solvedAtMs: 14.5 * MIN }), p({ pendingAtMs: 14 * MIN }), 15 * MIN, 15 * MIN, 0)).toBeNull();
  });

  it('time up with one solver: the solver wins even with penalties', () => {
    expect(decideRound(p({ solvedAtMs: 14 * MIN, wrong: 5 }), p({ bestPassed: 9 }), 15 * MIN, 15 * MIN, 5 * MIN)?.winner).toBe('host');
  });
});

describe('matches', () => {
  const won = (winner: RoundOutcome['winner']): RoundOutcome => ({ winner, reason: '', host: p({}), guest: p({}) });

  it('best of three ends at two wins', () => {
    expect(matchWinner([won('host')], 3)).toBeNull();
    expect(matchWinner([won('host'), won('host')], 3)).toBe('host');
    expect(matchWinner([won('host'), won('guest')], 3)).toBeNull();
    expect(matchWinner([won('host'), won('guest'), won('guest')], 3)).toBe('guest');
  });

  it('draws: all rounds played without a majority', () => {
    expect(matchWinner([won('draw')], 1)).toBe('draw');
    expect(matchWinner([won('host'), won('draw'), won('guest')], 3)).toBe('draw');
    expect(matchWinner([won('host'), won('draw'), won('draw')], 3)).toBe('host');
  });
});
