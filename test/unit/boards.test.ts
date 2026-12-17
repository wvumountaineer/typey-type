// Intent: the task's "board IDs allow all-time, weekly or per-lesson boards for game design to choose".
import { describe, expect, it } from 'vitest';
import { boardsFor, isBoardId } from '../../src/shared/boards';
import { lendTrials } from '../fixtures/trial-passages';

lendTrials();

describe('board ids', () => {
  it('names an all-time, a weekly and a per-lesson board for a run', () => {
    // Wednesday 16 December 2026; its ISO week starts on Monday the 14th.
    const ids = boardsFor('home-row', Date.UTC(2026, 11, 16, 19), ['all-time', 'week', 'lesson']);

    expect(ids).toEqual(['all-time', 'week-of-2026-12-14', 'lesson-home-row']);
    expect(ids.every(isBoardId)).toBe(true);
  });

  it('knows no board for anything else', () => {
    expect(['lesson-nope', 'week-of-soon', 'daily', "all-time' OR 1=1"].filter(isBoardId)).toEqual([]);
  });
});
