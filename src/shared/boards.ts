import { periodKey } from './awards';
import { BOARD_KINDS, findLesson } from './definitions';

export const BOARD_SIZE = 100;

/** The ids of the boards a run of this lesson, started at this time, counts on. */
export function boardsFor(lessonId: string, startedAt: number, kinds = BOARD_KINDS): string[] {
  return kinds.map((kind) => {
    if (kind === 'all-time') return 'all-time';
    // 'week-of-2026-12-14': ISO weeks in UTC, as weekly goals count them.
    if (kind === 'week') return periodKey('week', startedAt);
    return `lesson-${lessonId}`;
  });
}

export function isBoardId(id: string): boolean {
  if (id === 'all-time' || /^week-of-\d{4}-\d{2}-\d{2}$/.test(id)) return true;
  return id.startsWith('lesson-') && findLesson(id.slice('lesson-'.length)) !== undefined;
}
