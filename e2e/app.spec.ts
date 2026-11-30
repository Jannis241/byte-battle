/// <reference lib="dom" />
/**
 * End-to-end tests: start the real Electron app (built into out/) with a fresh
 * data folder and use it like a person would.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ElectronApplication, type Page, _electron as electron, expect, test } from '@playwright/test';


const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'test-results', 'screens');
const PROBLEM_COUNT = fs.readdirSync(path.join(ROOT, 'problems')).filter((d) => /^\d{4}-/.test(d)).length;

let app: ElectronApplication;
let page: Page;
let userData: string;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-e2e-'));
  fs.mkdirSync(SHOTS, { recursive: true });
  const env = { ...process.env, BB_USER_DATA: userData };
  // BB_E2E_EXECUTABLE runs the tests against a packaged app instead of out/
  const executable = process.env.BB_E2E_EXECUTABLE;
  app = await electron.launch(executable ? { executablePath: executable, env } : { args: ['.'], cwd: ROOT, env });
  page = await app.firstWindow();
  await page.setViewportSize({ width: 1440, height: 900 });
});

test.afterAll(async () => {
  await app?.close();
  fs.rmSync(userData, { recursive: true, force: true });
});

/** Screenshots are for review, not assertions: retry, but never fail a test because of one. */
async function shot(name: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
      return;
    } catch (e) {
      if (attempt === 2) console.warn(`screenshot ${name} failed: ${(e as Error).message}`);
      await page.waitForTimeout(500);
    }
  }
}

async function setCode(code: string) {
  await page.waitForFunction(() => window.__bbEditor !== undefined);
  await page.evaluate((c) => window.__bbEditor!.setValue(c), code);
}

async function editorValue(): Promise<string> {
  return page.evaluate(() => window.__bbEditor!.getValue());
}

async function openProblem(slug: string) {
  await page.getByTestId('nav-problems').click();
  await page.getByTestId(`problem-row-${slug}`).click();
  await expect(page.getByTestId('problem-title')).toBeVisible();
  await page.waitForFunction(() => window.__bbEditor !== undefined);
}

async function chooseLang(lang: 'python' | 'rust' | 'c') {
  await page.getByTestId('lang-select').selectOption(lang);
}

const PAIR_SUM_PY = `class Solution:
    def pairSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for j, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], j]
            seen[x] = j
        return []
`;

test('the problem list shows every problem and the progress', async () => {
  await expect(page.getByTestId('problem-table')).toBeVisible();
  await expect(page.locator('[data-testid^="problem-row-"]')).toHaveCount(PROBLEM_COUNT);
  await expect(page.getByTestId('progress')).toContainText(`of ${PROBLEM_COUNT}`);
  await expect(page.getByTestId('toolchains')).toContainText('Python');
  await shot('01-problem-list');
});

test('search and filters narrow the list', async () => {
  await page.getByTestId('search').fill('postfix');
  await expect(page.locator('[data-testid^="problem-row-"]')).toHaveCount(1);
  await page.getByTestId('search').fill('');
  await page.getByTestId('filter-difficulty').selectOption('medium');
  const mediumCount = await page.locator('[data-testid^="problem-row-"]').count();
  expect(mediumCount).toBeGreaterThan(0);
  expect(mediumCount).toBeLessThan(PROBLEM_COUNT);
  await expect(page.getByTestId('problem-count')).toHaveText(`${mediumCount} of ${PROBLEM_COUNT} problems`);
  await page.getByTestId('filter-difficulty').selectOption('all');
  await page.getByTestId('search').fill('linked list');
  await expect(page.getByTestId('problem-row-reverse-list')).toBeVisible();
  await page.getByTestId('search').fill('');
});

