import { sql } from 'drizzle-orm';
import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const players = sqliteTable(
  'players',
  {
    id: text('id').primaryKey(),
    nickname: text('nickname').notNull(),
    saveCodeHash: text('save_code_hash').notNull().unique(),
    createdAt: integer('created_at').notNull(),
    lastSeenAt: integer('last_seen_at').notNull(),
  },
  (table) => [index('players_last_seen').on(table.lastSeenAt)],
);

const playerId = () =>
  text('player_id')
    .notNull()
    .references(() => players.id, { onDelete: 'cascade' });

/** A game round keeps its round id in `lesson_id` and its seed in `passage_id`; a trial uses both as named. */
export const runs = sqliteTable(
  'runs',
  {
    id: text('id').primaryKey(),
    playerId: playerId(),
    lessonId: text('lesson_id').notNull(),
    passageId: text('passage_id').notNull(),
    startedAt: integer('started_at').notNull(),
    finishedAt: integer('finished_at'),
    status: text('status', { enum: ['started', 'finished'] }).notNull(),
    wpm: real('wpm'),
    accuracy: real('accuracy'),
    score: integer('score'),
    keystrokes: text('keystrokes'),
    stars: integer('stars'),
    /** The player's own date, which goals count in. */
    day: text('day'),
    /** Why a ranked run looks scripted, comma-separated; null when nothing does. */
    flags: text('flags'),
    /** A Speed Trial run that went on the boards: signed by the server and at 90% accuracy. */
    ranked: integer('ranked', { mode: 'boolean' }).notNull().default(false),
    /** A moderator's decision, if one was made. */
    review: text('review', { enum: ['hidden', 'restored'] }),
  },
  (table) => [
    index('runs_player_finished').on(table.playerId, table.status, table.finishedAt),
    index('runs_started').on(table.startedAt),
  ],
);

export const lessonProgress = sqliteTable(
  'lesson_progress',
  {
    playerId: playerId(),
    lessonId: text('lesson_id').notNull(),
    bestScore: integer('best_score').notNull(),
    stars: integer('stars').notNull(),
    completedAt: integer('completed_at'),
  },
  (table) => [primaryKey({ columns: [table.playerId, table.lessonId] })],
);

export const goalProgress = sqliteTable(
  'goal_progress',
  {
    playerId: playerId(),
    goalId: text('goal_id').notNull(),
    periodKey: text('period_key').notNull(),
    progress: integer('progress').notNull(),
    target: integer('target').notNull(),
    completedAt: integer('completed_at'),
  },
  (table) => [primaryKey({ columns: [table.playerId, table.goalId, table.periodKey] })],
);

export const achievements = sqliteTable(
  'achievements',
  {
    playerId: playerId(),
    achievementId: text('achievement_id').notNull(),
    runId: text('run_id').notNull(),
    earnedAt: integer('earned_at').notNull(),
  },
  (table) => [primaryKey({ columns: [table.playerId, table.achievementId] })],
);

/**
 * A player has at most one visible entry on a board, their best. Hidden entries (suspicious runs
 * awaiting review, or ones a moderator hid) sit beside it without displacing it.
 */
export const leaderboard = sqliteTable(
  'leaderboard',
  {
    boardId: text('board_id').notNull(),
    playerId: playerId(),
    score: integer('score').notNull(),
    runId: text('run_id').notNull(),
    hidden: integer('hidden', { mode: 'boolean' }).notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.boardId, table.runId] }),
    uniqueIndex('leaderboard_visible')
      .on(table.boardId, table.playerId)
      .where(sql`${table.hidden} = 0`),
    index('leaderboard_rank').on(table.boardId, table.hidden, table.score),
    index('leaderboard_player').on(table.playerId),
  ],
);
