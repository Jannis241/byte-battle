/**
 * The coach turns a scan of the solution, the problem's target complexity, its editorial
 * and the last verdict into feedback a learner can act on: what the approach looks like,
 * where its weak spot is, one guiding question, and a ladder of tips that reveal a little
 * more each step (the coach's question → the problem's hints → the editorial approach).
 *
 * Nothing here runs code; it is all derived from text, so the wording stays tentative.
 */

import type { Lang } from '../lang';
import type { Signature } from '../signature';
import type { Verdict } from '../verdict';
import { type Cost, compareCost, costLabel, parseComplexity } from './cost';
import { type ScanResult, type Step, scanSolution } from './scan';

export interface CoachProblem {
  sig: Signature;
  tags: string[];
  description: string;
  editorial: string;
  hints: string[];
  complexity?: { time: string; space: string };
  starter: Record<Lang, string>;
  limits?: { timeMs: Record<Lang, number> };
}

export interface CoachResult {
  verdict: Verdict;
  message?: string;
  failedCase?: { input: { name: string; value: string }[]; output?: string; expected: string; status?: string };
}

export type CoachState = 'starter' | 'too-slow' | 'log-slower' | 'on-track' | 'unknown';

export interface CoachPoint {
  tone: 'bad' | 'warn' | 'good' | 'info';
  title: string;
  text: string;
  line?: number;
}

export interface EditorialApproach {
  index: number;
  title: string;
  time: string | null;
  cost: Cost | null;
}

export interface CoachReport {
  state: CoachState;
  /** One sentence that sums it up. */
  headline: string;
  estimate: { label: string; path: Step[]; uncertain: boolean } | null;
  target: string | null;
  /** The editorial approach the solution resembles (same complexity). */
  match: EditorialApproach | null;
  /** The editorial approach that reaches the target complexity. */
  aim: EditorialApproach | null;
  points: CoachPoint[];
  /** The coach's own nudge – the first rung of the tip ladder. */
  question: string;
  /** Common mistakes from the editorial, shown as a checklist. */
  checklist: string[];
}

// ---------------------------------------------------------------------------
// Reading the problem
// ---------------------------------------------------------------------------

