// Intent: the approved plan's journey: a new player finishes a round, keeps stars and goal progress
// after a reload, and opens the next game; a save code restores it in a fresh browser; play continues
// while the API is down; a break prompt never blocks; a privacy notice is linked from home; chapters 3 and 4
// open in turn; the Speed Trial opens after chapter 3 and ranks accurate runs on both boards; and the skip test of
// chapter 6 masters the whole path and earns Touch Typist.
import { expect, test, type Page } from '@playwright/test';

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

/** Plays the Sky Spotter round on screen without a mistake, typing each letter as it is shown. */
async function playFingerMatch(page: Page) {
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  await page.keyboard.press('Space');
  const won = page.getByRole('heading', { name: 'Round won' });
  for (let letter = 1; !(await won.isVisible()); letter++) {
    await page.keyboard.type((await page.getByTestId('target').getAttribute('aria-label'))!);
    // The last letter replaces the board with the result.
    await expect(won.or(page.locator(`progress[value="${letter}"]`))).toBeVisible();
  }
}

const card = (page: Page, button: string) =>
  page.getByRole('listitem').filter({ has: page.getByRole('button', { name: button }) });
const goal = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title });
const badge = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title });
const DAILY = 'Win a star in 3 rounds today';
const WEEKLY = 'Practice on 3 days this week';

async function expectFingerMatchWon(page: Page, nickname: string) {
  await expect(page.getByRole('heading', { name: `Hi, ${nickname}` })).toBeVisible();
  const game = card(page, 'Play Sky Spotter');
  await expect(game.getByRole('img', { name: '3 of 3 stars' })).toBeVisible();
  await expect(game).toContainText('5 of 5 rounds');
  await expect(goal(page, DAILY)).toContainText('Done');
  await expect(goal(page, WEEKLY)).toContainText('1 of 3');
  await expect(badge(page, 'First star')).toContainText('Earned');
  await expect(page.getByRole('button', { name: 'Play Tunnel Train' })).toBeVisible();
}

async function expectOneRound(page: Page, nickname: string) {
  await expect(page.getByRole('heading', { name: `Hi, ${nickname}` })).toBeVisible();
  await expect(card(page, 'Play Sky Spotter')).toContainText('1 of 5 rounds');
  await expect(goal(page, DAILY)).toContainText('1 of 3');
}

async function restore(page: Page, code: string) {
  await page.goto('/');
  await page.getByRole('button', { name: 'I have a save code' }).click();
  await page.getByLabel('Your five words').fill(code);
  await page.getByRole('button', { name: 'Get my progress' }).click();
}

