// Intent: the task's cheat checks: real people's typing passes, from a beginner's 7 words a minute to the fastest adult
// recorded; a speed cap, near-constant key rhythm at an ordinary or a beginner's pace, impossible key gaps and a log
// longer than server time are caught.
import { describe, expect, it } from 'vitest';
import { replay, type Keystroke } from '../../src/shared/typing';
import { outlastsServer, suspicions } from '../../src/worker/checks';
import { RECORDINGS } from '../fixtures/recordings';
import { SCRIPTED_120_MS, SCRIPTED_5_MS, SCRIPTED_700_MS } from '../fixtures/scripted-logs';
import { passageText } from '../fixtures/trial-passages';

const flagsFor = (text: string, log: Keystroke[]) => suspicions(log, replay(text, log)!);
const homeRow = passageText('home-row-1');

describe('what makes a run look scripted', () => {
  it.each(Object.values(RECORDINGS).map((recording) => [recording.typist, recording] as const))(
    'finds nothing in real typing: %s',
    (_typist, { text, log }) => {
      expect(flagsFor(text, log)).toEqual([]);
    },
  );

  it('notices the even rhythm of a timer, at an ordinary speed', () => {
    expect(flagsFor(homeRow, SCRIPTED_120_MS)).toEqual(['rhythm']);
  });

  it("notices the even rhythm of a timer slowed to a beginner's pace", () => {
    expect(flagsFor(homeRow, SCRIPTED_700_MS)).toEqual(['rhythm']);
  });

  it("notices a speed no one can type, even with a person's uneven rhythm", () => {
    const { text, log } = RECORDINGS['adult-fastest']!;
    const rushed = log.map(([key, at]): Keystroke => [key, Math.round(at / 3)]);

    expect(flagsFor(text, rushed)).toEqual(['speed']);
  });

  it('notices many keys arriving on top of each other', () => {
    // Every third key of a recording pulled back to 2 ms after the one before.
    const { text, log: recorded } = RECORDINGS['beginner-most-even']!;
    const log = recorded.map((entry): Keystroke => [...entry]);
    for (let index = 2; index < log.length; index += 3) log[index]![1] = log[index - 1]![1] + 2;

    expect(flagsFor(text, log)).toEqual(['key-gap']);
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