export function editorialApproaches(md: string): EditorialApproach[] {
  const out: EditorialApproach[] = [];
  const sections = md.split(/^## /m);
  for (const sec of sections) {
    const m = /^Approach(?:\s+(\d+))?\s*:\s*(.+)$/.exec(sec.split('\n')[0] ?? '');
    if (!m) continue;
    // the time line of the **Complexity** block: "- Time: `O(n)`", or the first bullet that is not about space
    const block = sec.split('**Complexity**')[1] ?? '';
    const bullets = block.split('\n').filter((l) => /^\s*-\s+/.test(l));
    const timeLine = bullets.find((l) => /^\s*-\s*Time\b/i.test(l)) ?? bullets.find((l) => !/^\s*-\s*Space\b/i.test(l)) ?? '';
    const codes = [...timeLine.matchAll(/`(O\([^`]*\))`/g)].map((x) => x[1]!);
    const time = codes.length ? codes.join(', ') : null;
    out.push({ index: m[1] ? Number(m[1]) : out.length + 1, title: m[2]!.trim(), time, cost: time ? parseComplexity(timeLine) : null });
  }
  return out;
}

export function commonMistakes(md: string): string[] {
  const sec = md.split(/^## /m).find((s) => /^Common mistakes/.test(s));
  if (!sec) return [];
  return sec
    .split('\n')
    .filter((l) => /^\s*-\s+/.test(l))
    .map((l) => l.replace(/^\s*-\s+/, '').trim());
}

const SUPER: Record<string, string> = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };

function parseBound(text: string): number | null {
  const t = text.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (s) => `^${[...s].map((c) => SUPER[c]).join('')}`).replace(/\s+/g, '');
  const m = /^(?:(\d+(?:\.\d+)?)[·*x×])?10\^(\d+)/.exec(t) ?? /^(\d+(?:\.\d+)?)[·*x×]10\^(\d+)/.exec(t);
  if (m) return (m[1] ? Number(m[1]) : 1) * 10 ** Number(m[2]);
  const plain = /^(\d[\d,]*)/.exec(t);
  return plain ? Number(plain[1]!.replace(/,/g, '')) : null;
}

/** The largest input size the constraints allow (lengths, n, number of nodes …). */
export function maxInputSize(description: string): number | null {
  const constraints = description.split('**Constraints')[1] ?? '';
  let best: number | null = null;
  for (const line of constraints.split('\n')) {
    if (!/length|\bn\b|\bm\b|number of|\.size|nodes|words|calls/i.test(line)) continue;
    for (const m of line.matchAll(/<=\s*([0-9][0-9 ·⁰¹²³⁴⁵⁶⁷⁸⁹^.*,]*)/g)) {
      const v = parseBound(m[1]!);
      if (v !== null && v >= 10 && v <= 1e7 && (best === null || v > best)) best = v;
    }
  }
  return best;
}

function powerOfTen(x: number): string {
  if (!Number.isFinite(x) || x > 1e300) return 'astronomically many';
  const e = Math.round(Math.log10(Math.max(1, x)));
  const sup = String(e)
    .split('')
    .map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(d)])
    .join('');
  return `about 10${sup}`;
}

function stepsFor(c: Cost, n: number): number {
  if (c.exp) return 2 ** Math.min(n, 1100);
  return n ** c.poly * Math.log2(Math.max(2, n)) ** c.logs;
}

// ---------------------------------------------------------------------------
// Guiding questions
// ---------------------------------------------------------------------------

/** One question per pattern: it points at the idea without giving the solution away. */
const PATTERN_QUESTIONS: [tag: string, question: string][] = [
  ['sliding-window', 'When the window moves by one step, only one element enters and one leaves. Can you update what you know about the window instead of recomputing it?'],
  ['two-pointers', 'If the values were sorted (or already are), could two indices that move towards each other replace the inner loop?'],
  ['prefix-sum', 'Could running totals (prefix sums), computed once, give you the sum of any range in O(1)?'],
  ['monotonic-stack', 'Which elements are still waiting for their answer? Could they wait on a stack until the element that answers them arrives?'],
  ['stack', 'Is the most recent unfinished item always the one you need next? That is exactly what a stack gives you.'],
  ['hash-table', 'What do you search for in the inner loop? A hash map or set can tell you in O(1) whether you have already seen it.'],
  ['binary-search', 'Is there a yes/no question about the answer whose result flips only once? Then each check can rule out half of the candidates.'],
  ['heap', 'Do you repeatedly need the smallest or largest element? A heap gives it to you in O(log n) instead of a full scan.'],
  ['dynamic-programming', 'Do you solve the same smaller problem many times? Write down what one state means and store each answer once.'],
  ['greedy', 'Is there a choice you can make right now that never needs to be undone? Try to argue why it is safe.'],
  ['union-find', 'Could you merge groups as the connections arrive, instead of searching the whole graph again?'],
  ['trie', 'Many words share their beginnings. Could a tree of prefixes let you walk them all at once?'],
  ['topological-sort', 'Which items have no unmet requirements right now? Taking those first and repeating avoids searching again and again.'],
  ['shortest-path', 'Do you explore the cheapest unfinished option first? That is what makes Dijkstra correct and fast.'],
  ['bfs', 'Do you visit any node more than once? Mark it the moment you first reach it.'],
  ['dfs', 'Do you visit any node more than once? Mark it the moment you first reach it.'],
  ['graph', 'Do you visit any node more than once? Mark it the moment you first reach it.'],
  ['intervals', 'After sorting by start (or by end), which intervals can still interact with the current one?'],
  ['sorting', 'Would sorting first make the structure you are looking for obvious?'],
  ['bit-manipulation', 'Is there a bit trick – XOR cancelling pairs, shifting instead of dividing – that removes extra work or memory?'],
  ['backtracking', 'Can you notice early that a partial choice cannot lead to an answer, and stop exploring it right there?'],
  ['math', 'Is there a formula or a property of the numbers that saves you from simulating every step?'],
];

function patternQuestion(tags: string[]): string | null {
  for (const [tag, q] of PATTERN_QUESTIONS) if (tags.includes(tag)) return q;
  return null;
}

// ---------------------------------------------------------------------------
// Runtime errors, compile errors and wrong answers
// ---------------------------------------------------------------------------

const RUNTIME_PATTERNS: [RegExp, string, string][] = [
  [/IndexError|index out of (range|bounds)|out of bounds/i, 'An index is outside the list', 'Check the smallest inputs (empty, one element) and every place that reads `i + 1`, `i - 1` or `[-1]`.'],
  [/RecursionError|maximum recursion|stack overflow/i, 'The recursion never stops (or goes very deep)', 'Make sure every recursive call moves towards a base case, and that the base case is checked first.'],
  [/KeyError/i, 'A dictionary lookup for a missing key', 'Use `.get(key, default)`, a `defaultdict`, or check `key in d` first.'],
  [/ZeroDivisionError|divide by zero|division by zero/i, 'Division by zero', 'Which input makes the divisor 0? Handle it before dividing.'],
  [/NoneType|unwrap\(\)` on a `None`|on a `None` value/i, 'Something is None/empty where a value was expected', 'An empty node, a missing return value or an empty Option – check those cases before using the value.'],
  [/subtract with overflow/i, 'A `usize` went below zero', 'In Rust, `i - 1` on `usize` panics when `i == 0`. Use `i32`/`i64`, check first, or `checked_sub`.'],
  [/add with overflow|multiply with overflow|overflow/i, 'A number got too large for its type', 'Values can exceed 32 bits – use `i64`/`long long` for sums and products.'],
  [/Segmentation fault|SIGSEGV|signal 11|access violation/i, 'Memory outside an array or a null pointer was used', 'Check array bounds, the size you passed to malloc, and NULL pointers (empty lists, missing children).'],
  [/Abort|SIGABRT|double free|free\(\)/i, 'The program aborted (often a memory error)', 'Freeing something twice or writing past an allocation causes this.'],
];

