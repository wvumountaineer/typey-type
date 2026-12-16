// Intent: the approved plan's "12-month inactive deletion by nightly cron" and keystroke logs kept
// 30 days.
import { createScheduledController } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import worker from '../../src/worker';
import { api, CLEAN_LOG, newPlayer, startRun, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();

const playAndGetId = async (nickname: string) => {
  const { cookie } = await newPlayer(nickname);
  const runId = await startRun(cookie);
  await api(`/runs/${runId}/finish`, { cookie, body: { keystrokes: CLEAN_LOG } });
  return cookie.slice('pid='.length);
};

const rowsOf = async (table: string, playerId: string) =>
  (await env.DB.prepare(`SELECT * FROM ${table} WHERE player_id = ?`).bind(playerId).all()).results;

const nightly = (now: number) => worker.scheduled(createScheduledController({ scheduledTime: now }), env);

describe('the nightly clean-up', () => {
  it('deletes a player, and everything of theirs, after 12 months without play', async () => {
    const gone = await playAndGetId('Calm Koala 12');
    const staying = await playAndGetId('Quick Fox 30');
    const now = Date.now();
    const setSeen = (id: string, iso: number) =>
      env.DB.prepare('UPDATE players SET last_seen_at = ? WHERE id = ?').bind(iso, id).run();
    await setSeen(gone, now - 367 * 86_400_000);
    await setSeen(staying, now - 360 * 86_400_000);

    await nightly(now);

    for (const table of ['runs', 'lesson_progress', 'goal_progress', 'achievements']) {
      expect(await rowsOf(table, gone), table).toEqual([]);
      expect(await rowsOf(table, staying), table).not.toEqual([]);
    }
    const left = await env.DB.prepare('SELECT id FROM players').all();
    expect(left.results).toEqual([{ id: staying }]);
  });

  it('forgets the keys of runs older than 30 days and keeps their scores', async () => {
    const player = await playAndGetId('Brave Otter 27');
    const [before] = await rowsOf('runs', player);

    await nightly(Date.now() + 29 * 86_400_000);
    expect((await rowsOf('runs', player))[0]).toEqual(before);

    await nightly(Date.now() + 31 * 86_400_000);
    expect((await rowsOf('runs', player))[0]).toEqual({ ...before, keystrokes: null });
  });
});
