// The SQL behind scripts/moderate.ts. It has no imports so that Node can run it as it stands, and the
// values put into it are checked first because `wrangler d1 execute` takes no parameters.

function checked(value: string, shape: RegExp, what: string): string {
  if (!shape.test(value)) throw new Error(`Not a ${what}: ${value}`);
  return value;
}

const runId = (value: string) => checked(value, /^[0-9a-f]{32}$/, 'run id');
const boardId = (value: string) => checked(value, /^[a-z0-9-]{1,60}$/, 'board id');

export const FLAGGED = `SELECT r.id AS run_id, p.nickname, r.lesson_id, r.wpm, r.accuracy, r.score, r.flags,
  datetime(r.finished_at / 1000, 'unixepoch') AS finished_utc, r.keystrokes IS NOT NULL AS keys_kept
FROM runs r JOIN players p ON p.id = r.player_id
WHERE r.flags IS NOT NULL AND r.review IS NULL
ORDER BY r.finished_at`;

/** Returns a row when the run has a board entry, which `hide` and `restore` cannot say themselves. */
export const find = (run: string) => `SELECT run_id FROM leaderboard WHERE run_id = '${runId(run)}'`;

export const top = (board: string) => `SELECT l.run_id, p.nickname, l.score, l.hidden
FROM leaderboard l JOIN players p ON p.id = l.player_id
WHERE l.board_id = '${boardId(board)}'
ORDER BY l.hidden, l.score DESC, l.updated_at
LIMIT 200`;

export function hide(run: string): string[] {
  const id = runId(run);
  return [
    `UPDATE leaderboard SET hidden = 1 WHERE run_id = '${id}'`,
    `UPDATE runs SET review = 'hidden' WHERE id = '${id}'`,
  ];
}

/** The player keeps one visible entry per board: the better of the restored one and the one showing. */
export function restore(run: string): string[] {
  const id = runId(run);
  const samePlace = 'other.board_id = leaderboard.board_id AND other.player_id = leaderboard.player_id';
  return [
    `DELETE FROM leaderboard WHERE run_id = '${id}' AND hidden = 1 AND EXISTS (SELECT 1 FROM leaderboard other
      WHERE ${samePlace} AND other.hidden = 0 AND other.score >= leaderboard.score)`,
    `DELETE FROM leaderboard WHERE hidden = 0 AND run_id <> '${id}' AND EXISTS (SELECT 1 FROM leaderboard other
      WHERE ${samePlace} AND other.run_id = '${id}')`,
    `UPDATE leaderboard SET hidden = 0 WHERE run_id = '${id}'`,
    `UPDATE runs SET review = 'restored' WHERE id = '${id}' AND (flags IS NOT NULL OR review = 'hidden')`,
  ];
}
