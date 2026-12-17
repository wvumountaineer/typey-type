// Intent: the approved plan's "each game is one shared function of the round's content, a
// server-chosen seed and the keystroke log", replayed to the same stars and scores as it was played.
import { describe, expect, it } from 'vitest';
import { findRound } from '../../src/shared/definitions';
import { replayRound } from '../../src/shared/games';
import { RECORDED, type Recorded } from '../fixtures/game-logs';

const replay = ({ roundId, seed, keystrokes }: Recorded) => replayRound(findRound(roundId)!, seed, keystrokes);

describe('replaying a recorded round', () => {
  // Accuracy is right keys over all keys, and a score is right keys × accuracy × 10 (a race scores
  // words a minute instead).
  it.each([
    ['Finger Match, 20 letters and 2 wrong keys', 'finger-match', 2, 0.909, 182],
    ['Block Mine, a slip that costs a block and so one more word', 'word-train', 3, 0.973, 350],
    ['Backyard Balloons, 2 balloons left to land and a wrong key: 10 of 12 caught', 'word-drops', 2, 0.966, 270],
    ['Code Lock, a slip that starts the code again, so the next letter is wrong too', 'code-lock', 2, 0.939, 291],
    ['Rooftop Swing, a wrong key', 'pick-a-path', 3, 0.974, 370],
    ['Sprite Spotter, 12 wrong keys: under 80%', 'memory-flash-failed', 0, 0.755, 279],
    ['Sprite Spotter, no mistakes', 'memory-flash', 3, 1, 380],
    ['Jump Run at about a key a second: ahead of the pacer at 10 only', 'pace-race-slow', 1, 1, 129],
    ['Jump Run, ahead of all three pacers', 'pace-race', 3, 1, 870],
    ['Careful Climb, 3 slips that restart a line and a fourth', 'careful-climb', 2, 0.934, 532],
  ] as const)('scores %s', (_, name, stars, accuracy, score) => {
    expect(replay(RECORDED[name])).toMatchObject({ stars, accuracy, score });
  });

  it('refuses a log that stops before the round is finished', () => {
    const { keystrokes, ...run } = RECORDED['finger-match'];

    expect(replay({ ...run, keystrokes: keystrokes.slice(0, -1) })).toBeNull();
  });

  it('refuses a log that does not begin with the ready key', () => {
    const { keystrokes, ...run } = RECORDED['finger-match'];

    expect(replay({ ...run, keystrokes: [['a', 0], ...keystrokes.slice(1)] })).toBeNull();
  });

  it('lets every balloon land when the typing stops', () => {
    const { keystrokes, ...run } = RECORDED['word-drops'];

    expect(replay({ ...run, keystrokes: keystrokes.slice(0, 1) })).toMatchObject({ stars: 0, score: 0 });
  });
});
