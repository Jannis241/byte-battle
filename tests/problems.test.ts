/**
 * Fast consistency checks for all problems (the full check with real runs is `npm run validate`).
 */

import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { starterCode } from '../src/core/codegen';
import { jsonEqual } from '../src/core/json';
import { LANGS } from '../src/core/lang';
import { listProblemDirs, loadGenerator, loadProblem, loadTestsFile, problemFolderName } from '../src/core/problem';
import { buildInputs, checkAnswer, validateInputs } from '../src/core/testgen';
import { REPO_ROOT } from './helpers';

const dirs = listProblemDirs(path.join(REPO_ROOT, 'problems'));

describe('problems', () => {
  it('exist', () => {
    expect(dirs.length).toBeGreaterThan(0);
  });

  it('have unique ids and slugs', () => {
    const problems = dirs.map(loadProblem);
    expect(new Set(problems.map((p) => p.id)).size).toBe(problems.length);
    expect(new Set(problems.map((p) => p.slug)).size).toBe(problems.length);
  });

  describe.each(dirs.map((d) => [path.basename(d), d]))('%s', (_name, dir) => {
    it('is consistent', async () => {
      const p = loadProblem(dir);
      expect(path.basename(dir)).toBe(problemFolderName(p.id, p.slug));
      for (const f of ['solutions/optimal.py', 'solutions/optimal.rs', 'solutions/optimal.c', 'solutions/brute.py']) {
        expect(fs.existsSync(path.join(dir, f)), f).toBe(true);
      }
      const gen = await loadGenerator(dir);
      const inputs = buildInputs(p, gen);
      validateInputs(p, gen, [...inputs.examples, ...inputs.tests], 'input');
      const file = loadTestsFile(dir);
      expect(file, 'tests.json').not.toBeNull();
      expect(file!.examples.length).toBe(inputs.examples.length);
      expect(file!.tests.length).toBe(inputs.tests.length);
      file!.examples.forEach((c, i) => expect(jsonEqual(c.input as never, inputs.examples[i] as never), `example ${i + 1} out of date`).toBe(true));
      file!.tests.forEach((c, i) => expect(jsonEqual(c.input as never, inputs.tests[i] as never), `test ${i + 1} out of date – run npm run gen-tests`).toBe(true));
      for (const c of [...file!.examples, ...file!.tests]) expect(checkAnswer(p, c.input, c.expected)).toBeNull();
      for (const lang of LANGS) expect(starterCode(p.sig, lang).length).toBeGreaterThan(0);
    });
  });
});
