// Intent: the approved plan's stars at 80, 90 and 97% accuracy; goals of 3 rounds a day and 3 practice
// days a week in the player's own day (the browser's date, within a day of the server's); and badges
// for the path, skill, habit and exploring.
import { describe, expect, it } from 'vitest';
import { acceptedDay, earnedBadges, goalStates, periodKey, type Stats } from '../../src/shared/awards';
import { starsFor } from '../../src/shared/games/core';

const at = (iso: string) => Date.parse(iso);

describe('round stars', () => {
  it.each([
    [0.799, 0],
    [0.8, 1],
    [0.9, 2],
    [0.97, 3],
  ])('gives accuracy %d %d stars', (accuracy, stars) => {
    expect(starsFor(accuracy)).toBe(stars);
  });
});

describe('goals', () => {
  it('keeps one week from Monday to Sunday', () => {
    expect(periodKey('week', at('2026-12-16T12:00:00Z'))).toBe('week-of-2026-12-14');
    expect(periodKey('week', at('2026-12-20T23:59:59Z'))).toBe('week-of-2026-12-14');
    expect(periodKey('week', at('2026-12-21T00:00:00Z'))).toBe('week-of-2026-12-21');
  });

  it('counts today’s rounds for the day and this week’s days for the week', () => {
    const days = [
      { day: '2026-12-13', rounds: 4 }, // last week
      { day: '2026-12-15', rounds: 5 },
      { day: '2026-12-16', rounds: 2 },
    ];

    expect(goalStates(days, '2026-12-16').map(({ goalId, progress }) => [goalId, progress])).toEqual([
      ['daily-rounds', 2],
      ['weekly-days', 2],
    ]);
  });

  // 2 AM UTC on the 17th is still the evening of the 16th in California.
  const now = at('2026-12-17T02:00:00Z');

  it.each(['2026-12-16', '2026-12-17', '2026-12-18'])('believes a browser that says it is %s', (day) => {
    expect(acceptedDay(day, now)).toBe(day);
  });

  it.each(['2026-12-15', '2026-12-19', 'today', undefined])(
    'uses the server’s date instead of %s',
    (day) => {
      expect(acceptedDay(day, now)).toBe('2026-12-17');
    },
  );

  // November has 30 days, and the 31st would otherwise read as 1 December, close enough to be believed.
  it('uses the server’s date instead of one that does not exist', () => {
    expect(acceptedDay('2026-11-31', at('2026-12-01T02:00:00Z'))).toBe('2026-12-01');
  });
});

describe('badges', () => {
  const nothing: Stats = { rounds: [], days: [], finished: 0, bestAccuracy: 0, played: [], cameBack: false, trialRun: false, bestRankedWpm: 0 };

  it('gives none for nothing', () => {
    expect(earnedBadges(nothing)).toEqual([]);
  });

  it('gives the daily goal for 3 rounds on any one day, not across days', () => {
    const spread = [
      { day: '2026-12-14', rounds: 2 },
      { day: '2026-12-15', rounds: 2 },
    ];
    expect(earnedBadges({ ...nothing, days: spread })).toEqual([]);
    expect(earnedBadges({ ...nothing, days: [{ day: '2026-12-10', rounds: 3 }] })).toEqual(['daily-goal']);
  });

  it('gives the weekly goal for 3 days of one week, not of two', () => {
    const days = (...list: string[]) => list.map((day) => ({ day, rounds: 1 }));

    expect(earnedBadges({ ...nothing, days: days('2026-12-13', '2026-12-14', '2026-12-15') })).toEqual([]);
    expect(earnedBadges({ ...nothing, days: days('2026-12-14', '2026-12-15', '2026-12-20') })).toEqual([
      'weekly-goal',
    ]);
  });

  it('counts different games played, whatever their rounds', () => {
    const played = ['c1-finger-match-1', 'c1-finger-match-2', 'c1-word-train-1', 'c1-word-drops-1'];

    expect(earnedBadges({ ...nothing, played })).toEqual([]);
    expect(earnedBadges({ ...nothing, played: [...played, 'c1-code-lock-1'] })).toEqual(['four-games']);
  });

  it('gives the path badges for chapters 3 and 4 and an explorer badge for a Speed Trial', () => {
    const climb = Array.from({ length: 3 }, (_, i) => ({ roundId: `c4-careful-climb-${i + 1}`, stars: 2, bestScore: 1 }));

    expect(earnedBadges({ ...nothing, rounds: climb })).toEqual(
      expect.arrayContaining(['top-row-master', 'bottom-row-master', 'capitals-master']),
    );
    expect(earnedBadges({ ...nothing, trialRun: true })).toEqual(['speed-trial']);
  });

  it('gives the path badges for chapters 5 and 6 and Touch Typist once all 6 are mastered', () => {
    const last = (chapter: number, game: string) =>
      Array.from({ length: 3 }, (_, i) => ({ roundId: `c${chapter}-${game}-${i + 1}`, stars: 2, bestScore: 1 }));
    const path = (rounds: ReturnType<typeof last>) =>
      earnedBadges({ ...nothing, rounds }).filter((id) => ['whole-words-master', 'sentences-master', 'touch-typist'].includes(id));

    expect(path(last(5, 'code-lock'))).toEqual(['whole-words-master']);
    expect(path(last(6, 'careful-climb'))).toEqual(['whole-words-master', 'sentences-master', 'touch-typist']);
  });

  it('gives each speed rank from its words a minute, none below 10', () => {
    const ranks = (bestRankedWpm: number) =>
      earnedBadges({ ...nothing, bestRankedWpm }).filter((id) => id.startsWith('speed-rank'));

    expect(ranks(9.9)).toEqual([]);
    expect(ranks(10)).toEqual(['speed-rank-10']);
    expect(ranks(27.9)).toEqual(['speed-rank-10', 'speed-rank-16', 'speed-rank-22']);
    expect(ranks(40)).toHaveLength(6);
  });
});
