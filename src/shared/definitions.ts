/**
 * Placeholder game content, to be replaced by game design. Lesson, goal and achievement ids are
 * stored in the database, so keep an id when its meaning stays and never reuse one for another.
 */
export const DEFINITIONS_VERSION = 1;

export interface Lesson {
  id: string;
  title: string;
  passages: { id: string; text: string }[];
}

export const LESSONS: Lesson[] = [
  {
    id: 'home-row',
    title: 'Home row',
    passages: [
      { id: 'home-row-1', text: 'sad lad; a flask; dad asks' },
      { id: 'home-row-2', text: 'all fall; a lass had a salad' },
    ],
  },
  {
    id: 'top-row',
    title: 'Top row',
    passages: [
      { id: 'top-row-1', text: 'we tried to type a pretty poem' },
      { id: 'top-row-2', text: 'our red kite flew up high today' },
    ],
  },
  {
    id: 'bottom-row',
    title: 'Bottom row',
    passages: [
      { id: 'bottom-row-1', text: 'ben can mix a zinc van box' },
      { id: 'bottom-row-2', text: 'seven calm cubs move in a cave' },
    ],
  },
  {
    id: 'sentences',
    title: 'Sentences',
    passages: [
      { id: 'sentences-1', text: 'The quick brown fox jumps over the lazy dog.' },
      { id: 'sentences-2', text: 'Frogs sing by the pond when the sun goes down.' },
    ],
  },
];

export type Period = 'day' | 'week';

export interface Goal {
  id: string;
  title: string;
  period: Period;
  target: number;
  /** Lowest accuracy, from 0 to 1, a run needs to count. */
  minAccuracy: number;
}

export const GOALS: Goal[] = [
  { id: 'daily-3-runs', title: 'Finish 3 lessons today', period: 'day', target: 3, minAccuracy: 0 },
  { id: 'daily-careful', title: 'Finish 1 lesson today with 95% accuracy', period: 'day', target: 1, minAccuracy: 0.95 },
  { id: 'weekly-10-runs', title: 'Finish 10 lessons this week', period: 'week', target: 10, minAccuracy: 0 },
];

/**
 * The leaderboards a ranked run counts on: one for all time, one per week and one per lesson can be
 * combined. Each extra kind costs more database writes per run.
 */
export const BOARD_KINDS: ('all-time' | 'week' | 'lesson')[] = ['all-time'];

export interface Stats {
  runs: number;
  lessonsCompleted: number;
  bestWpm: number;
  bestAccuracy: number;
}

export const ACHIEVEMENTS: { id: string; title: string; earned: (stats: Stats) => boolean }[] = [
  { id: 'first-run', title: 'First lesson finished', earned: (s) => s.runs >= 1 },
  { id: 'three-lessons', title: 'Passed 3 different lessons', earned: (s) => s.lessonsCompleted >= 3 },
  { id: 'no-mistakes', title: 'A lesson with no mistakes', earned: (s) => s.bestAccuracy >= 1 },
  { id: 'twenty-wpm', title: '20 words a minute', earned: (s) => s.bestWpm >= 20 },
];

/** A lesson counts as completed from this accuracy; the later entries earn more stars. */
export const STAR_ACCURACY = [0.8, 0.9, 0.97];

export function findLesson(lessonId: string): Lesson | undefined {
  return LESSONS.find((lesson) => lesson.id === lessonId);
}
