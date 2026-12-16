// Intent: the approved plan's "unit tests for award rules": daily and weekly goals, lesson stars.
import { describe, expect, it } from 'vitest';
import { goalStates, periodKey, starsFor } from '../../src/shared/awards';

const at = (iso: string) => Date.parse(iso);

describe('lesson stars', () => {
  it.each([
    [0.799, 0],
    [0.8, 1],
    [0.9, 2],
    [0.97, 3],
  ])('gives accuracy %d %d stars', (accuracy, stars) => {
    expect(starsFor(accuracy)).toBe(stars);
  });
});

describe('goal periods', () => {
  it('keeps one week from Monday to Sunday in UTC', () => {
    expect(periodKey('week', at('2026-12-16T12:00:00Z'))).toBe('week-of-2026-12-14');
    expect(periodKey('week', at('2026-12-20T23:59:59Z'))).toBe('week-of-2026-12-14');
    expect(periodKey('week', at('2026-12-21T00:00:00Z'))).toBe('week-of-2026-12-21');
  });

  const careful = (accuracy: number) =>
    goalStates([{ finishedAt: at('2026-12-16T09:00:00Z'), accuracy }], at('2026-12-16T10:00:00Z')).find(
      (state) => state.goalId === 'daily-careful',
    )!.progress;

  it('counts toward the careful goal only from 95% accuracy', () => {
    expect([careful(0.949), careful(0.95)]).toEqual([0, 1]);
  });

  it('counts each run toward the goals whose period it falls in', () => {
    const runs = [
      { finishedAt: at('2026-12-13T10:00:00Z'), accuracy: 1 }, // last week
      { finishedAt: at('2026-12-15T10:00:00Z'), accuracy: 1 }, // yesterday
      { finishedAt: at('2026-12-16T08:00:00Z'), accuracy: 0.9 },
      { finishedAt: at('2026-12-16T09:00:00Z'), accuracy: 1 },
    ];
    const states = goalStates(runs, at('2026-12-16T10:00:00Z'));
    expect(states.map(({ goalId, progress }) => [goalId, progress])).toEqual([
      ['daily-3-runs', 2],
      ['daily-careful', 1],
      ['weekly-10-runs', 3],
    ]);
  });
});
