/// <reference lib="dom" />
/**
 * Two real app instances (separate data folders) on this computer: hosting and
 * joining with the code, chat, shared editing, interview mode and a battle.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { type ElectronApplication, type Page, _electron as electron, expect, test } from '@playwright/test';


const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHOTS = path.join(ROOT, 'test-results', 'screens');

interface Instance {
  app: ElectronApplication;
  page: Page;
  userData: string;
}

let alice: Instance;
let bob: Instance;

test.describe.configure({ mode: 'serial' });

async function launch(): Promise<Instance> {
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'bb-e2e-collab-'));
  const env = { ...process.env, BB_USER_DATA: userData };
  const executable = process.env.BB_E2E_EXECUTABLE;
  const app = await electron.launch(executable ? { executablePath: executable, env } : { args: ['.'], cwd: ROOT, env });
  const page = await app.firstWindow();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(page.getByTestId('nav-together')).toBeVisible();
  return { app, page, userData };
}

test.beforeAll(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  [alice, bob] = await Promise.all([launch(), launch()]);
});

test.afterAll(async () => {
  for (const i of [alice, bob]) {
    await i?.app.close();
    if (i) fs.rmSync(i.userData, { recursive: true, force: true });
  }
});

async function shot(page: Page, name: string) {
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

const editorValue = (page: Page) => () => page.evaluate(() => window.__bbEditor?.getValue() ?? '');

async function setCode(page: Page, code: string) {
  await page.waitForFunction(() => window.__bbEditor !== undefined);
  await page.evaluate((c) => window.__bbEditor!.setValue(c), code);
}

async function setName(page: Page, name: string) {
  await page.getByTestId('nav-together').click();
  await page.getByTestId('display-name').fill(name);
  await page.getByTestId('display-name').press('Tab');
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

let code = '';
let port = '';

test('a wrong code is rejected, the right one connects', async () => {
  await setName(alice.page, 'Alice');
  await setName(bob.page, 'Bob');
  await alice.page.getByTestId('host-button').click();
  await expect(alice.page.getByTestId('session-code')).toHaveText(/^\d{6}$/);
  code = (await alice.page.getByTestId('session-code').textContent())!;
  port = (await alice.page.getByTestId('session-port').textContent())!.trim();
  await shot(alice.page, 'collab-01-hosting');

  await bob.page.getByTestId('join-address').fill('127.0.0.1');
  await bob.page.getByTestId('join-port').fill(port);
  await bob.page.getByTestId('join-code').fill(code === '000000' ? '111111' : '000000');
  await bob.page.getByTestId('join-button').click();
  await expect(bob.page.getByTestId('session-error')).toContainText('Wrong code');

  await bob.page.getByTestId('join-code').fill(code);
  await bob.page.getByTestId('join-button').click();
  await expect(bob.page.getByTestId('connected-with')).toHaveText('Connected with Alice');
  await expect(alice.page.getByTestId('connected-with')).toHaveText('Connected with Bob');
  await expect(alice.page.getByTestId('nav-together')).toContainText('With Bob');
});

test('chat messages arrive on the other side', async () => {
  await alice.page.getByTestId('chat-input').fill('hi Bob, ready?');
  await alice.page.getByTestId('chat-input').press('Enter');
  await expect(bob.page.getByTestId('chat-theirs').last()).toHaveText('hi Bob, ready?');
  await bob.page.getByTestId('chat-input').fill('yes!');
  await bob.page.getByTestId('chat-send').click();
  await expect(alice.page.getByTestId('chat-theirs').last()).toHaveText('yes!');
  await shot(alice.page, 'collab-02-lobby');
});

test('pair programming: the guest follows and both edit the same code', async () => {
  await alice.page.getByTestId('mode-pair').click();
  await expect(bob.page.getByTestId('choose-problem')).toBeVisible();
  await alice.page.getByTestId('choose-problem').click();
  await alice.page.getByTestId('problem-row-pair-sum').click();
  await expect(alice.page.getByTestId('problem-title')).toHaveText('1. Pair Sum');
  // Bob is taken to the same problem
  await expect(bob.page.getByTestId('problem-title')).toHaveText('1. Pair Sum');
  await expect(bob.page.getByTestId('pair-badge')).toContainText('Alice');

  await setCode(alice.page, `${PAIR_SUM_PY}# from Alice\n`);
  await expect.poll(editorValue(bob.page)).toContain('# from Alice');
  const bobCode = (await editorValue(bob.page)()).replace('# from Alice', '# from Alice and Bob');
  await setCode(bob.page, bobCode);
  await expect.poll(editorValue(alice.page)).toContain('# from Alice and Bob');
  expect(await editorValue(alice.page)()).toBe(await editorValue(bob.page)());

  // the language follows too
  await bob.page.getByTestId('lang-select').selectOption('rust');
  await expect(alice.page.getByTestId('lang-select')).toHaveValue('rust');
  await expect.poll(editorValue(alice.page)).toContain('pub fn pair_sum');
  await bob.page.getByTestId('lang-select').selectOption('python');
  await expect(alice.page.getByTestId('lang-select')).toHaveValue('python');
  await expect.poll(editorValue(bob.page)).toContain('# from Alice and Bob');
  await shot(bob.page, 'collab-03-pair');
});

test("a run is announced to the partner", async () => {
  await alice.page.getByTestId('run-button').click();
  await expect(alice.page.getByTestId('run-result')).toContainText('Accepted');
  await expect(bob.page.getByTestId('toast')).toContainText('Alice ran 1. Pair Sum: Accepted');
});

test('interview mode hides the editorial and reveals hints one by one', async () => {
  await alice.page.getByTestId('nav-together').click();
  await alice.page.getByTestId('interview-select').selectOption('me');
  await expect(bob.page.getByTestId('pair-badge')).toContainText('Interview · Alice asks');
  await expect(bob.page.getByTestId('tab-editorial')).toHaveCount(0);
  await expect(bob.page.getByTestId('tab-coach')).toHaveCount(0);
  await expect(bob.page.getByTestId('hint-1')).toBeDisabled();

  await alice.page.getByTestId('open-shared').click();
  await expect(alice.page.getByTestId('tab-editorial')).toBeVisible();
  await alice.page.getByTestId('reveal-hint-1').click();
  await expect(bob.page.getByTestId('hint-1')).toBeEnabled();
  await expect(bob.page.getByTestId('hint-2')).toBeDisabled();
  await bob.page.getByTestId('hint-1').click();
  await expect(bob.page.getByTestId('description')).toContainText('Checking every pair is correct');
  await shot(bob.page, 'collab-04-interview');

  await alice.page.getByTestId('nav-together').click();
  await alice.page.getByTestId('interview-select').selectOption('off');
  await expect(bob.page.getByTestId('tab-editorial')).toBeVisible();
});

test('battle: separate editors, the first accepted submission wins', async () => {
  await alice.page.getByTestId('mode-battle').click();
  await bob.page.getByTestId('nav-together').click();
  await expect(bob.page.getByTestId('mode-battle')).toHaveClass(/border-accent/);
  await alice.page.getByTestId('battle-pick').selectOption('specific');
  await alice.page.getByTestId('battle-problem').selectOption('pair-sum');
  await expect(bob.page.getByTestId('battle-problem')).toHaveValue('pair-sum');
  await expect(bob.page.getByTestId('battle-start')).toHaveCount(0);
  await alice.page.getByTestId('battle-start').click();

  await expect(alice.page.getByTestId('battle-countdown')).toBeVisible();
  await expect(bob.page.getByTestId('battle-countdown')).toBeVisible();
  await shot(bob.page, 'collab-05-countdown');

  // after the countdown both are on the problem, with the starter code and no editorial
  for (const p of [alice.page, bob.page]) {
    await expect(p.getByTestId('battle-bar')).toBeVisible({ timeout: 15_000 });
    await expect(p.getByTestId('problem-title')).toHaveText('1. Pair Sum');
    await expect(p.getByTestId('tab-editorial')).toHaveCount(0);
    await expect(p.getByTestId('tab-coach')).toHaveCount(0);
    await expect(p.getByTestId('tab-submissions')).toHaveCount(0);
  }
  await expect.poll(editorValue(bob.page)).not.toContain('# from Alice');
  await expect.poll(editorValue(bob.page)).toContain('def pairSum');

  // Alice makes a mistake first
  await setCode(alice.page, PAIR_SUM_PY.replace('return [seen[target - x], j]', 'return [j, seen[target - x]]'));
  await alice.page.getByTestId('submit-button').click();
  await expect(bob.page.getByTestId('battle-peer')).toContainText('1 wrong');

  await setCode(bob.page, PAIR_SUM_PY);
  await expect(alice.page.getByTestId('battle-peer')).toContainText('typing');
  await shot(bob.page, 'collab-06-battle');
  await bob.page.getByTestId('submit-button').click();

  await expect(bob.page.getByTestId('battle-headline')).toHaveText('You won the battle 1 : 0!', { timeout: 60_000 });
  await expect(alice.page.getByTestId('battle-headline')).toHaveText('Bob won the battle 1 : 0');
  // both solutions are shown on both sides
  await expect(alice.page.getByTestId('battle-result')).toContainText('seen[x] = j');
  await expect(alice.page.getByTestId('battle-result')).toContainText('return [j, seen[target - x]]');
  await shot(alice.page, 'collab-07-result');

  await bob.page.getByTestId('battle-done').click();
  await expect(bob.page.getByTestId('battle-history')).toContainText('Won against Alice');
  await alice.page.getByTestId('battle-done').click();
  await expect(alice.page.getByTestId('battle-history')).toContainText('Lost against Bob');
});

test('the drafts of the battle problem are untouched', async () => {
  // Alice's shared pair-programming code is still her draft
  await alice.page.getByTestId('mode-pair').click();
  await alice.page.getByTestId('open-shared').click();
  await expect.poll(editorValue(alice.page)).toContain('# from Alice and Bob');
});

test('leaving ends the session on both sides', async () => {
  await bob.page.getByTestId('nav-together').click();
  await bob.page.getByTestId('leave-button').click();
  await expect(bob.page.getByTestId('host-button')).toBeVisible();
  await expect(alice.page.getByTestId('nav-together')).toContainText('Waiting');
  await alice.page.getByTestId('nav-together').click();
  await alice.page.getByTestId('leave-button').click();
  await expect(alice.page.getByTestId('host-button')).toBeVisible();
});
