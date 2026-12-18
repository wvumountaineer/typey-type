// Intent: the approved plan's browser journey for sound: the Sound button works on home and in play and is reachable
// with Tab and Enter, its settings survive a reload, Escape does not unlock audio, and nothing plays before the first
// key or click.
import { expect, test, type Page } from '@playwright/test';

interface Audio {
  contexts: { state: string }[];
  /** Effects started on a buffer source; the looping music is counted apart. */
  started: number;
  /** Looping themes started. */
  loops: number;
}

/** The page's globals, which this project's test types do not describe. */
interface Page_ {
  __audio: Audio;
  AudioContext: new (...args: unknown[]) => { state: string };
  AudioBufferSourceNode: { prototype: { start: (...args: unknown[]) => unknown } };
}

/** Counts the contexts the page makes and the sounds it starts, leaving the real Web Audio to play. */
async function watchAudio(page: Page) {
  await page.addInitScript(() => {
    const w = globalThis as unknown as Page_;
    const audio: Audio = { contexts: [], started: 0, loops: 0 };
    w.__audio = audio;
    const Real = w.AudioContext;
    w.AudioContext = class extends Real {
      constructor(...args: unknown[]) {
        super(...args);
        audio.contexts.push(this);
      }
    };
    const start = w.AudioBufferSourceNode.prototype.start;
    w.AudioBufferSourceNode.prototype.start = function (...args) {
      if ((this as unknown as { loop: boolean }).loop) audio.loops++;
      else audio.started++;
      return start.apply(this, args);
    };
  });
}

const contexts = (page: Page) => page.evaluate(() => (globalThis as unknown as Page_).__audio.contexts.length);
const started = (page: Page) => page.evaluate(() => (globalThis as unknown as Page_).__audio.started);
const loops = (page: Page) => page.evaluate(() => (globalThis as unknown as Page_).__audio.loops);
const state = (page: Page) => page.evaluate(() => (globalThis as unknown as Page_).__audio.contexts[0]?.state);

async function createPlayer(page: Page) {
  await page.getByRole('group', { name: 'Player names' }).getByRole('button').first().click();
  await page.getByRole('button', { name: 'Start playing' }).click();
  await page.getByRole('button', { name: 'I wrote it down' }).click();
}

test('nothing plays before the first key or click, and Escape does not unlock audio', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sound: on' })).toBeVisible();
  await page.waitForTimeout(1000);
  expect(await contexts(page)).toBe(0);

  await page.keyboard.press('Escape');
  expect(await contexts(page)).toBe(0);
  expect(await started(page)).toBe(0);

  await page.keyboard.press('a');
  await expect.poll(() => state(page)).toBe('running');
  expect(await contexts(page)).toBe(1);
  expect(await started(page)).toBe(0);
});

test('the Sound button works on home and in play, with Tab and Enter, and keeps its choice after a reload', async ({
  page,
}) => {
  await watchAudio(page);
  await page.goto('/');
  const button = page.getByRole('button', { name: /^Sound: / });
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await createPlayer(page);
  await expect(page.getByRole('heading', { name: /^Hi, / })).toBeVisible();
  await expect(button).toBeVisible();

  // On home: open the panel, lower the music and turn the effects off.
  await button.click();
  const panel = page.getByRole('group', { name: 'Sound settings' });
  await expect(panel.getByRole('switch', { name: 'Play sounds: on' })).toBeVisible();
  await expect(panel.getByLabel('Music: 60')).toHaveValue('60');
  await expect(panel.getByLabel('Effects: 80')).toHaveValue('80');
  await panel.getByLabel('Music: 60').fill('30');
  await expect(panel.getByLabel('Music: 30')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
  await expect(page.getByRole('heading', { name: /^Hi, / })).toBeVisible();

  // In play: the start chime sounds on the space bar, the right letter ticks, and the button opens with Tab and Enter.
  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  // Home was silent: opening the panel and moving a slider started no sound.
  expect(await started(page)).toBe(0);
  const before = await started(page);
  await page.keyboard.press('Space');
  await expect(page.getByTestId('target')).toBeVisible();
  await expect.poll(() => started(page)).toBe(before + 1);
  await page.keyboard.type((await page.getByTestId('target').getAttribute('aria-label'))!);
  await expect.poll(() => started(page)).toBe(before + 2);

  // Focus starts wherever the last click left it, so walk back through the page's tab order to the header.
  const focused = () =>
    page.evaluate(() => (globalThis as unknown as { document: { activeElement: { textContent: string } | null } }).document.activeElement?.textContent);
  for (let presses = 0; presses < 6 && !(await focused())?.startsWith('Sound: '); presses++)
    await page.keyboard.press('Shift+Tab');
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel).toBeVisible();
  // Space belongs to the game: with the button or the switch focused it must not toggle either.
  await panel.getByRole('switch').focus();
  await page.keyboard.press('Space');
  await expect(panel.getByRole('switch')).toHaveAttribute('aria-checked', 'true');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(panel).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  await expect(button).toHaveText('Sound: off');

  // Muted: a right key plays nothing.
  const muted = await started(page);
  await page.keyboard.type((await page.getByTestId('target').getAttribute('aria-label'))!);
  await page.waitForTimeout(300);
  expect(await started(page)).toBe(muted);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Sound: off' })).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => localStorage.getItem('typey-type:sound:v1'))).toBe(
    JSON.stringify({ on: false, music: 30, effects: 80 }),
  );
});

test('the sound waits while the break prompt shows and goes on after Okay', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/');
  await createPlayer(page);
  await page.evaluate(() =>
    localStorage.setItem('typey-type:sitting', JSON.stringify({ since: Date.now() - 21 * 60_000, last: Date.now() })),
  );
  await page.reload();
  const prompt = page.getByRole('status').filter({ hasText: 'playing for 20 minutes' });
  await expect(prompt).toBeVisible();

  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByTestId('target')).toBeVisible();
  expect(await contexts(page)).toBe(1);
  expect(await state(page)).toBe('suspended');
  expect(await started(page)).toBe(0);

  await prompt.getByRole('button', { name: 'Okay' }).click();
  await expect.poll(() => state(page)).toBe('running');
});

test('the world theme is made in a worker as the ready screen opens and starts once it is ready', async ({ page }) => {
  await watchAudio(page);
  await page.goto('/');
  await createPlayer(page);
  await expect(page.getByRole('heading', { name: /^Hi, / })).toBeVisible();
  // Home is silent: no theme.
  expect(await loops(page)).toBe(0);

  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();
  await expect(page.getByText('Press the space bar to start.')).toBeVisible();
  // The click unlocked the sound; the worker's render is a few seconds on a slow machine.
  await expect.poll(() => loops(page), { timeout: 30_000 }).toBe(1);

  // Leaving fades the theme out and starts nothing else.
  await page.getByRole('button', { name: 'All games' }).click();
  await page.waitForTimeout(500);
  expect(await loops(page)).toBe(1);
});
