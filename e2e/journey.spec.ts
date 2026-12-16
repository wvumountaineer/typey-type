// Intent: the approved plan's journey: "new player, finish a lesson, reload shows progress, save code
// restores it in a fresh browser", play that continues while the API is down, and a privacy notice
// linked from the home screen.
import { expect, test, type Page } from '@playwright/test';
import { UNEVEN_LOGS } from '../test/fixtures/uneven-logs';

async function createPlayer(page: Page) {
  await page.goto('/');
  const choice = page.getByRole('group', { name: 'Player names' }).getByRole('button').first();
  const nickname = (await choice.textContent())!;
  await choice.click();
  await page.getByRole('button', { name: 'Start playing' }).click();
  const code = (await page.getByTestId('save-code').textContent())!;
  await page.getByRole('button', { name: 'I wrote it down' }).click();
  return { nickname, code };
}

async function typeLesson(page: Page, title: string) {
  await page.getByRole('button', { name: `Play ${title}` }).click();
  const passage = (await page.getByTestId('passage').getAttribute('aria-label'))!;
  await page.keyboard.type(passage, { delay: 40 });
  await expect(page.getByRole('heading', { name: 'Finished' })).toBeVisible();
}

async function expectHomeRowDone(page: Page, nickname: string) {
  await expect(page.getByRole('heading', { name: `Hi, ${nickname}` })).toBeVisible();
  const card = page.getByRole('listitem').filter({ has: page.getByRole('button', { name: 'Play Home row' }) });
  await expect(card.getByRole('img', { name: '3 of 3 stars' })).toBeVisible();
  await expect(card).toContainText(/Best score [1-9]\d*/);
  await expect(page.getByRole('listitem').filter({ hasText: 'First lesson finished' })).toContainText('Earned');
  await expect(page.getByRole('listitem').filter({ hasText: 'Finish 3 lessons today' })).toContainText('1 of 3');
}

async function restore(page: Page, code: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'I have a save code' }).click();
  await page.getByLabel('Your five words').fill(code);
  await page.getByRole('button', { name: 'Get my progress' }).click();
}

test('a new player finishes a lesson and gets the progress back in another browser', async ({ page, browser }) => {
  const { nickname, code } = await createPlayer(page);

  await typeLesson(page, 'Home row');
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'All lessons' }).click();
  await expectHomeRowDone(page, nickname);
  await page.reload();
  await expectHomeRowDone(page, nickname);

  const fresh = await (await browser.newContext()).newPage();
  await restore(fresh, code);
  await expectHomeRowDone(fresh, nickname);
});

test('a lesson played while the server is unreachable is saved once it is back', async ({ page, browser }) => {
  const { nickname, code } = await createPlayer(page);

  await page.route('**/api/**', (route) => route.abort());
  await typeLesson(page, 'Home row');
  await expect(page.getByText('Kept on this computer.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Saving is paused.')).toBeVisible();
  await expectHomeRowStars(page);

  await page.unroute('**/api/**');
  await page.reload();
  await expectHomeRowDone(page, nickname);
  const fresh = await (await browser.newContext()).newPage();
  await restore(fresh, code);
  await expectHomeRowDone(fresh, nickname);
});

async function expectHomeRowStars(page: Page) {
  await expect(page.getByRole('img', { name: '3 of 3 stars' })).toHaveCount(1);
}

/** Types with recorded uneven pauses: a fixed delay would be kept off the board. */
async function typeUnevenly(page: Page, passage: string) {
  const recorded = UNEVEN_LOGS['sentences-1']!;
  const pauses = recorded.slice(1).map(([, at], index) => at - recorded[index]![1]);
  for (const [index, key] of [...passage].entries()) {
    if (index > 0) await page.waitForTimeout(pauses[(index - 1) % pauses.length]!);
    await page.keyboard.press(key === ' ' ? 'Space' : key);
  }
}

test('a ranked run puts the player on the world leaderboard', async ({ page }) => {
  const { nickname } = await createPlayer(page);

  await page.getByRole('button', { name: 'Play Home row' }).click();
  await typeUnevenly(page, (await page.getByTestId('passage').getAttribute('aria-label'))!);
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await expect(page.getByText('This round does not count')).toBeHidden();
  const score = (await page.locator('.stats div').filter({ hasText: 'Score' }).locator('dd').textContent())!;
  await page.getByRole('button', { name: 'Leaderboard' }).click();

  await expect(page.getByRole('row').filter({ hasText: nickname }).getByRole('cell').last()).toHaveText(score);
  await expect(page.getByText(`Your place: 1, with a score of ${score}.`)).toBeVisible();
});

test('the privacy notice is one click from home and names the site', async ({ page }) => {
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).protocol.startsWith('http') && !request.url().startsWith('http://localhost')) {
      elsewhere.push(request.url());
    }
  });
  await page.goto('/');
  await page.getByRole('link', { name: 'Privacy notice' }).click();

  await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('typey-type.com');
  await expect(page.getByRole('main')).toContainText('16 CFR 312.5(c)(7)');
  // Looking around loads nothing from anyone else.
  expect(elsewhere).toEqual([]);
});
