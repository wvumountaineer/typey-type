// Intent: a bug fix: the ready screen ("Press the space bar to start.") was on the page before its key listener
// attached, so a space bar pressed in that gap was lost and the round did not start.
import { expect, test } from '@playwright/test';

/** The page's globals, which this project's test types do not describe. */
interface Page_ {
  document: {
    body: Target & { textContent: string | null; dataset: Record<string, string> };
    activeElement: Target | null;
  };
  MutationObserver: new (seen: (records: unknown, observer: { disconnect(): void }) => void) => {
    observe(target: Target, options: { childList: boolean; subtree: boolean }): void;
  };
  KeyboardEvent: new (type: string, init: KeyInit) => Event;
}
type Target = { dispatchEvent(event: Event): boolean };
type KeyInit = { key: string; code: string; bubbles: boolean; cancelable: boolean };

test('a space bar pressed the moment the ready screen appears starts the round', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('group', { name: 'Player names' }).getByRole('button').first().click();
  await page.getByRole('button', { name: 'Start playing' }).click();
  await page.getByRole('button', { name: 'I wrote it down' }).click();

  // A key from Playwright cannot be timed to land the moment the prompt is added, so the page presses it itself then.
  // React yields to the browser right after putting the screen on the page, which is where the lost key used to fall.
  await page.evaluate(() => {
    const { document, MutationObserver, KeyboardEvent } = globalThis as unknown as Page_;
    new MutationObserver((_, observer) => {
      if (!document.body.textContent?.includes('Press the space bar to start.')) return;
      observer.disconnect();
      const target = document.activeElement ?? document.body;
      target.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', code: 'Space', bubbles: true, cancelable: true }));
      document.body.dataset.pressedOnReady = 'yes';
    }).observe(document.body, { childList: true, subtree: true });
  });
  await page.getByRole('button', { name: 'Play Sky Spotter' }).click();

  await expect(page.locator('body[data-pressed-on-ready="yes"]')).toHaveCount(1);
  await expect(page.getByTestId('target')).toHaveCount(1);
  await expect(page.getByText('Press the space bar to start.')).toBeHidden();
});