test('a problem shows statement, examples and starter code in every language', async () => {
  await openProblem('pair-sum');
  await expect(page.getByTestId('problem-title')).toHaveText('1. Pair Sum');
  await expect(page.getByTestId('example-1')).toContainText('nums = [4,9,1,7], target = 8');
  await expect(page.getByTestId('example-1')).toContainText('[2,3]');
  expect(await editorValue()).toContain('def pairSum(self, nums: List[int], target: int) -> List[int]:');
  await chooseLang('rust');
  await expect.poll(editorValue).toContain('pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32>');
  await chooseLang('c');
  await expect.poll(editorValue).toContain('int* pairSum(int* nums, int numsSize, int target, int* returnSize)');
  await chooseLang('python');
  await expect.poll(editorValue).toContain('def pairSum');
  await shot('02-problem-page');
});

test('run on the examples: accepted', async () => {
  await setCode(PAIR_SUM_PY);
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('run-result')).toContainText('Accepted');
  for (const i of [1, 2, 3]) await expect(page.getByTestId(`case-chip-${i}`)).toBeVisible();
  await expect(page.getByTestId('result-output')).toHaveText('[2,3]');
  await shot('03-run-accepted');
});

test('run: wrong answer shows output and expected', async () => {
  await setCode(PAIR_SUM_PY.replace('return [seen[target - x], j]', 'return [j, seen[target - x]]'));
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('run-result')).toContainText('Wrong Answer');
  await expect(page.getByTestId('result-output')).toHaveText('[3,2]');
  await expect(page.getByTestId('result-expected')).toHaveText('[2,3]');
  await shot('04-run-wrong-answer');
});

test('run: custom test cases are validated and judged with the reference solution', async () => {
  await setCode(PAIR_SUM_PY);
  await page.getByTestId('tab-testcase').click();
  await page.getByTestId('field-nums').fill('[1]');
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('invalid-input')).toContainText('Case 1: nums must have length between 2 and 100000');

  await page.getByTestId('tab-testcase').click();
  await page.getByTestId('field-nums').fill('[1, 2, 3, 10]');
  await page.getByTestId('field-target').fill('13');
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('run-result')).toContainText('Accepted');
  await expect(page.getByTestId('result-expected')).toHaveText('[2,3]');

  await page.getByTestId('tab-testcase').click();
  await page.getByTestId('field-target').fill('not json');
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('invalid-input')).toContainText('target is not valid JSON');
});

test('print output is shown per case', async () => {
  await page.getByTestId('tab-testcase').click();
  await page.getByTestId('testcase-editor').getByTitle('Reset to the examples').click();
  await setCode(PAIR_SUM_PY.replace('        seen = {}\n', '        seen = {}\n        print("n =", len(nums))\n'));
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('run-result')).toContainText('Accepted');
  await expect(page.getByTestId('result-stdout')).toHaveText('n = 4');
});

test('submit: accepted, listed and marked as solved', async () => {
  await setCode(PAIR_SUM_PY);
  await page.getByTestId('submit-button').click();
  await expect(page.getByTestId('submission-view')).toContainText('Accepted', { timeout: 60_000 });
  await expect(page.getByTestId('submission-passed')).toContainText('testcases passed');
  await expect(page.getByTestId('submission-runtime')).toContainText('ms');
  await shot('05-submit-accepted');

  // runtime next to the reference solutions, then the complexity estimate
  await expect(page.getByTestId('reference-ratio')).toContainText('the Python 3 reference solution', { timeout: 60_000 });
  await expect(page.getByTestId('runtime-strip')).toBeVisible();
  await page.getByTestId('analyze-button').click();
  await expect(page.getByTestId('complexity-time-label')).toHaveText(/^O\(n( log n)?\)$/, { timeout: 120_000 });
  await expect(page.getByTestId('complexity-memory-label')).toHaveText('O(n)');
  // the reference's points may cover the user's: whichever is on top shows its tooltip
  await page.getByTestId('complexity-time').locator('circle').nth(1).hover({ force: true });
  await expect(page.getByTestId('chart-tooltip')).toContainText('n =');
  await shot('05b-analysis');

  await page.getByTestId('tab-submissions').click();
  await expect(page.getByTestId('submission-row-0')).toContainText('Accepted');

  await page.getByTestId('nav-problems').click();
  await expect(page.getByTestId('progress')).toContainText('1');
});

