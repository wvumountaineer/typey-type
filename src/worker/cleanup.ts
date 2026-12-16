import { and, isNotNull, lt, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { INACTIVE_MONTHS, KEYSTROKE_DAYS } from '../shared/site';
import { players, runs } from './schema';

/** The retention promises in the privacy notice. A player's other rows go with them by cascade. */
export async function cleanUp(d1: D1Database, now: number): Promise<void> {
  const db = drizzle(d1);
  const inactiveBefore = new Date(now);
  inactiveBefore.setUTCMonth(inactiveBefore.getUTCMonth() - INACTIVE_MONTHS);
  const oldRuns = now - KEYSTROKE_DAYS * 86_400_000;

  await db.delete(players).where(lt(players.lastSeenAt, inactiveBefore.getTime()));
  await db
    .update(runs)
    .set({ keystrokes: null })
    .where(and(lt(runs.startedAt, oldRuns), isNotNull(runs.keystrokes)));
  await db.delete(runs).where(and(lt(runs.startedAt, oldRuns), sql`${runs.status} = 'started'`));
}
