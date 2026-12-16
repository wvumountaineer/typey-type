import { index, integer, primaryKey, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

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