test('a new player wins a game, keeps it, opens the next and gets it back elsewhere', async ({ page, browser }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Learn to type without looking' })).toBeVisible();
  await expect(page.getByText('Typey Type is a free typing game for kids.')).toBeVisible();
  await expect(page.getByRole('listitem').filter({ hasText: 'Pick a name' })).toBeVisible();
  await expect(page.getByText('Six chapters go from the home row to whole sentences.')).toBeVisible();
  await expect(page.getByText('For grown-ups', { exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pick your player name' })).toBeVisible();

  const { nickname, code } = await createPlayer(page);
  await expect(page.getByRole('button', { name: 'Play Tunnel Train' })).toBeHidden();

  // A returning player gets the same words folded away, closed until opened.
  const fold = page.locator('details.intro-fold');
  await expect(fold.getByText('How Typey Type works')).toBeVisible();
  await expect(fold).not.toHaveAttribute('open', '');
  await expect(page.getByText('Typey Type is a free typing game for kids.')).toBeHidden();
  await fold.getByText('How Typey Type works').click();
  await expect(page.getByText('Typey Type is a free typing game for kids.')).toBeVisible();
  await fold.getByText('How Typey Type works').click();

  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  for (let round = 1; round <= 5; round++) {
    await playFingerMatch(page);
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    if (round < 5) await page.getByRole('button', { name: 'Next round' }).click();
  }
  await expect(page.getByRole('button', { name: 'Next game: Tunnel Train' })).toBeVisible();
  await page.getByRole('button', { name: 'All games' }).click();
  await expectFingerMatchWon(page, nickname);
  await page.reload();
  await expectFingerMatchWon(page, nickname);

  await page.getByRole('button', { name: 'Play Tunnel Train' }).click();
  await expect(page.getByRole('heading', { name: 'Tunnel Train' })).toBeVisible();
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();

  const fresh = await (await browser.newContext()).newPage();
  await restore(fresh, code);
  await expectFingerMatchWon(fresh, nickname);
});

test('a round played while the server is unreachable is saved once it is back', async ({ page, browser }) => {
  const { nickname, code } = await createPlayer(page);

  await page.route('**/api/**', (route) => route.abort());
  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  await playFingerMatch(page);
  await expect(page.getByText('Kept on this computer.')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Saving is paused.')).toBeVisible();
  await expectOneRound(page, nickname);

  await page.unroute('**/api/**');
  await page.reload();
  await expect(page.getByText('Saving is paused.')).toBeHidden();
  const fresh = await (await browser.newContext()).newPage();
  await restore(fresh, code);
  await expectOneRound(fresh, nickname);
  // Only the server awards badges, so this one shows it has the round.
  await expect(badge(fresh, 'First star')).toContainText('Earned');
});

// Chart for the keys Sky Spotter's first round asks for, typed here and not read from the app.
const FINGER = { f: 'left pointer finger', j: 'right pointer finger' } as const;

test('Sky Spotter shows the next key and finger, and a wrong key counts as a mistake', async ({ page }) => {
  await createPlayer(page);
  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  const line = page.getByTestId('finger-line');
  await expect(line).toHaveText('Press the space bar with your right thumb.');
  await expect(page.locator('g[data-key=" "][data-target]')).toHaveCount(1);
  await page.keyboard.press('Space');

  const shown = async () => (await page.getByTestId('target').getAttribute('aria-label')) as keyof typeof FINGER;
  let moved = false;
  let key = await shown();
  for (let typed = 0; typed < 6; typed++) {
    await expect(line).toHaveText(`Press ${key} with your ${FINGER[key]}.`);
    await expect(page.locator('g[data-key][data-target]')).toHaveAttribute('data-key', key);
    await page.keyboard.type(key);
    await expect(page.locator(`progress[value="${typed + 1}"]`)).toBeVisible();
    const next = await shown();
    moved ||= next !== key;
    key = next;
  }
  expect(moved).toBe(true);

  await page.keyboard.press('q');
  const slip = page.locator('g[data-key="q"][data-wrong]');
  await expect(slip).toHaveCount(1);
  // The flash lasts a third of a second.
  await expect(slip).toHaveCount(0, { timeout: 1500 });
  await expect(line).toHaveText(`Press ${key} with your ${FINGER[key]}.`);

  const won = page.getByRole('heading', { name: 'Round won' });
  for (let typed = 6; !(await won.isVisible()); typed++) {
    await page.keyboard.type((await page.getByTestId('target').getAttribute('aria-label'))!);
    await expect(won.or(page.locator(`progress[value="${typed + 1}"]`))).toBeVisible();
  }
  // 20 right keys and 1 wrong one.
  await expect(page.getByText('Accuracy').locator('..')).toContainText('95%');
});

/** Opens each lock by typing the code on screen. */
async function playCodeLock(page: Page) {
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  await page.keyboard.press('Space');
  const won = page.getByRole('heading', { name: 'Round won' });
  for (let lock = 1; lock <= 10; lock++) {
    await page.keyboard.type((await page.getByTestId('target').getAttribute('aria-label'))!);
    await expect(won.or(page.getByText(`${lock} of 10 locks open`, { exact: true }))).toBeVisible();
  }
  await expect(won).toBeVisible();
}

/** Picks the first hook of each swing and types it, capitals and marks included. */
async function playRooftopSwing(page: Page) {
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  await page.keyboard.press('Space');
  const won = page.getByRole('heading', { name: 'Round won' });
  for (let swing = 1; swing <= 10; swing++) {
    await expect(page.getByText(`Swing ${swing} of 10.`)).toBeVisible();
    await page.keyboard.type((await page.getByTestId('option').first().getAttribute('aria-label'))!);
  }
  await expect(won).toBeVisible();
}

const scoreShown = (page: Page) =>
  page.getByRole('term').filter({ hasText: 'Score' }).locator('xpath=following-sibling::dd').textContent();

const chapter = (page: Page, number: number) => page.getByRole('region', { name: `Chapter ${number}` });

/** Types the trial passage with uneven pauses, as a person does; a wrong key comes before every `slipEvery`-th letter. */
async function typeTrial(page: Page, slipEvery = Infinity) {
  // The bot check reaches Cloudflare's servers before the passage is issued.
  await expect(page.getByText('Press the space bar to start.')).toBeVisible({ timeout: 45_000 });
  await page.keyboard.press('Space');
  const text = (await page.getByTestId('target').getAttribute('aria-label'))!;
  for (const [index, letter] of [...text].entries()) {
    if (index % slipEvery === slipEvery - 1) await page.keyboard.press(letter === 'q' ? 'w' : 'q');
    await page.keyboard.press(letter === ' ' ? 'Space' : letter);
    await page.waitForTimeout(40 + ((index * 37) % 120));
  }
  await expect(page.getByRole('heading', { name: 'Trial finished' })).toBeVisible();
}

test('chapters 3 and 4 open in turn and the Speed Trial ranks after chapter 3', async ({ page }) => {
  test.setTimeout(360_000);
  const { nickname } = await createPlayer(page);
  const trial = page.getByRole('region', { name: 'Speed Trial' });
  await expect(chapter(page, 4)).toContainText('Opens when Bottom row is mastered');
  await expect(trial).toContainText('Opens when Bottom row is mastered');
  await expect(trial.getByRole('button', { name: 'Start the Speed Trial' })).toBeHidden();

  // The skip test of chapter 3 proves the chapters before it and opens chapter 4 and the trial.
  await chapter(page, 3).getByRole('button', { name: 'Skip test: City Detective' }).click();
  for (let round = 1; round <= 3; round++) {
    await playCodeLock(page);
    if (round < 3) await page.getByRole('button', { name: 'Next round' }).click();
  }
  await page.getByRole('button', { name: 'All games' }).click();
  await expect(chapter(page, 3)).toContainText('Mastered');
  await expect(chapter(page, 4).getByRole('button', { name: 'Play Rooftop Swing' })).toBeVisible();

  await chapter(page, 4).getByRole('button', { name: 'Play Rooftop Swing' }).click();
  await expect(page.getByText('Chapter 4: Capitals and marks.')).toBeVisible();
  await playRooftopSwing(page);
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'All games' }).click();

  await trial.getByRole('button', { name: 'Start the Speed Trial' }).click();
  await typeTrial(page);
  await expect(page.getByText('Saved. Your score counts on the leaderboards.')).toBeVisible();
  const score = (await scoreShown(page))!;

  // A careless second run finishes but ranks nowhere new.
  await page.getByRole('button', { name: 'Try again' }).click();
  await typeTrial(page, 6);
  await expect(page.getByText('Not ranked: a run needs 90% of keys right.')).toBeVisible();
  const careless = (await scoreShown(page))!;

  for (const tab of ['All time', 'This week']) {
    // The server keeps each board for a minute, so a board another run read just now may be a little behind.
    await expect(async () => {
      await page.goto('/');
      await page.getByRole('button', { name: 'World leaderboards' }).click();
      await page.getByRole('button', { name: tab }).click();
      // Other players may share the board; this player's rows hold the accurate score and never the careless one.
      const mine = page.getByRole('row').filter({ has: page.getByRole('cell', { name: nickname, exact: true }) });
      await expect(mine.getByRole('cell', { name: score, exact: true }).first()).toBeVisible({ timeout: 3000 });
      if (careless !== score) await expect(mine.getByRole('cell', { name: careless, exact: true })).toHaveCount(0);
    }).toPass({ intervals: [5000], timeout: 90_000 });
  }
});

/** Climbs each line by typing the sentence on screen, hearts and all. */
async function playJumpRun(page: Page) {
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  await page.keyboard.press('Space');
  const won = page.getByRole('heading', { name: 'Round won' });
  for (let line = 1; ; line++) {
    await expect(won.or(page.getByText(`Line ${line} of`).first())).toBeVisible();
    if (await won.isVisible()) break;
    await page.keyboard.type((await page.getByTestId('target').getAttribute('aria-label'))!);
  }
}

test('the skip test of chapter 6 masters every chapter and earns Touch Typist', async ({ page }) => {
  test.setTimeout(240_000);
  await createPlayer(page);
  await expect(chapter(page, 5)).toContainText('Opens when Capitals and marks is mastered');
  await expect(chapter(page, 6)).toContainText('Opens when Whole words is mastered');
  await expect(badge(page, 'Touch Typist')).toContainText('Not yet');

  await chapter(page, 6).getByRole('button', { name: 'Skip test: Jump Run' }).click();
  await expect(page.getByText('Chapter 6: Sentences and flow.')).toBeVisible();
  for (let round = 1; round <= 3; round++) {
    await playJumpRun(page);
    await expect(page.getByText('Saved.', { exact: true })).toBeVisible();
    if (round < 3) await page.getByRole('button', { name: 'Next round' }).click();
  }
  await page.getByRole('button', { name: 'All games' }).click();

  for (const number of [1, 2, 3, 4, 5, 6]) await expect(chapter(page, number)).toContainText('Mastered');
  await expect(badge(page, 'Touch Typist')).toContainText('Earned');
  await expect(badge(page, 'Whole words mastered')).toContainText('Earned');
});

test('the Speed Trial opens even while the rounds that opened it are still waiting to save', async ({ page }) => {
  test.setTimeout(240_000);
  await createPlayer(page);
  await page.route('**/api/runs/*/finish', (route) => route.abort());
  await chapter(page, 3).getByRole('button', { name: 'Skip test: City Detective' }).click();
  for (let round = 1; round <= 3; round++) {
    await playCodeLock(page);
    if (round < 3) await page.getByRole('button', { name: 'Next round' }).click();
  }
  await page.getByRole('button', { name: 'All games' }).click();
  const trial = page.getByRole('region', { name: 'Speed Trial' });
  await expect(trial.getByRole('button', { name: 'Start the Speed Trial' })).toBeVisible();

  // The server has not heard of the skip test yet; starting the trial sends it first.
  await page.unroute('**/api/runs/*/finish');
  await trial.getByRole('button', { name: 'Start the Speed Trial' }).click();

  await expect(page.getByText('Press the space bar to start.')).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('opens once chapter')).toBeHidden();
});

test('the break prompt after 20 minutes leaves the games playable', async ({ page }) => {
  await createPlayer(page);
  await page.evaluate(() =>
    localStorage.setItem('typey-type:sitting', JSON.stringify({ since: Date.now() - 21 * 60_000, last: Date.now() })),
  );
  await page.reload();
  const prompt = page.getByRole('status').filter({ hasText: 'playing for 20 minutes' });
  await expect(prompt).toBeVisible();

  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  await playFingerMatch(page);
  await prompt.getByRole('button', { name: 'Okay' }).click();

  await expect(prompt).toBeHidden();
});

test('the privacy notice is one click from home and names the site', async ({ page }) => {
  const elsewhere: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).protocol.startsWith('http') && !request.url().startsWith('http://localhost')) {
      elsewhere.push(request.url());
    }
  });
  await page.goto('/');
  await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy notice' }).click();

  await expect(page.getByRole('heading', { name: 'Privacy notice' })).toBeVisible();
  await expect(page.getByRole('main')).toContainText('typey-type.com');
  await expect(page.getByRole('main')).toContainText('16 CFR 312.5(c)(7)');
  // Looking around loads nothing from anyone else.
  expect(elsewhere).toEqual([]);
});
