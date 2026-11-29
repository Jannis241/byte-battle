/**
 * Generates tests.json for problems: inputs from problem.json examples and
 * generator.ts, expected answers from solutions/optimal.py.
 *
 *   npm run gen-tests                # all problems
 *   npm run gen-tests -- pair-sum    # selected problems
 */

import fs from 'node:fs';
import path from 'node:path';
import { listProblemDirs, loadGenerator, loadProblem, serializeTestsFile, testsFilePath } from '../src/core/problem';
import { buildInputs, referenceAnswers, validateInputs } from '../src/core/testgen';
import { CACHE_DIR, PROBLEMS_DIR, bbRun, color, selectProblemDirs, toolchainsOrExit } from './lib';

const toolchains = await toolchainsOrExit(['python']);
const dirs = selectProblemDirs(process.argv.slice(2), listProblemDirs(PROBLEMS_DIR));
let failed = 0;

for (const dir of dirs) {
  const name = path.basename(dir);
  try {
    const problem = loadProblem(dir);
    const gen = await loadGenerator(dir);
    const inputs = buildInputs(problem, gen);
    validateInputs(problem, gen, inputs.examples, 'example');
    validateInputs(problem, gen, inputs.tests, 'test');
    const all = [...inputs.examples, ...inputs.tests];
    const answers = await referenceAnswers(problem, all, { toolchains, cacheDir: CACHE_DIR, bbRun: bbRun() });
    const file = {
      version: 1 as const,
      examples: inputs.examples.map((input, i) => ({ input, expected: answers[i]! })),
      tests: inputs.tests.map((input, i) => ({ input, expected: answers[inputs.examples.length + i]! })),
    };
    const text = serializeTestsFile(file);
    fs.writeFileSync(testsFilePath(dir), text);
    console.log(
      `${color.green('✓')} ${name}: ${file.examples.length} examples, ${file.tests.length} tests, ${(Buffer.byteLength(text) / 1024).toFixed(0)} KB`,
    );
  } catch (e) {
    failed++;
    console.log(`${color.red('✗')} ${name}: ${(e as Error).message}`);
  }
}

process.exit(failed ? 1 : 0);