const COMPILE_PATTERNS: [RegExp, string][] = [
  [/mismatched types|expected `?(i32|usize|i64)/i, 'Rust does not mix integer types: convert with `as usize`, `as i32` or `as i64`.'],
  [/borrow|cannot move|moved value/i, 'A borrow-checker error: clone the value, borrow it (`&`), or restructure so that one owner modifies it at a time.'],
  [/implicit declaration|undeclared|not declared|cannot find/i, 'A name is unknown: a typo, a missing helper function, or a helper defined after its first use (declare it first in C).'],
  [/expected ';'|expected ‘;’|expected expression/i, 'A syntax error – often a missing `;`, `)` or `}` just before the reported line.'],
];

// ---------------------------------------------------------------------------
// The report
// ---------------------------------------------------------------------------

function normalize(code: string): string {
  return code.replace(/\s+/g, '');
}

function sameCost(a: Cost | null, b: Cost | null): boolean {
  return a !== null && b !== null && compareCost(a, b) === 0;
}

export function buildCoachReport(problem: CoachProblem, lang: Lang, code: string, result?: CoachResult): CoachReport {
  const approaches = editorialApproaches(problem.editorial);
  const checklist = commonMistakes(problem.editorial);
  const targetText = problem.complexity?.time ?? null;
  const target = targetText ? parseComplexity(targetText) : null;
  const aim = target ? ([...approaches].reverse().find((a) => sameCost(a.cost, target)) ?? approaches[approaches.length - 1] ?? null) : (approaches[approaches.length - 1] ?? null);
  const points: CoachPoint[] = [];

  if (normalize(code) === normalize(problem.starter[lang]) || normalize(code) === '') {
    return {
      state: 'starter',
      headline: 'Nothing to analyze yet – write a first version, even a slow one.',
      estimate: null,
      target: targetText,
      match: null,
      aim,
      points: [
        {
          tone: 'info',
          title: 'Start simple',
          text: 'Solve Example 1 by hand and write down the steps you took. Turning that into code usually gives a correct (maybe slow) first solution – the coach then shows you where to speed it up.',
        },
      ],
      question: 'How would you find the answer for Example 1 with pen and paper? Which steps do you repeat?',
      checklist,
    };
  }

  let scan: ScanResult | null = null;
  try {
    scan = scanSolution(lang, code, problem.sig);
  } catch {
    scan = null;
  }
  const cost = scan?.cost ?? null;
  const cmp = cost && target ? compareCost(cost, target) : null;
  const uncertain = scan?.uncertain ?? false;
  let state: CoachState = cost === null || target === null ? 'unknown' : cmp! <= 0 ? 'on-track' : !cost.exp && !target.exp && cost.poly === target.poly ? 'log-slower' : 'too-slow';
  const verdict = result?.verdict;
  const accepted = verdict === 'accepted';
  // the judge has the last word: an accepted solution is fast enough, whatever the estimate says
  if (accepted && state === 'too-slow' && uncertain) state = 'log-slower';
  const match = cost ? (approaches.find((a) => sameCost(a.cost, cost)) ?? null) : null;
  const label = cost ? costLabel(cost) : null;

  // --- the approach -------------------------------------------------------------
  if (scan && cost) {
    const f = scan.features;
    const tools: string[] = [];
    if (f.hashing) tools.push('a hash map/set');
    if (f.sorting) tools.push('sorting');
    if (f.heap) tools.push('a heap');
    if (f.binarySearch) tools.push('binary search');
    if (f.twoPointers) tools.push('pointers that only move forward');
    if (f.stack) tools.push('a stack');
    if (f.recursion === 'memo') tools.push('memoized recursion');
    else if (f.recursion === 'traversal') tools.push('a recursive traversal');
    else if (f.recursion === 'exponential') tools.push('recursion that branches');
    points.push({
      tone: 'info',
      title: `Your approach: about ${label}${uncertain ? ' (depends on a parameter)' : ''}`,
      text:
        (scan.path.length ? `What drives it: ${scan.path.map((s) => `${s.text} (line ${s.line})`).join(', then ')}.` : 'No loop over the input – constant work per call.') +
        (tools.length ? ` It uses ${tools.join(', ')}.` : '') +
        (match ? ` This matches the editorial's Approach ${match.index}: “${match.title}”.` : ''),
      ...(scan.path[0] ? { line: scan.path[0].line } : {}),
    });
  }

  // --- speed ------------------------------------------------------------------------
  const n = maxInputSize(problem.description);
  if (state === 'too-slow' && cost && target) {
    const steps = n ? stepsFor(cost, n) : null;
    const good = n ? stepsFor(target, n) : null;
    const tl = problem.limits?.timeMs[lang];
    points.push({
      tone: accepted ? 'warn' : 'bad',
      title: accepted ? `Accepted – but there is a faster way: ${targetText}` : `Too slow for the largest inputs: the target is ${targetText}`,
      text:
        (uncertain
          ? `The estimate depends on a number parameter: if it can be as large as the input, this is ${label}. `
          : '') +
        (steps !== null && good !== null
          ? `With inputs up to ${n!.toLocaleString('en-US')}, ${label} means ${powerOfTen(steps)} steps, ${targetText} only ${powerOfTen(good)}. A computer does roughly 10⁸ simple steps per second${lang === 'python' ? ' (Python about 10⁷)' : ''}${tl ? `, and the time limit is ${tl >= 1000 ? `${tl / 1000} s` : `${tl} ms`}` : ''}.`
          : `${label} grows faster than ${targetText} – the largest tests are built so that only the faster approach finishes in time.`),
      ...(scan?.path.at(-1) ? { line: scan.path.at(-1)!.line } : {}),
    });
    if (scan?.features.hiddenLinear) {
      points.push({
        tone: 'warn',
        title: 'Hidden work inside a loop',
        text: `Line ${scan.features.hiddenLinear.line}: ${scan.features.hiddenLinear.text}. That turns one loop into two.`,
        line: scan.features.hiddenLinear.line,
      });
    }
  } else if (state === 'log-slower' && cost && target) {
    points.push({
      tone: accepted ? 'info' : 'warn',
      title: accepted ? `Good enough – ${targetText} is possible` : `Close: ${label} vs. the target ${targetText}`,
      text: uncertain
        ? `Your loops depend on a number parameter (like k); if it stays small, this is as fast as ${targetText}.`
        : `The difference is only a log factor (often from sorting or a heap). That usually passes; the editorial shows how to avoid it${aim ? ` (Approach ${aim.index})` : ''}.`,
    });
  } else if (state === 'on-track' && target) {
    points.push({
      tone: 'good',
      title: `Fast enough: the target is ${targetText}`,
      text: accepted
        ? 'Your approach has the target complexity and the judge accepted it. Compare it with the editorial to see other ways of thinking about the problem.'
        : verdict && verdict !== 'time_limit_exceeded'
          ? 'The idea is fast enough – the problem is in the details. Go through the checklist below and test the smallest inputs.'
          : 'Your approach already has the target complexity. Now make sure it is correct on every edge case.',
    });
    if (verdict === 'time_limit_exceeded') {
      points.push({
        tone: 'warn',
        title: 'The estimate looks fine, but the judge timed out',
        text: 'Look for a loop that never ends, work hidden in a library call, or a data structure used the slow way (e.g. `list.pop(0)` or `x in list` in Python, `.chars().nth()` in Rust, `strlen` in a loop condition in C).',
      });
    }
  }
  if (scan?.features.popFront) {
    points.push({
      tone: 'warn',
      title: 'Removing from the front of an array',
      text: `Line ${scan.features.popFront.line}: ${scan.features.popFront.text}. ${lang === 'python' ? 'Use `collections.deque` and `popleft()`' : lang === 'rust' ? 'Use `VecDeque` and `pop_front()`' : 'Keep a head index instead of moving the elements'} – O(1) instead of O(n).`,
      line: scan.features.popFront.line,
    });
  }
  if (problem.complexity && /^O\(1\)/.test(problem.complexity.space) && scan?.features.hashing && state === 'on-track') {
    points.push({ tone: 'info', title: 'Follow-up: less memory', text: `Your solution uses extra memory for a hash map or set; the best solutions need only ${problem.complexity.space} extra space.` });
  }

  // --- the verdict ----------------------------------------------------------------------
  if (verdict === 'wrong_answer' && result?.failedCase) {
    const size = result.failedCase.input.reduce((a, f) => a + f.value.length, 0);
    points.unshift({
      tone: 'bad',
      title: 'Wrong answer',
      text:
        size <= 40
          ? 'It fails on a small input – trace it by hand, or click “Use as test case” and step through it with Debug.'
          : 'It fails on a larger input. Look for an edge case the examples do not show: duplicates, negative numbers, an empty part, values at the limits.',
    });
  } else if (verdict === 'runtime_error') {
    const msg = result?.message ?? '';
    const hit = RUNTIME_PATTERNS.find(([re]) => re.test(msg));
    points.unshift({ tone: 'bad', title: hit ? hit[1] : 'Runtime error', text: hit ? hit[2] : 'The program crashed. Read the message from the bottom up – the last line names the error and the line number.' });
  } else if (verdict === 'compile_error') {
    const msg = result?.message ?? '';
    const hit = COMPILE_PATTERNS.find(([re]) => re.test(msg));
    points.unshift({ tone: 'bad', title: 'Compile error', text: `Fix the first error first – later ones are often follow-ups.${hit ? ` ${hit[1]}` : ''}` });
  } else if (verdict === 'memory_limit_exceeded') {
    points.unshift({ tone: 'bad', title: 'Memory limit exceeded', text: 'Do you store more than you need? A table row can often replace a whole table, and copies of lists or strings add up quickly.' });
  }
  if ((lang === 'c' || lang === 'rust') && /64-bit|larger than (a )?32-bit|2³¹|10¹⁸|10⁹/.test(problem.description) && !/long\s+long|int64_t|\bi64\b|\bu64\b|\bi128\b/.test(code)) {
    points.push({ tone: 'info', title: 'Watch the integer size', text: 'The values can get large here – sums or products may need 64-bit integers (`long long` in C, `i64` in Rust).' });
  }

  // --- the question ------------------------------------------------------------------
  let question: string;
  const f = scan?.features;
  if (state === 'too-slow' && f?.recursion === 'exponential') {
    question = 'Your recursion solves the same subproblem again and again. What if you stored each answer the first time you computed it?';
  } else if (state === 'too-slow' && f?.hiddenLinear && /searches|scans/.test(f.hiddenLinear.text)) {
    question = 'Inside your loop you search a list for a value. Which data structure answers “have I seen x?” in O(1)?';
  } else if (state === 'too-slow' && cost?.exp) {
    question = patternQuestion(problem.tags) ?? 'Trying every possibility explodes. What do you really need to know about the earlier choices to make the next one?';
  } else if (state === 'too-slow' && f?.sorting && target && target.logs === 0 && cost && cost.poly === target.poly + 1) {
    question = 'Is the sorting really needed? Counting or a hash map can often give you the same information in O(n).';
  } else if (state === 'too-slow') {
    question = patternQuestion(problem.tags) ?? 'Which work in your inner loop repeats for every element? How could you remember it instead of redoing it?';
  } else if (state === 'log-slower') {
    question = f?.sorting ? 'Could you get what the sorting gives you without sorting – for example by counting or with a hash map?' : 'Where does the log factor come from? Is there a structure that answers the same question in O(1)?';
  } else if (verdict === 'wrong_answer' || verdict === 'runtime_error') {
    question = 'Which input breaks your idea? Try the smallest cases (empty, one element, all equal) and the largest values by hand.';
  } else if (accepted) {
    question = 'Can you explain in two sentences why your solution is correct? Then read the editorial and compare.';
  } else {
    question = patternQuestion(problem.tags) ?? 'What is the one piece of information you need at each step? Keep exactly that, and nothing more.';
  }

  const headline =
    state === 'unknown'
      ? 'The coach could not estimate the complexity of this code.'
      : state === 'too-slow'
        ? accepted
          ? `Accepted – but your approach looks like ${label}, and ${targetText} is possible.`
          : `Your approach looks like ${label}; a good solution needs ${targetText}.`
        : state === 'log-slower'
          ? `Your approach looks like ${label} – close to the target ${targetText}.`
          : verdict === 'wrong_answer'
            ? `The approach looks fast enough (${label}) – the bug is in the details.`
            : accepted
              ? `Accepted with ${label} – that matches the target.`
              : `Your approach looks like ${label} – that matches the target ${targetText}.`;

  return {
    state,
    headline,
    estimate: cost ? { label: label!, path: scan!.path, uncertain } : null,
    target: targetText,
    match,
    aim,
    points,
    question,
    checklist,
  };
}
