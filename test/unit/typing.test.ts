// Intent: the approved plan's "unit tests for keystroke scoring".
import { describe, expect, it } from 'vitest';
import { isKeystrokeLog, press, replay, START, type Keystroke } from '../../src/shared/typing';

/** 26 characters, the first Home row passage. */
const PASSAGE = 'sad lad; a flask; dad asks';
const evenly = (keys: string[], gap: number): Keystroke[] => keys.map((key, index) => [key, index * gap]);

describe('scoring a keystroke log', () => {
  it('scores speed from the first key to the last', () => {
    // 26 characters are 5.2 words, typed in 25 gaps of 200 ms.
    expect(replay(PASSAGE, evenly([...PASSAGE], 200))).toEqual({
      wpm: 62.4,
      accuracy: 1,
      score: 624,
      durationMs: 5000,
    });
  });

  it('lowers accuracy and score for each wrong key, and holds the cursor until the right one', () => {
    const keys = ['x', ...PASSAGE.slice(0, 3), 'q', ...PASSAGE.slice(3)];
    expect(replay(PASSAGE, evenly(keys, 200))).toEqual({ wpm: 57.8, accuracy: 0.929, score: 537, durationMs: 5400 });
  });

  it('does not count Shift or Backspace as typing', () => {
    const log: Keystroke[] = [
      ['Shift', 0],
      ['H', 400],
      ['Backspace', 700],
      ['i', 1000],
    ];
    expect(replay('Hi', log)).toEqual({ wpm: 40, accuracy: 1, score: 400, durationMs: 600 });
  });

  it('refuses a log that stops before the end of the passage', () => {
    expect(replay(PASSAGE, evenly([...PASSAGE].slice(0, -1), 200))).toBeNull();
  });

  it('ignores keys pressed after the passage is finished', () => {
    const done = press('a', START, 'a');
    expect(press('a', done, 'b')).toEqual({ position: 1, mistakes: 0, done: true });
  });
});

describe('accepting a log from a browser', () => {
  it.each([
    ['times that go backwards', [['a', 200], ['b', 100]]],
    ['a fractional time', [['a', 0.5]]],
    ['a pair with no time', [['a']]],
    ['something that is not a list', { a: 0 }],
    ['more keys than any lesson needs', Array.from({ length: 2001 }, (_, index) => ['a', index])],
  ])('refuses %s', (_, log) => {
    expect(isKeystrokeLog(log)).toBe(false);
  });
});
