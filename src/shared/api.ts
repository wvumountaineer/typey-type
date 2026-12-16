import type { GoalState } from './awards';

export interface Progress {
  lessons: { lessonId: string; bestScore: number; stars: number; completed: boolean }[];
  goals: GoalState[];
  achievements: string[];
}

export interface Me {
  nickname: string;
  progress: Progress;
}