test('statistics: solved count, streak and activity', async () => {
  await page.getByTestId('nav-stats').click();
  await expect(page.getByTestId('stats-solved')).toHaveText('1');
  await expect(page.getByTestId('stats-streak')).toHaveText('1 day');
  await expect(page.getByTestId('activity-heatmap').locator('rect')).toHaveCount(await page.getByTestId('activity-heatmap').locator('rect').count());
  expect(await page.getByTestId('activity-heatmap').locator('rect').count()).toBeGreaterThanOrEqual(365);
  await expect(page.getByTestId('stats-topics')).toContainText('Hash Table');
  await expect(page.getByTestId('stats-recent')).toContainText('Pair Sum');
  await shot('05c-stats');
});

test('submit: a too slow solution gets Time Limit Exceeded with the last executed case', async () => {
  await openProblem('pair-sum');
  await setCode(`class Solution:
    def pairSum(self, nums: List[int], target: int) -> List[int]:
        for i in range(len(nums)):
            for j in range(i + 1, len(nums)):
                if nums[i] + nums[j] == target:
                    return [i, j]
        return []
`);
  await page.getByTestId('submit-button').click();
  await expect(page.getByTestId('submission-view')).toContainText('Time Limit Exceeded', { timeout: 60_000 });
  await expect(page.getByTestId('submission-view')).toContainText('Last executed test case');
  await shot('06-submit-tle');
});

test('coach: explains why the approach is too slow and leads on one tip at a time', async () => {
  // the result view sums up the coach's view; the coach tab has the details
  await expect(page.getByTestId('coach-callout')).toContainText('O(n²)');
  await page.getByTestId('coach-callout').click();
  await expect(page.getByTestId('coach-state')).toHaveText('Too slow');
  await expect(page.getByTestId('coach-headline')).toContainText('O(n²)');
  await expect(page.getByTestId('coach-headline')).toContainText('O(n)');
  await expect(page.getByTestId('coach')).toContainText('10¹⁰');
  await expect(page.getByTestId('coach')).toContainText('Approach 1');
  // first rung: the coach's question; then the problem's hints, one by one
  await expect(page.getByTestId('coach-tip-1')).toContainText('hash map');
  await expect(page.getByTestId('coach-tip-2')).toHaveCount(0);
  await page.getByTestId('coach-next-tip').click();
  await expect(page.getByTestId('coach-tip-2')).toContainText('Hint 1');
  await page.getByTestId('coach-next-tip').click();
  await page.getByTestId('coach-next-tip').click();
  await expect(page.getByTestId('coach-tip-4')).toContainText('Hint 3');
  await expect(page.getByTestId('coach-aim')).toContainText('O(n)');
  await shot('06b-coach');
  // a fast solution is on track
  await setCode(`class Solution:
    def pairSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for j, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], j]
            seen[x] = j
        return []
`);
  await page.getByTestId('coach-check').click();
  await expect(page.getByTestId('coach-state')).toHaveText('On track');
  await page.getByTestId('coach-open-editorial').click();
  await expect(page.getByTestId('editorial')).toBeVisible();
});

test('a failing case can be copied into the test cases', async () => {
  await openProblem('pair-sum');
  await setCode(`class Solution:
    def pairSum(self, nums: List[int], target: int) -> List[int]:
        return [0, 1]
`);
  await page.getByTestId('submit-button').click();
  await expect(page.getByTestId('submission-view')).toContainText('Wrong Answer', { timeout: 60_000 });
  await page.getByTestId('use-as-testcase').click();
  await expect(page.getByTestId('case-chip-4')).toBeVisible();
});

