import type { Keystroke, Result } from '../shared/typing';

export type Flag = 'speed' | 'rhythm' | 'key-gap';

// Measured against 2,828 stretches of real typing, each as long as a Speed Trial passage, from 99 adults copying text
// and 91 children of 8 to 12 writing their own: none was flagged. The nearest any came to a limit was 130 words a
// minute, a spread of 0.48 of the average gap, and 5% of gaps under 10 ms. Then against 59,585 copy tests and essay
// stretches typed key by key by 4,964 adults, 13 of them copying at a child's speed: none was flagged. The nearest
// were 165 words a minute, a spread of 0.26 (one short line copied over and over) and 15% of gaps under 10 ms.
// test/fixtures/recordings.ts keeps five of these people.

/** Above the fastest sustained human typing, so only a script or a paste gets here. */
const MAX_WPM = 220;
/**
 * Human gaps between keys vary widely: the spread (standard deviation) is a large part of the average.
 * A timer-driven script stays close to its delay.
 */
const MIN_GAP_VARIATION = 0.2;
/** Fewer gaps than this say nothing about rhythm. */
const MIN_GAPS = 10;
/**
 * Two fingers can land within a few milliseconds of each other, so a single tiny gap is normal. Many
 * of them are not. A browser that rounds event times to 100 ms turns keys close together into 0 ms gaps: on the
 * recordings above that held 26 of the 2,828 stretches for review. Rounding to 50 ms or less held none.
 */
const TINY_GAP_MS = 10;
const MAX_TINY_GAP_SHARE = 0.2;
/** Covers rounding and the difference between the browser's clock and the server's. */
const CLOCK_SLACK_MS = 500;

/** A run cannot have taken longer to type than the time since the server issued it. */
export function outlastsServer(log: Keystroke[], elapsedMs: number): boolean {
  return (log.at(-1)?.[1] ?? 0) > elapsedMs + CLOCK_SLACK_MS;
}

/** What makes a finished run look scripted. A flagged run is kept off the board until reviewed. */
export function suspicions(log: Keystroke[], result: Pick<Result, 'wpm'>): Flag[] {
  // Keys with longer names (Shift, Backspace) type nothing.
  const times = log.filter(([key]) => [...key].length === 1).map(([, at]) => at);
  const gaps = times.slice(1).map((at, index) => at - times[index]!);
  const flags: Flag[] = [];
  if (result.wpm > MAX_WPM) flags.push('speed');
  if (gaps.length >= MIN_GAPS) {
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const variance = gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length;
    if (Math.sqrt(variance) <= mean * MIN_GAP_VARIATION) flags.push('rhythm');
    if (gaps.filter((gap) => gap < TINY_GAP_MS).length > gaps.length * MAX_TINY_GAP_SHARE) flags.push('key-gap');
  }
  return flags;
}
