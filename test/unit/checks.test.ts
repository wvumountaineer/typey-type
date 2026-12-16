// Intent: the task's cheat checks: typing at an ordinary, uneven pace passes; a speed cap, near-constant key rhythm,
// impossible key gaps and a log longer than server time are caught.
import { describe, expect, it } from 'vitest';
import { findLesson } from '../../src/shared/definitions';
import { replay, type Keystroke } from '../../src/shared/typing';
import { outlastsServer, suspicions } from '../../src/worker/checks';
import { SCRIPTED_120_MS, SCRIPTED_5_MS } from '../fixtures/scripted-logs';
import { passageText, UNEVEN_LOGS } from '../fixtures/uneven-logs';

const flagsFor = (text: string, log: Keystroke[]) => suspicions(log, replay(text, log)!);
const homeRow = findLesson('home-row')!.passages[0]!.text;

describe('what makes a run look scripted', () => {
  it.each(Object.entries(UNEVEN_LOGS))('finds nothing in unevenly paced typing of %s', (passageId, log) => {
    expect(flagsFor(passageText(passageId), log)).toEqual([]);
  });

  it('notices the even rhythm of a timer, at an ordinary speed', () => {
    expect(flagsFor(homeRow, SCRIPTED_120_MS)).toEqual(['rhythm']);
  });

  it('notices a speed no one can type, even with an uneven rhythm', () => {
    const rushed = UNEVEN_LOGS['home-row-1']!.map(([key, at]): Keystroke => [key, Math.round(at / 8)]);

    expect(flagsFor(homeRow, rushed)).toContain('speed');
  });

  it('notices many keys arriving on top of each other', () => {
    // Every third key of a recording pulled back to 2 ms after the one before.
    const log = UNEVEN_LOGS['home-row-1']!.map((entry): Keystroke => [...entry]);
    for (let index = 2; index < log.length; index += 3) log[index]![1] = log[index - 1]![1] + 2;

    expect(flagsFor(homeRow, log)).toEqual(['key-gap']);
  });

  it('flags a script with no pause at all on both speed and key gaps', () => {
    expect(flagsFor(homeRow, SCRIPTED_5_MS)).toEqual(expect.arrayContaining(['speed', 'key-gap']));
  });

  it('allows a log to reach the server clock, with half a second of slack, and no further', () => {
    const log: Keystroke[] = [['a', 0], ['b', 4000]];

    expect(outlastsServer(log, 3500)).toBe(false);
    expect(outlastsServer(log, 3499)).toBe(true);
  });
});
