import { Constraints, defineGenerator } from '../../src/core/gen';

type Input = { digits: string };

export default defineGenerator<Input>({
  tests(g) {
    const t: Input[] = ['', '2', '9', '22', '79', '234', '777', '7979', '9999', '2345'].map((digits) => ({ digits }));
    for (let r = 0; r < 10; r++) t.push({ digits: g.string(g.int(1, 4), '23456789') });
    return t;
  },

  stress(g) {
    return { digits: g.string(g.int(0, 3), '23456789') };
  },

  scale(g, n) {
    return { digits: g.string(Math.max(0, Math.min(4, n)), '23456789') };
  },

  validate({ digits }) {
    return new Constraints().length(digits, 0, 4, 'digits').check(/^[2-9]*$/.test(digits), 'digits must be between 2 and 9').result();
  },
});
