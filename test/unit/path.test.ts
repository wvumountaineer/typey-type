// Intent: the approved plan's order of play: 1 star opens the next game; a chapter opens once the one
// before is mastered (a star on all 4 games and 2 stars on its last); a locked chapter's last game is
// a skip test; after the daily goal, review the earlier round with the fewest stars.
import { describe, expect, it } from 'vitest';
import { findRound, TRIALS } from '../../src/shared/definitions';
import {
  isChapterOpen,
  isGameOpen,
  isMastered,
  isRoundOpen,
  isTrialOpen,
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

  // Chapter 3 opens on chapter 2 mastered, chapter 4 on chapter 3, and the Speed Trial on chapter 3.
  const mastered = (chapter: 2 | 3) =>
    won(2, ...rounds(chapter === 2 ? 'c2-careful-climb' : 'c3-code-lock', 3));

  it('opens chapter 3 only once chapter 2 is mastered, and chapter 4 only once chapter 3 is', () => {
    expect([isChapterOpen([], 3), isChapterOpen(won(1, ...rounds('c2-careful-climb', 3)), 3)]).toEqual([false, false]);
    expect(isChapterOpen(mastered(2), 3)).toBe(true);
    expect(isChapterOpen(mastered(2), 4)).toBe(false);
    expect(isChapterOpen(mastered(3), 4)).toBe(true);
    expect(openGames(mastered(2), 3)).toEqual([0]);
  });

  it('plays chapter 3 with Sky Spotter first, as chapter 1 does', () => {
    expect(nextRound([], 1, 0).game).toBe(nextRound(mastered(2), 3, 0).game);
    expect(nextRound(mastered(2), 3, 0).id).toBe('c3-finger-match-1');
  });

  it('keeps the Speed Trial shut until chapter 3 is mastered', () => {
    const trial = TRIALS.find((candidate) => candidate.id === 'speed-trial')!;

    expect(isTrialOpen([], trial)).toBe(false);
    expect(isTrialOpen(mastered(2), trial)).toBe(false);
    expect(isTrialOpen(mastered(3), trial)).toBe(true);
  });

  // Chapter 5 opens on chapter 4 mastered and chapter 6 on chapter 5, each by its last game at 2 stars.
  it('opens chapter 5 once chapter 4 is mastered and chapter 6 once chapter 5 is', () => {
    const four = won(2, ...rounds('c4-careful-climb', 3));
    const five = won(2, ...rounds('c5-code-lock', 3));

    expect([isChapterOpen(mastered(3), 5), isChapterOpen(four, 5), isChapterOpen(four, 6)]).toEqual([false, true, false]);
    expect(openGames(four, 5)).toEqual([0]);
    expect(isChapterOpen(five, 6)).toBe(true);
    expect(nextRound(four, 5, 0).id).toBe('c5-finger-match-1');
    expect(nextRound(five, 6, 0).id).toBe('c6-pick-a-path-1');
  });

  it('lets a passed skip test in chapter 6 master all six chapters', () => {
    const done = won(2, ...rounds('c6-careful-climb', 3));

    expect([1, 2, 3, 4, 5, 6].map((chapter) => isMastered(done, chapter))).toEqual(Array(6).fill(true));
  });
});