test('rust: compile errors are shown', async () => {
  await chooseLang('rust');
  await setCode('impl Solution {\n    pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        nums.len()\n    }\n}\n');
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('compile-output')).toContainText('mismatched types', { timeout: 60_000 });
  await shot('07-rust-compile-error');
});

test('c: a correct solution for a tree problem is accepted on submit', async () => {
  await openProblem('tree-height');
  await chooseLang('c');
  await setCode(
    'int treeHeight(struct TreeNode* root) {\n    if (!root) return 0;\n    int l = treeHeight(root->left), r = treeHeight(root->right);\n    return 1 + (l > r ? l : r);\n}\n',
  );
  await page.getByTestId('submit-button').click();
  await expect(page.getByTestId('submission-view')).toContainText('Accepted', { timeout: 60_000 });
});

test('design problems: ops/args test cases and a class-based solution', async () => {
  await openProblem('lru-cache');
  await chooseLang('python');
  await expect(page.getByTestId('example-1')).toContainText('ops = ["LRUCache","put","put","get","put","get","get"]');
  await setCode(`class LRUCache:
    def __init__(self, capacity: int):
        self.capacity = capacity
        self.data = OrderedDict()

    def get(self, key: int) -> int:
        if key not in self.data:
            return -1
        self.data.move_to_end(key)
        return self.data[key]

    def put(self, key: int, value: int) -> None:
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.capacity:
            self.data.popitem(last=False)
`);
  await page.getByTestId('tab-testcase').click();
  await expect(page.getByTestId('field-ops')).toBeVisible();
  await expect(page.getByTestId('field-args')).toBeVisible();
  await page.getByTestId('run-button').click();
  await expect(page.getByTestId('run-result')).toContainText('Accepted');
  await expect(page.getByTestId('result-output')).toHaveText('[null,null,null,100,null,-1,300]');
  await shot('09-design-problem');
});

test('drafts survive navigation', async () => {
  await openProblem('balanced-brackets');
  await chooseLang('python');
  const code = 'class Solution:\n    def isBalanced(self, s: str) -> bool:\n        return len(s) % 2 == 0  # draft\n';
  await setCode(code);
  await page.waitForTimeout(700); // autosave debounce
  await openProblem('pair-sum');
  await openProblem('balanced-brackets');
  await expect.poll(editorValue).toBe(code);
});

test('vim mode: motions, operators and insert mode; submit shortcut still works', async () => {
  await openProblem('reverse-list');
  await chooseLang('python');
  await setCode('line one\nline two\nline three\n');
  await page.getByTestId('settings-button').click();
  await page.getByTestId('vim-toggle').check();
  await page.getByTestId('settings-button').click();
  await expect(page.getByTestId('vim-status')).toBeVisible();

  await page.getByTestId('code-editor').click();
  await page.keyboard.press('Escape');
  await page.keyboard.type('ggdd');
  await expect.poll(editorValue).toBe('line two\nline three\n');
  await page.keyboard.type('jA end');
  await page.keyboard.press('Escape');
  await expect.poll(editorValue).toBe('line two\nline three end\n');
  await page.keyboard.type('ggcwfirst');
  await page.keyboard.press('Escape');
  await expect.poll(editorValue).toBe('first two\nline three end\n');
  await expect(page.getByTestId('vim-status')).toContainText(/normal/i);
  await shot('10-vim-mode');

  await setCode(`class Solution:
    def reverseList(self, head: Optional[ListNode]) -> Optional[ListNode]:
        prev = None
        while head:
            head.next, prev, head = prev, head, head.next
        return prev
`);
  await page.getByTestId('code-editor').click();
  await page.keyboard.press('Escape');
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+Enter' : 'Control+Enter');
  await expect(page.getByTestId('submission-view')).toContainText('Accepted', { timeout: 60_000 });

  await page.getByTestId('settings-button').click();
  await page.getByTestId('vim-toggle').uncheck();
  await page.getByTestId('settings-button').click();
  await expect(page.getByTestId('vim-status')).toBeHidden();
});

