import { and, asc, count, desc, eq, gt, sql } from 'drizzle-orm';
import type { DrizzleD1Database } from 'drizzle-orm/d1';
import type { BoardEntry, OwnRank } from '../shared/api';
import { BOARD_SIZE } from '../shared/boards';
import { leaderboard, players, runs } from './schema';

type Db = DrizzleD1Database;

/**
 * Puts a finishing run on a board. The statement reads the run while it is still unfinished, so it
 * belongs in the finishing batch, before the run is marked finished.
 */
export function enter(db: Db, boardId: string, runId: string, score: number, hidden: boolean, now: number) {
  const insert = db.insert(leaderboard).select(
    db
      .select({
        boardId: sql<string>`${boardId}`.as('board_id'),
        playerId: runs.playerId,
        score: sql<number>`${score}`.as('score'),
        runId: runs.id,
        hidden: sql<boolean>`${hidden ? 1 : 0}`.as('hidden'),
        updatedAt: sql<number>`${now}`.as('updated_at'),
      })
      .from(runs)
      .where(and(eq(runs.id, runId), eq(runs.status, 'started'))),
  );
  if (hidden) return insert;
  return insert.onConflictDoUpdate({
    target: [leaderboard.boardId, leaderboard.playerId],
    targetWhere: sql`${leaderboard.hidden} = 0`,
    set: { score: sql`excluded.score`, runId: sql`excluded.run_id`, updatedAt: sql`excluded.updated_at` },
    // An equal score keeps the earlier entry, which also saves a write.
    setWhere: sql`excluded.score > ${leaderboard.score}`,
  });
}

const visible = (boardId: string) => and(eq(leaderboard.boardId, boardId), eq(leaderboard.hidden, false));

/** Equal scores share a rank and are listed in the order they were reached. */
export async function topEntries(db: Db, boardId: string): Promise<BoardEntry[]> {
  const rows = await db
    .select({ nickname: players.nickname, score: leaderboard.score })
    .from(leaderboard)
    .innerJoin(players, eq(players.id, leaderboard.playerId))
    .where(visible(boardId))
    .orderBy(desc(leaderboard.score), asc(leaderboard.updatedAt))
    .limit(BOARD_SIZE);
  let rank = 0;
  return rows.map((row, index) => {
    if (row.score !== rows[index - 1]?.score) rank = index + 1;
    return { rank, ...row };
  });
}

/** Reads one index row for every player ahead. */
export async function ownRank(db: Db, boardId: string, playerId: string): Promise<OwnRank> {
  const mine = await db
    .select({ score: leaderboard.score })
    .from(leaderboard)
    .where(and(visible(boardId), eq(leaderboard.playerId, playerId)))
    .get();
  if (!mine) return { rank: null, score: null };
  const [ahead] = await db
    .select({ players: count() })
    .from(leaderboard)
    .where(and(visible(boardId), gt(leaderboard.score, mine.score)));
  return { rank: ahead!.players + 1, score: mine.score };
}
