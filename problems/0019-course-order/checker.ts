import type { Checker } from '../../src/core/compare';

/**
 * Several orders can be correct. The expected answer (from the reference
 * solution) tells whether an order exists at all: it is [] exactly when the
 * prerequisites contain a cycle.
 */
const check: Checker = (input, output, expected) => {
  const { n, prerequisites } = input as { n: number; prerequisites: number[][] };
  const order = output as number[];
  if ((expected as number[]).length === 0) {
    return order.length === 0 ? true : 'No valid order exists (the prerequisites contain a cycle), so the answer must be [].';
  }
  if (order.length !== n) return `The order must contain each of the ${n} courses exactly once (got ${order.length} entries).`;
  const position = new Array<number>(n).fill(-1);
  for (let i = 0; i < order.length; i++) {
    const c = order[i]!;
    if (!Number.isInteger(c) || c < 0 || c >= n) return `${c} is not a course number.`;
    if (position[c] !== -1) return `Course ${c} appears more than once.`;
    position[c] = i;
  }
  for (const [course, before] of prerequisites) {
    if (position[before!]! > position[course!]!) return `Course ${before} must come before course ${course}.`;
  }
  return true;
};

export default check;