const endOfDocument = process.platform === 'darwin' ? 'Meta+ArrowDown' : 'Control+End';

async function expectSuggestion(lang: 'python' | 'rust' | 'c', code: string, typed: string, expected: string) {
  await chooseLang(lang);
  await setCode(code);
  await expect(page.getByTestId('lsp-status')).toHaveAttribute('data-state', 'ready', { timeout: 90_000 });
  await page.getByTestId('code-editor').click();
  await page.keyboard.press('Escape');
  await page.keyboard.press(endOfDocument);
  // retyping the trigger character asks again if the server was still indexing
  for (let attempt = 0; attempt < 10; attempt++) {
    await page.keyboard.type(typed);
    const widget = page.locator('.suggest-widget');
    try {
      await expect(widget.getByText(expected, { exact: true }).first()).toBeVisible({ timeout: 4000 });
      return;
    } catch {
      await page.keyboard.press('Escape');
      for (let i = 0; i < typed.length; i++) await page.keyboard.press('Backspace');
    }
  }
  throw new Error(`no completion "${expected}" for ${lang}`);
}

test('IntelliSense: completions from the language servers in all three languages', async () => {
  await openProblem('pair-sum');
  await expectSuggestion(
    'python',
    'class Solution:\n    def pairSum(self, nums: List[int], target: int) -> List[int]:\n        q = deque()\n        ',
    'q.',
    'popleft',
  );
  await shot('11-python-completion');
  await page.keyboard.press('Escape');
  await expectSuggestion(
    'rust',
    'impl Solution {\n    pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        let node = ListNode::new(1);\n        node',
    '.',
    'val',
  );
  await page.keyboard.press('Escape');
  await expectSuggestion('c', 'int* pairSum(int* nums, int numsSize, int target, int* returnSize) {\n    struct ListNode* n = NULL;\n    n', '->', 'next');
  await page.keyboard.press('Escape');
});

test('IntelliSense: compiler errors are underlined while typing', async () => {
  await chooseLang('rust');
  await setCode('impl Solution {\n    pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {\n        let x: i32 = "text";\n        vec![]\n    }\n}\n');
  await expect(page.locator('.squiggly-error').first()).toBeVisible({ timeout: 60_000 });
  await shot('12-rust-diagnostics');
  await chooseLang('python');
  await setCode('class Solution:\n    def pairSum(self, nums: List[int], target: int) -> List[int]:\n        return undefined_name\n');
  await expect(page.locator('.squiggly-error, .squiggly-warning').first()).toBeVisible({ timeout: 60_000 });
});

test('setup: shows the state of every language and runs a self-test', async () => {
  await page.getByTestId('nav-more').click();
  await page.getByTestId('nav-setup').click();
  for (const lang of ['python', 'rust', 'c']) await expect(page.getByTestId(`setup-${lang}`)).toBeVisible();
  await expect(page.getByTestId('setup-python-state')).toHaveText('Ready');
  await page.getByTestId('setup-python-test').click();
  await expect(page.getByTestId('setup-python-result')).toContainText('Python 3 works', { timeout: 60_000 });
  await page.getByTestId('setup-c-test').click();
  await expect(page.getByTestId('setup-c-result')).toContainText('C works', { timeout: 60_000 });
  await page.getByTestId('setup-recheck').click();
  await expect(page.getByTestId('setup-python-state')).toHaveText('Ready');
  await shot('13-setup');
});

test('settings: light theme', async () => {
  await page.getByTestId('settings-button').click();
  await page.getByTestId('settings-menu').getByText('Light').click();
  await expect(page.locator('html')).not.toHaveClass(/dark/);
  await page.getByTestId('settings-button').click();
  await shot('08-light-theme');
  await page.getByTestId('settings-button').click();
  await page.getByTestId('settings-menu').getByText('Dark').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
});
