// Intent: the approved plan's "the server awards levels (lesson completion, best score), goals and
// achievements from completed runs", and play that survives a lost connection by resending.
import { env } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';
import type { Me } from '../../src/shared/api';
import { api, CLEAN_LOG, newPlayer, startRun, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();

const finish = (cookie: string, runId: string, keystrokes: unknown = CLEAN_LOG) =>
  api<{ result: unknown; progress: Me['progress'] }>(`/runs/${runId}/finish`, { cookie, body: { keystrokes } });

const goalsOf = (progress: Me['progress']) => progress.goals.map(({ goalId, progress }) => [goalId, progress]);

describe('finishing a run', () => {
  it('scores it on the server and awards the lesson, goals and badges', async () => {
    const { cookie } = await newPlayer();

    const answer = await finish(cookie, await startRun(cookie));

    expect(answer.data.result).toEqual({ wpm: 62.4, accuracy: 1, score: 624 });
    const saved = (await api<Me>('/me', { cookie })).data.progress;
    expect(saved).toEqual(answer.data.progress);
    expect(saved.lessons).toEqual([{ lessonId: 'home-row', bestScore: 624, stars: 3, completed: true }]);
    expect(goalsOf(saved)).toEqual([
      ['daily-3-runs', 1],
      ['daily-careful', 1],
      ['weekly-10-runs', 1],
    ]);
    expect(saved.achievements.sort()).toEqual(['first-run', 'no-mistakes', 'twenty-wpm']);
  });

  it('keeps the best score and stars when a later run is worse', async () => {
    const { cookie } = await newPlayer();
    await finish(cookie, await startRun(cookie));
    const slow = CLEAN_LOG.map(([key, at]) => [key, at * 4]);

    const answer = await finish(cookie, await startRun(cookie), [['x', 0], ...slow]);

    expect(answer.data.progress.lessons).toEqual([
      { lessonId: 'home-row', bestScore: 624, stars: 3, completed: true },
    ]);
  });

  it('counts a run once when its finish is sent twice, together or later', async () => {
    const { cookie } = await newPlayer();
    const runId = await startRun(cookie);

    await Promise.all([finish(cookie, runId), finish(cookie, runId)]);
    const again = await finish(cookie, runId);

    expect(again.status).toBe(200);
    expect(goalsOf(again.data.progress)[0]).toEqual(['daily-3-runs', 1]);
  });

  it('refuses a log that does not finish the passage, and leaves the run open', async () => {
    const { cookie } = await newPlayer();
    const runId = await startRun(cookie);

    expect((await finish(cookie, runId, CLEAN_LOG.slice(0, 5))).status).toBe(422);
    expect((await finish(cookie, runId)).status).toBe(200);
  });

  it("refuses another player's run", async () => {
    const owner = await newPlayer();
    const other = await newPlayer('Quick Fox 30');
    const runId = await startRun(owner.cookie);

    expect((await finish(other.cookie, runId)).status).toBe(404);
    const row = await env.DB.prepare('SELECT status FROM runs WHERE id = ?').bind(runId).first();
    expect(row).toEqual({ status: 'started' });
  });
});
