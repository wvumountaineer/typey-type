import { and, eq, gte, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type { Progress } from '../shared/api';
import { earnedAchievements, goalStates, periodStart } from '../shared/awards';
import { achievements, goalProgress, lessonProgress, runs } from './schema';

type Db = DrizzleD1Database;

async function recentRuns(db: Db, playerId: string, now: number) {
  const rows = await db
    .select({ finishedAt: runs.finishedAt, accuracy: runs.accuracy })
    .from(runs)
    .where(and(eq(runs.playerId, playerId), eq(runs.status, 'finished'), gte(runs.finishedAt, periodStart('week', now))));
  return rows.map((row) => ({ finishedAt: row.finishedAt!, accuracy: row.accuracy! }));
}

export async function readProgress(db: Db, playerId: string, now: number): Promise<Progress> {
  const lessons = await db.select().from(lessonProgress).where(eq(lessonProgress.playerId, playerId));
  const earned = await db
    .select({ id: achievements.achievementId })
    .from(achievements)
    .where(eq(achievements.playerId, playerId));
  return {
    lessons: lessons.map((row) => ({
      lessonId: row.lessonId,
      bestScore: row.bestScore,
      stars: row.stars,
      completed: row.completedAt !== null,
    })),
    goals: goalStates(await recentRuns(db, playerId, now), now),
    achievements: earned.map((row) => row.id),
  };
}

/**
 * Recomputes goals and achievements from the finished runs. Running it again for the same run changes
 * nothing, which is what lets a browser safely resend a finish whose answer it never received.
 */
export async function award(db: Db, playerId: string, runId: string, now: number): Promise<void> {
  const [totals] = await db
    .select({
      runs: sql<number>`count(*)`,
      bestWpm: sql<number>`max(${runs.wpm})`,
      bestAccuracy: sql<number>`max(${runs.accuracy})`,
    })
    .from(runs)
    .where(and(eq(runs.playerId, playerId), eq(runs.status, 'finished')));
  const completed = await db
    .select({ lessonId: lessonProgress.lessonId })
    .from(lessonProgress)
    .where(and(eq(lessonProgress.playerId, playerId), sql`${lessonProgress.completedAt} is not null`));

  for (const goal of goalStates(await recentRuns(db, playerId, now), now)) {
    if (goal.progress === 0) continue;
    const completedAt = goal.progress >= goal.target ? now : null;
    await db
      .insert(goalProgress)
      .values({ playerId, ...goal, completedAt })
      .onConflictDoUpdate({
        target: [goalProgress.playerId, goalProgress.goalId, goalProgress.periodKey],
        set: { progress: goal.progress, completedAt: sql`coalesce(${goalProgress.completedAt}, ${completedAt})` },
        setWhere: sql`${goalProgress.progress} <> ${goal.progress}`,
      });
  }

  const ids = earnedAchievements({ ...totals!, lessonsCompleted: completed.length });
  for (const achievementId of ids) {
    await db.insert(achievements).values({ playerId, achievementId, runId, earnedAt: now }).onConflictDoNothing();
  }
}
