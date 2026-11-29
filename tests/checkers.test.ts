/**
 * Problem-specific checkers must accept every correct answer and reject wrong ones.
 */

import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadChecker } from '../src/core/problem';
import { REPO_ROOT } from './helpers';

describe('course-order checker', async () => {
  const check = await loadChecker(path.join(REPO_ROOT, 'problems', '0019-course-order'));
  const input = { n: 4, prerequisites: [[1, 0], [2, 0], [3, 1], [3, 2]] };
  const expected = [0, 1, 2, 3];

  it('accepts every valid order', () => {
    expect(check(input, [0, 1, 2, 3], expected)).toBe(true);
    expect(check(input, [0, 2, 1, 3], expected)).toBe(true);
  });

  it('rejects orders that break a prerequisite', () => {
    expect(check(input, [1, 0, 2, 3], expected)).toMatch(/Course 0 must come before course 1/);
    expect(check(input, [0, 1, 3, 2], expected)).toMatch(/Course 2 must come before course 3/);
  });

  it('rejects missing, repeated or unknown courses', () => {
    expect(check(input, [0, 1, 2], expected)).toMatch(/exactly once/);
    expect(check(input, [0, 1, 1, 3], expected)).toMatch(/more than once/);
    expect(check(input, [0, 1, 2, 7], expected)).toMatch(/not a course number/);
    expect(check(input, [], expected)).toMatch(/exactly once/);
  });

  it('requires [] exactly when no order exists', () => {
    const cyclic = { n: 2, prerequisites: [[0, 1], [1, 0]] };
    expect(check(cyclic, [], [])).toBe(true);
    expect(check(cyclic, [0, 1], [])).toMatch(/must be \[\]/);
  });
});
