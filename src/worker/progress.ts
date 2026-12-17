import { and, eq, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type { Progress } from '../shared/api';
import { earnedBadges, goalStates, periodKey, periodStart, type DayCount } from '../shared/awards';
import { findRound } from '../shared/definitions';
import type { RoundProgress } from '../shared/path';
import { achievements, goalProgress, lessonProgress, runs } from './schema';

type Db = DrizzleD1Database;

export async function readRounds(db: Db, playerId: string): Promise<RoundProgress[]> {
  const rows = await db.select().from(lessonProgress).where(eq(lessonProgress.playerId, playerId));
  return rows
    .filter((row) => findRound(row.lessonId))
    .map((row) => ({ roundId: row.lessonId, bestScore: row.bestScore, stars: row.stars }));
}

const finishedBy = (playerId: string) => and(eq(runs.playerId, playerId), eq(runs.status, 'finished'));

/** Round ids start with 'c' and a chapter number; a Speed Trial run is not a round and counts for no goal. */
const roundRun = sql`${runs.lessonId} glob 'c[0-9]*'`;
const finishedRounds = (playerId: string) => and(finishedBy(playerId), roundRun);

/** Every day the player has won a round on, with how many. */
async function wonDays(db: Db, playerId: string): Promise<DayCount[]> {
  const rows = await db
    .select({ day: runs.day, rounds: sql<number>`count(*)` })
    .from(runs)
    .where(and(finishedRounds(playerId), sql`${runs.stars} > 0 and ${runs.day} is not null`))
    .groupBy(runs.day)
    .orderBy(runs.day);
  return rows.map((row) => ({ day: row.day!, rounds: row.rounds }));
}

export async function readProgress(db: Db, playerId: string, now: number): Promise<Progress> {
  const earned = await db
    .select({ id: achievements.achievementId })
    .from(achievements)
    .where(eq(achievements.playerId, playerId));
  // The player's date can be a day from the server's, so their week can have started a day earlier.
  const since = periodKey('day', periodStart('week', now - 86_400_000));
  return {
    rounds: await readRounds(db, playerId),
    days: (await wonDays(db, playerId)).filter((entry) => entry.day >= since),
    achievements: earned.map((row) => row.id),
  };
}

/**
 * Recomputes goals and badges from the finished runs. Running it again for the same run changes
 * nothing, which is what lets a browser safely resend a finish whose answer it never received.
 */
export async function award(db: Db, playerId: string, runId: string, now: number): Promise<void> {
  const [totals] = await db
    .select({ finished: sql<number>`count(*)`, bestAccuracy: sql<number>`max(${runs.accuracy})` })
    .from(runs)
    .where(finishedRounds(playerId));
  const trials = await db
    .select({ finished: sql<number>`count(*)` })
    .from(runs)
    .where(and(finishedBy(playerId), sql`not ${roundRun}`));
  // A run held off the boards as scripted counts only once a moderator restores it.
  const [best] = await db
    .select({ wpm: sql<number>`coalesce(max(${runs.wpm}), 0)` })
    .from(runs)
    .where(
      and(
        finishedBy(playerId),
        eq(runs.ranked, true),
        sql`(${runs.review} = 'restored' or (${runs.review} is null and ${runs.flags} is null))`,
      ),
    );
  const perRound = await db
    .select({ id: runs.lessonId, days: sql<number>`count(distinct ${runs.day})` })
    .from(runs)
    .where(finishedRounds(playerId))
    .groupBy(runs.lessonId);
  const days = await wonDays(db, playerId);

  const run = await db.select({ day: runs.day }).from(runs).where(eq(runs.id, runId)).get();
  for (const goal of run?.day ? goalStates(days, run.day) : []) {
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

  const badges = earnedBadges({
    ...totals!,
    rounds: await readRounds(db, playerId),
    days,
    played: perRound.map((row) => row.id),
    cameBack: perRound.some((row) => findRound(row.id) && row.days > 1),
    trialRun: trials[0]!.finished > 0,
    bestRankedWpm: best!.wpm,
  });
  for (const achievementId of badges) {
    await db.insert(achievements).values({ playerId, achievementId, runId, earnedAt: now }).onConflictDoNothing();
  }
}
