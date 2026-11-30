/// <reference lib="dom" />
/**
 * Lists and favorites, notes, the daily challenge, mock interviews, the playground,
 * learn pages, badges and backup export/import.
 */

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
  userData = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-e2e-premium-'));
  fs.mkdirSync(SHOTS, { recursive: true });
  const env = { ...process.env, BB_USER_DATA: userData };
  const executable = process.env.BB_E2E_EXECUTABLE;
  app = await electron.launch(executable ? { executablePath: executable, env } : { args: ['.'], cwd: ROOT, env });
  page = await app.firstWindow();
  await page.setViewportSize({ width: 1440, height: 900 });
});

test.afterAll(async () => {
  await app?.close();
  fs.rmSync(userData, { recursive: true, force: true });
});

async function shot(name: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      await page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
      return;
    } catch {
      await page.waitForTimeout(500);
    }
  }
}

async function setCode(code: string) {
  await page.waitForFunction(() => window.__bbEditor !== undefined);
  await page.evaluate((c) => window.__bbEditor!.setValue(c), code);
}

const editorValue = () => page.evaluate(() => window.__bbEditor?.getValue() ?? '');

const PAIR_SUM_PY = `class Solution:
    def pairSum(self, nums: List[int], target: int) -> List[int]:
        seen = {}
        for j, x in enumerate(nums):
            if target - x in seen:
                return [seen[target - x], j]
            seen[x] = j
        return []
`;

test('the daily challenge is shown and done after solving it', async () => {
  await expect(page.getByTestId('daily-card')).toBeVisible();
  const title = (await page.getByTestId('daily-title').textContent())!;
  await page.getByTestId('daily-solve').click();
  await expect(page.getByTestId('problem-title')).toHaveText(title);
});

