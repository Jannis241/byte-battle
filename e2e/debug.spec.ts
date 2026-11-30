/// <reference lib="dom" />
/** The debugger in the app: breakpoints, pausing, variables, stepping and the result. */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ElectronApplication, type Page, _electron as electron, expect, test } from '@playwright/test';


const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'test-results', 'screens');

let app: ElectronApplication;
let page: Page;
let userData: string;

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-e2e-debug-'));
  fs.mkdirSync(SHOTS, { recursive: true });
  const env = { ...process.env, BB_USER_DATA: userData };
  const executable = process.env.BB_E2E_EXECUTABLE;
  app = await electron.launch(executable ? { executablePath: executable, env } : { args: ['.'], cwd: ROOT, env });
  page = await app.firstWindow();
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByTestId('problem-row-pair-sum').click();
  await page.waitForFunction(() => window.__bbEditor !== undefined);
});

test.afterAll(async () => {
  await app?.close();
  fs.rmSync(userData, { recursive: true, force: true });
});

const SOLUTIONS = {
  python: {
    code: `class Solution:
    def pairSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for j, x in enumerate(nums):
            print("looking at", x)
            if target - x in seen:
                return [seen[target - x], j]
            seen[x] = j
        return []
`,
    line: 6,
    seen: 'seen',
  },
  rust: {
    code: `use std::collections::HashMap;

impl Solution {
    pub fn pair_sum(nums: Vec<i32>, target: i32) -> Vec<i32> {
        let mut seen: HashMap<i32, i32> = HashMap::new();
        for (j, &x) in nums.iter().enumerate() {
            println!("looking at {}", x);
            if let Some(&i) = seen.get(&(target - x)) {
                return vec![i, j as i32];
            }
            seen.insert(x, j as i32);
        }
        vec![]
    }
}
`,
    line: 8,
    seen: 'seen',
  },
  c: {
    code: `int* pairSum(int* nums, int numsSize, int target, int* returnSize) {
    int* result = malloc(sizeof(int) * 2);
    *returnSize = 2;
    for (int j = 0; j < numsSize; j++) {
        printf("looking at %d\\n", nums[j]);
        for (int i = 0; i < j; i++) {
            if (nums[i] + nums[j] == target) {
                result[0] = i;
                result[1] = j;
                return result;
            }
        }
    }
    *returnSize = 0;
    return result;
}
`,
    line: 6,
    seen: 'j',
  },
} as const;

for (const lang of ['python', 'rust', 'c'] as const) {
  test(`debugging ${lang}: breakpoint, variables, step, continue to the result`, async () => {
    await page.getByTestId('lang-select').selectOption(lang);
    const debugButton = page.getByTestId('debug-button');
    if (lang !== 'python' && process.platform === 'win32' && !process.env.BB_TEST_LLDB) test.skip(true, 'Rust/C debugging on Windows needs BB_TEST_LLDB=1');
    if (lang !== 'python' && (await debugButton.isDisabled())) {
      test.skip(true, `no lldb-dap on this machine: ${await debugButton.getAttribute('title')}`);
    }
    const s = SOLUTIONS[lang];
    await page.evaluate((c) => window.__bbEditor!.setValue(c), s.code);
    await page.evaluate((l) => window.__bbEditor!.toggleBreakpoint(l), s.line);
    expect(await page.evaluate(() => window.__bbEditor!.breakpoints())).toEqual([s.line]);
    await expect(page.locator('.bb-breakpoint')).toHaveCount(1);

    await debugButton.click();
    await expect(page.getByTestId('debug-status')).toContainText(`Paused at line ${s.line}`, { timeout: 90_000 });
    await expect(page.locator('.bb-debug-line')).toHaveCount(1);
    await expect(page.getByTestId('debug-frame-0')).toContainText(/pair_?[sS]um/);
    await expect(page.getByTestId('debug-var-nums')).toContainText(/4,\s*9,\s*1,\s*7/);
    await expect(page.getByTestId(`debug-var-${s.seen}`)).toBeVisible();
    await expect(page.getByTestId('debug-program-output')).toContainText('looking at 4');
    await page.screenshot({ path: path.join(SHOTS, `debug-${lang}.png`) }).catch(() => {});

    // expand nums
    await page.getByTestId('debug-var-nums').click();
    await expect(page.getByTestId('debug-var-[1]')).toContainText('9');

    // the editor is read-only while debugging
    await expect(page.getByTestId('run-button')).toBeDisabled();

    await page.getByTestId('debug-next').click();
    await expect(page.getByTestId('debug-status')).toContainText('Paused at line', { timeout: 30_000 });

    // remove the breakpoint and run to the end
    await page.evaluate((l) => window.__bbEditor!.toggleBreakpoint(l), s.line);
    await page.getByTestId('debug-continue').click();
    await expect(page.getByTestId('debug-verdict')).toHaveText('Correct answer', { timeout: 30_000 });
    await expect(page.getByTestId('debug-output-value')).toHaveText('[2,3]');
    await page.getByTestId('debug-close').click();
    await expect(page.getByTestId('tab-debug')).toHaveCount(0);
  });
}

test('the debugger can be stopped, and compile errors are shown', async () => {
  await page.getByTestId('lang-select').selectOption('python');
  await page.evaluate((c) => window.__bbEditor!.setValue(c), SOLUTIONS.python.code);
  await page.evaluate(() => window.__bbEditor!.toggleBreakpoint(4));
  await page.getByTestId('debug-button').click();
  await expect(page.getByTestId('debug-status')).toContainText('Paused at line 4', { timeout: 60_000 });
  await page.keyboard.press('Shift+F5');
  await expect(page.getByTestId('debug-outcome')).toContainText('The debugger was stopped.');
  await page.getByTestId('debug-close').click();
  await page.evaluate(() => window.__bbEditor!.toggleBreakpoint(4));

  await page.evaluate(() => window.__bbEditor!.setValue('class Solution:\n    def pairSum(self, nums, target)\n        return []\n'));
  await page.getByTestId('debug-button').click();
  await expect(page.getByTestId('debug-outcome')).toContainText(/Runtime error|SyntaxError|expected ':'/i, { timeout: 60_000 });
});
