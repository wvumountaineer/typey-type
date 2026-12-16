import { ACHIEVEMENTS, GOALS, STAR_ACCURACY, type Goal, type Period, type Stats } from './definitions';

export function starsFor(accuracy: number): number {
  return STAR_ACCURACY.filter((needed) => accuracy >= needed).length;
}

/** Days and ISO weeks are counted in UTC so every player's goals reset at the same moment. */
export function periodStart(period: Period, now: number): number {
  const date = new Date(now);
  const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  if (period === 'day') return midnight;
  const daysSinceMonday = (date.getUTCDay() + 6) % 7;
  return midnight - daysSinceMonday * 86_400_000;
}

export function periodKey(period: Period, now: number): string {
  const day = new Date(periodStart(period, now)).toISOString().slice(0, 10);
  return period === 'day' ? day : `week-of-${day}`;
}

export interface GoalState {
  goalId: string;
  periodKey: string;
  progress: number;
  target: number;
}

export function goalState(goal: Goal, runs: { finishedAt: number; accuracy: number }[], now: number): GoalState {
  const start = periodStart(goal.period, now);
  const counted = runs.filter((run) => run.finishedAt >= start && run.accuracy >= goal.minAccuracy).length;
  return {
    goalId: goal.id,
    periodKey: periodKey(goal.period, now),
    progress: Math.min(counted, goal.target),
    target: goal.target,
  };
}

export function goalStates(runs: { finishedAt: number; accuracy: number }[], now: number): GoalState[] {
  return GOALS.map((goal) => goalState(goal, runs, now));
}

export function earnedAchievements(stats: Stats): string[] {
  return ACHIEVEMENTS.filter((achievement) => achievement.earned(stats)).map((achievement) => achievement.id);
}