test('favorites and own lists filter the problem list', async () => {
  await page.getByTestId('nav-problems').click();
  await page.getByTestId('problem-row-balanced-brackets').click();
  await page.getByTestId('favorite-toggle').click();
  await expect(page.getByTestId('favorite-toggle')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('list-menu-button').click();
  await page.getByTestId('new-list-name').fill('Warm-up');
  await page.getByTestId('new-list-create').click();
  await expect(page.getByTestId('list-check-Warm-up')).toBeChecked();

  await page.getByTestId('nav-problems').click();
  await page.getByTestId('filter-list').selectOption({ label: '★ Favorites (1)' });
  await expect(page.locator('[data-testid^="problem-row-"]')).toHaveCount(1);
  await page.getByTestId('filter-list').selectOption({ label: 'Warm-up (1)' });
  await expect(page.getByTestId('problem-row-balanced-brackets')).toBeVisible();
  await page.getByTestId('filter-list').selectOption('all');
});

test('notes are saved per problem', async () => {
  await page.getByTestId('problem-row-balanced-brackets').click();
  await page.getByTestId('tab-notes').click();
  await page.getByTestId('notes-input').fill('push openers, pop on closers');
  await expect(page.getByTestId('notes-state')).toHaveText('Saved');
  await page.getByTestId('nav-problems').click();
  await page.getByTestId('problem-row-balanced-brackets').click();
  await page.getByTestId('tab-notes').click();
  await expect(page.getByTestId('notes-input')).toHaveValue('push openers, pop on closers');
});

test('playground: a whole program with stdin in all three languages', async () => {
  await page.getByTestId('nav-more').click();
  await page.getByTestId('nav-playground').click();
  for (const lang of ['python', 'rust', 'c'] as const) {
    await page.getByTestId('playground-lang').selectOption(lang);
    await expect.poll(editorValue).toContain('sum');
    await page.getByTestId('playground-stdin').fill('4 5 6');
    await page.getByTestId('playground-run').click();
    await expect(page.getByTestId('playground-stdout')).toHaveText('sum: 15', { timeout: 60_000 });
  }
  await page.getByTestId('playground-lang').selectOption('python');
  await setCode('import sys\nprint("out")\nprint("oops", file=sys.stderr)\nraise SystemExit(3)\n');
  await page.getByTestId('playground-run').click();
  await expect(page.getByTestId('playground-status')).toHaveText('Runtime Error');
  await expect(page.getByTestId('playground-stdout')).toHaveText('out');
  await expect(page.getByTestId('playground-stderr')).toContainText('oops');
  await shot('premium-01-playground');
});

test('mock interview: solutions are hidden, solving counts, the result is evaluated', async () => {
  await page.getByTestId('nav-mock').click();
  await page.getByTestId('mock-count').selectOption('1');
  await page.getByTestId('mock-difficulty').selectOption('easy');
  await page.getByTestId('mock-start').click();
  await expect(page.getByTestId('mock-running')).toBeVisible();
  await expect(page.getByTestId('mock-timer')).toHaveText(/^\d+:\d\d$/);
  await page.getByTestId('mock-open-1').click();
  await expect(page.getByTestId('mock-bar')).toBeVisible();
  await expect(page.getByTestId('tab-editorial')).toHaveCount(0);
  await expect(page.getByTestId('tab-coach')).toHaveCount(0);
  await expect(page.getByTestId('tab-submissions')).toHaveCount(0);
  await shot('premium-02-mock');
  await page.getByTestId('mock-bar').getByRole('link').click();
  await page.getByTestId('mock-finish').click();
  await expect(page.getByTestId('mock-result')).toBeVisible();
  await expect(page.getByTestId('mock-verdict')).toHaveText('No hire');
  await expect(page.getByTestId('mock-history')).toContainText('0 / 1 solved');
});

test('learn: study plans and guides open', async () => {
  await page.getByTestId('nav-learn').click();
  const plan = page.locator('[data-testid^="plan-"]').first();
  await plan.click();
  await expect(page.getByTestId('plan-page')).toBeVisible();
  await expect(page.getByTestId('plan-progress')).toContainText('solved');
  await page.getByTestId('nav-learn').click();
  await page.getByTestId('learn-tab-guides').click();
  await page.locator('[data-testid^="guide-"]').first().click();
  await expect(page.getByTestId('guide-page')).toBeVisible();
  await shot('premium-03-guide');
});

test('solving earns badges', async () => {
  await page.getByTestId('nav-problems').click();
  await page.getByTestId('problem-row-pair-sum').click();
  await setCode(PAIR_SUM_PY);
  await page.getByTestId('submit-button').click();
  await expect(page.getByTestId('submission-view')).toContainText('Accepted', { timeout: 60_000 });
  // the next problem of the same roadmap topic is suggested right away
  await expect(page.getByTestId('next-in-topic')).toContainText('Next in Arrays & Hashing');
  await expect(page.getByTestId('topic-chip')).toHaveText(/^Arrays & Hashing · 1\/\d+$/);
  await page.getByTestId('nav-stats').click();
  await expect(page.getByTestId('badge-first-solve')).toHaveAttribute('data-earned', 'true');
  await expect(page.getByTestId('badge-first-try')).toHaveAttribute('data-earned', 'true');
  await expect(page.getByTestId('badge-solved-10')).toHaveAttribute('data-earned', 'false');
  await expect(page.getByTestId('daily-calendar')).toBeVisible();
  await shot('premium-04-stats');
});

test('roadmap: topics with progress, the next step and a topic page', async () => {
  await page.getByTestId('nav-roadmap').click();
  await expect(page.getByTestId('roadmap-graph')).toBeVisible();
  await expect(page.getByTestId('roadmap-topic-arrays-hashing')).toHaveAttribute('data-status', 'active');
  await expect(page.getByTestId('roadmap-topic-two-pointers')).toHaveAttribute('data-status', 'locked');
  await expect(page.getByTestId('roadmap-next')).toContainText('Arrays & Hashing');
  await page.screenshot({ path: path.join(SHOTS, 'premium-05-roadmap.png') }).catch(() => {});
  await page.getByTestId('roadmap-topic-arrays-hashing').click();
  await expect(page.getByTestId('topic-progress')).toContainText(/1 \/ \d+ solved/);
  await expect(page.getByTestId('topic-problem-pair-sum')).toBeVisible();
  await page.getByTestId('topic-guide').click();
  await expect(page.getByTestId('guide-page')).toContainText('Hash Maps and Sets');
});

test('backup: export, change something, import restores it', async () => {
  const file = path.join(userData, 'backup.json');
  await app.evaluate(({ dialog }, f) => {
    dialog.showSaveDialog = (async () => ({ canceled: false, filePath: f })) as typeof dialog.showSaveDialog;
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [f] })) as typeof dialog.showOpenDialog;
  }, file);
  await page.getByTestId('settings-button').click();
  await page.getByTestId('backup-export').click();
  await expect(page.getByTestId('backup-message')).toContainText('Saved 1 submissions');
  const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as { format: string; tables: { notes: unknown[] } };
  expect(doc.format).toBe('byte-battle-backup');
  expect(doc.tables.notes).toHaveLength(1);

  // change a note, then restore the backup
  await page.keyboard.press('Escape');
  await page.getByTestId('nav-problems').click();
  await page.getByTestId('problem-row-balanced-brackets').click();
  await page.getByTestId('tab-notes').click();
  await page.getByTestId('notes-input').fill('changed');
  await expect(page.getByTestId('notes-state')).toHaveText('Saved');

  // a marker that disappears when the window reloads after the import
  await page.evaluate(() => ((window as unknown as { __beforeImport: boolean }).__beforeImport = true));
  await page.getByTestId('settings-button').click();
  await page.getByTestId('backup-import').click();
  await expect(page.getByTestId('backup-message')).toContainText('Imported 1 submissions');
  await page.waitForFunction(() => !(window as unknown as { __beforeImport?: boolean }).__beforeImport);
  await expect(page.getByTestId('nav-problems')).toBeVisible();
  await page.getByTestId('nav-problems').click();
  await page.getByTestId('problem-row-balanced-brackets').click();
  await page.getByTestId('tab-notes').click();
  await expect(page.getByTestId('notes-input')).toHaveValue('push openers, pop on closers');
});
