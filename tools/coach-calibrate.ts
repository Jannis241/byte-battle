/**
 * Runs the coach's code scanner over every reference solution (should be "on track")
 * and every brute-force solution (should usually be slower than the target).
 * Usage: npx tsx tools/coach-calibrate.ts [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { LANGS, LANG_EXT } from '../src/core/lang';
import { listProblemDirs, loadProblem } from '../src/core/problem';
import { compareCost, costLabel, parseComplexity } from '../src/core/coach/cost';
import { scanSolution } from '../src/core/coach/scan';

const verbose = process.argv.includes('--verbose');
const root = path.resolve(import.meta.dirname, '..', 'problems');
let optimalTotal = 0;
let optimalSlow = 0;
let bruteTotal = 0;
let bruteSlow = 0;
const problemsOut: string[] = [];
for (const dir of listProblemDirs(root)) {
  const p = loadProblem(dir);
  const target = parseComplexity(p.complexity?.time ?? '');
  if (!target) continue;
  for (const lang of LANGS) {
    const file = path.join(dir, 'solutions', `optimal.${LANG_EXT[lang]}`);
    if (!fs.existsSync(file)) continue;
    const r = scanSolution(lang, fs.readFileSync(file, 'utf8'), p.sig);
    optimalTotal++;
    if (r.cost && compareCost(r.cost, target) > 0) {
      optimalSlow++;
      problemsOut.push(`OPTIMAL ${p.slug} ${lang}: ${costLabel(r.cost)} > ${p.complexity!.time}  ${r.path.map((s) => `L${s.line} ${s.text}`).join(' | ')}`);
    }
  }
  const brute = path.join(dir, 'solutions', 'brute.py');
  if (fs.existsSync(brute) && p.validation?.bruteMustTle) {
    const r = scanSolution('python', fs.readFileSync(brute, 'utf8'), p.sig);
    bruteTotal++;
    if (r.cost && compareCost(r.cost, target) > 0) bruteSlow++;
    else if (verbose) problemsOut.push(`BRUTE ${p.slug}: ${r.cost ? costLabel(r.cost) : '?'} <= ${p.complexity!.time}  ${r.path.map((s) => `L${s.line} ${s.text}`).join(' | ')}`);
  }
}
console.log(problemsOut.join('\n'));
console.log(`optimal flagged too slow: ${optimalSlow}/${optimalTotal}; brute (must TLE) recognised as slower: ${bruteSlow}/${bruteTotal}`);
