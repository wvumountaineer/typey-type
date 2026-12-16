import type { GoalState } from './awards';

export interface Progress {
  lessons: { lessonId: string; bestScore: number; stars: number; completed: boolean }[];
  goals: GoalState[];
  achievements: string[];
}

export interface BoardEntry {
  rank: number;
  nickname: string;
  score: number;
}

/** The player's own place on a board; both are null until they have an entry there. */
export interface OwnRank {
  rank: number | null;
  score: number | null;
}

export interface Me {
  nickname: string;
  progress: Progress;
}
