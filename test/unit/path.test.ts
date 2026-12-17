// Intent: the approved plan's order of play: 1 star opens the next game; a chapter opens once the one
// before is mastered (a star on all 4 games and 2 stars on its last); a locked chapter's last game is
// a skip test; after the daily goal, review the earlier round with the fewest stars.
import { describe, expect, it } from 'vitest';
import { findRound } from '../../src/shared/definitions';
import {
  isChapterOpen,
  isGameOpen,
  isMastered,
  isRoundOpen,
  nextRound,
  reviewRound,
  type RoundProgress,
} from '../../src/shared/path';

const won = (stars: number, ...ids: string[]): RoundProgress[] =>
  ids.map((roundId) => ({ roundId, stars, bestScore: 100 }));
const rounds = (game: string, count: number) => Array.from({ length: count }, (_, i) => `${game}-${i + 1}`);

const MEET = rounds('c1-finger-match', 5);
const PRACTICE = rounds('c1-word-train', 3);
const PLAY = rounds('c1-word-drops', 3);
const MASTER = rounds('c1-code-lock', 3);

const openGames = (done: RoundProgress[], chapter: number) =>
  [0, 1, 2, 3].filter((slot) => isGameOpen(done, chapter, slot));

describe('the path', () => {
  it('starts with the first game of chapter 1 and the skip test of chapter 2', () => {
    expect(openGames([], 1)).toEqual([0]);
    expect(isChapterOpen([], 2)).toBe(false);
    expect(openGames([], 2)).toEqual([3]);
  });

  it('opens a game once every round of the one before has a star', () => {
    expect(openGames(won(1, ...MEET.slice(0, 4)), 1)).toEqual([0]);
    expect(openGames(won(1, ...MEET), 1)).toEqual([0, 1]);
  });

  it('opens a game’s rounds one at a time', () => {
    const second = findRound('c1-finger-match-2')!;

    expect(isRoundOpen([], second)).toBe(false);
    expect(isRoundOpen(won(1, 'c1-finger-match-1'), second)).toBe(true);
  });

  const before = won(1, ...MEET, ...PRACTICE, ...PLAY);

  it('keeps chapter 2 shut while the last game has 1 star in any round', () => {
    const done = [...before, ...won(2, ...MASTER.slice(0, 2)), ...won(1, MASTER[2]!)];

    expect(isMastered(done, 1)).toBe(false);
    expect(isChapterOpen(done, 2)).toBe(false);
  });

  it('opens chapter 2 at 2 stars in every round of the last game', () => {
    const done = [...before, ...won(2, ...MASTER)];

    expect(isChapterOpen(done, 2)).toBe(true);
    expect(openGames(done, 2)).toEqual([0]);
  });

  it('lets a passed skip test master that chapter and the one before', () => {
    const done = won(2, ...rounds('c2-careful-climb', 3));

    expect([isMastered(done, 1), isMastered(done, 2)]).toEqual([true, true]);
    expect(openGames(done, 1)).toEqual([0, 1, 2, 3]);
    expect(openGames(done, 2)).toEqual([0, 1, 2, 3]);
  });

  it('starts a game at its first unwon round, then at its weakest', () => {
    expect(nextRound(won(3, 'c1-finger-match-1'), 1, 0).id).toBe('c1-finger-match-2');
    const all = [...won(3, ...MEET.filter((id) => id !== 'c1-finger-match-4')), ...won(1, 'c1-finger-match-4')];
    expect(nextRound(all, 1, 0).id).toBe('c1-finger-match-4');
  });

  it('suggests reviewing the won round with the fewest stars, the earliest first', () => {
    const done = [
      ...won(3, 'c1-finger-match-1'),
      ...won(2, 'c1-finger-match-2'),
      ...won(1, 'c1-finger-match-3', 'c1-finger-match-4'),
    ];

    expect(reviewRound(done)?.id).toBe('c1-finger-match-3');
    expect(reviewRound(won(3, 'c1-finger-match-1'))).toBeNull();
  });
});
