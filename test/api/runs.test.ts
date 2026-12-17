// Intent: the approved plan's "the server replays on finish" and awards stars, goals and badges;
// mastering chapter 1 opens chapter 2; no game round ranks; and play that survives a lost connection
// by resending.
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Me } from '../../src/shared/api';
import { RECORDED } from '../fixtures/game-logs';
import { api, HUMAN, newPlayer, playRound, startRound, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  // Wednesday evening in California, already Thursday in UTC.
  vi.setSystemTime(Date.parse('2026-12-17T02:00:00Z'));
});
afterEach(() => void vi.useRealTimers());

const TODAY = '2026-12-16';
const FIRST = RECORDED['finger-match'];

const chapterOne = [
  FIRST,
  RECORDED['finger-match-2'],
  RECORDED['finger-match-3'],
  RECORDED['finger-match-4'],
  RECORDED['finger-match-5'],
  RECORDED['word-train'],
  RECORDED['word-train-2'],
  RECORDED['word-train-3'],
  RECORDED['word-drops'],
  RECORDED['word-drops-2'],
  RECORDED['word-drops-3'],
  RECORDED['code-lock'],
  RECORDED['code-lock-2'],
  RECORDED['code-lock-3'],
];

const me = async (cookie: string) => (await api<Me>('/me', { cookie })).data.progress;

describe('finishing a round', () => {
  it('scores it on the server and awards its stars, the day and badges', async () => {
    const { cookie } = await newPlayer();

    const answer = await playRound(cookie, FIRST, TODAY);

    expect(answer.data.result).toMatchObject({ stars: 2, accuracy: 0.909, score: 182 });
    const saved = await me(cookie);
    expect(saved).toEqual(answer.data.progress);
    expect(saved).toEqual({
      rounds: [{ roundId: 'c1-finger-match-1', stars: 2, bestScore: 182 }],
      days: [{ day: TODAY, rounds: 1 }],
      achievements: ['first-star'],
    });
  });

  it('keeps a round with no star out of the day’s count', async () => {
    const { cookie } = await newPlayer();
    const failed = RECORDED['memory-flash-failed'];
    for (const round of chapterOne) await playRound(cookie, round, '2026-12-15');
    for (const name of ['pick-a-path', 'pick-a-path-2', 'pick-a-path-3', 'pick-a-path-4', 'pick-a-path-5'] as const) {
      await playRound(cookie, RECORDED[name], '2026-12-17');
    }

    const answer = await playRound(cookie, failed, TODAY);

    expect(answer.data.result.stars).toBe(0);
    expect(answer.data.progress.days.map((entry) => entry.day)).not.toContain(TODAY);
  });

  it('records the server’s date when the browser’s is more than a day off', async () => {
    const { cookie } = await newPlayer();

    const answer = await playRound(cookie, FIRST, '2026-11-01');

    expect(answer.data.progress.days).toEqual([{ day: '2026-12-17', rounds: 1 }]);
  });

  it('counts a run once when its finish is sent twice, together or later', async () => {
    const { cookie } = await newPlayer();
    const { runId } = await startRound(cookie, FIRST);
    const finish = () =>
      api<{ progress: Me['progress'] }>(`/runs/${runId}/finish`, {
        cookie,
        body: { keystrokes: FIRST.keystrokes, day: TODAY },
      });

    await Promise.all([finish(), finish()]);
    const again = await finish();

    expect(again.status).toBe(200);
    expect(again.data.progress.days).toEqual([{ day: TODAY, rounds: 1 }]);
  });

  it('refuses a log that does not finish the round, and leaves the run open', async () => {
    const { cookie } = await newPlayer();
    const { runId } = await startRound(cookie, FIRST);
    const finish = (keystrokes: unknown) => api(`/runs/${runId}/finish`, { cookie, body: { keystrokes } });

    expect((await finish(FIRST.keystrokes.slice(0, 5))).status).toBe(422);
    expect((await finish(FIRST.keystrokes)).status).toBe(200);
  });

  it("refuses another player's run", async () => {
    const owner = await newPlayer();
    const other = await newPlayer('Quick Fox 30');
    const { runId } = await startRound(owner.cookie, FIRST);

    const stolen = await api(`/runs/${runId}/finish`, { cookie: other.cookie, body: { keystrokes: FIRST.keystrokes } });

    expect(stolen.status).toBe(404);
    const row = await env.DB.prepare('SELECT status FROM runs WHERE id = ?').bind(runId).first();
    expect(row).toEqual({ status: 'started' });
  });

  it('picks the seed itself when the browser names none', async () => {
    const { cookie } = await newPlayer();

    const issued = await api<{ runId: string; seed: number }>('/runs', {
      cookie,
      body: { roundId: 'c1-finger-match-1' },
    });

    expect(issued.status).toBe(201);
    const row = await env.DB.prepare('SELECT passage_id FROM runs WHERE id = ?').bind(issued.data.runId).first();
    expect(row).toEqual({ passage_id: String(issued.data.seed) });
  });
});

describe('the path', () => {
  const secondChapter = () => RECORDED['pick-a-path'];

  it('opens chapter 2 once chapter 1 is mastered, with its badges', async () => {
    const { cookie } = await newPlayer();
    for (const round of chapterOne.slice(0, -1)) expect((await playRound(cookie, round, TODAY)).status).toBe(200);
    expect(await startRound(cookie, secondChapter())).toMatchObject({ status: 403, error: 'locked' });

    await playRound(cookie, chapterOne.at(-1)!, TODAY);

    expect((await startRound(cookie, secondChapter())).status).toBe(201);
    expect((await me(cookie)).achievements).toEqual(
      expect.arrayContaining(['home-row-master', 'daily-goal', 'four-games']),
    );
  });

  it('lets a new player into chapter 2 who passes its skip test', async () => {
    const { cookie } = await newPlayer();
    expect((await startRound(cookie, secondChapter())).status).toBe(403);

    for (const name of ['careful-climb', 'careful-climb-2', 'careful-climb-3'] as const) {
      expect((await playRound(cookie, RECORDED[name], TODAY)).status).toBe(200);
    }

    expect((await startRound(cookie, secondChapter())).status).toBe(201);
    expect((await me(cookie)).achievements).toEqual(expect.arrayContaining(['home-row-master', 'top-row-master']));
  });

  it('refuses a round that is not open yet, or does not exist', async () => {
    const { cookie } = await newPlayer();

    expect(await startRound(cookie, RECORDED['word-train'])).toMatchObject({ status: 403, error: 'locked' });
    expect(await startRound(cookie, { ...FIRST, roundId: 'c9-nope-1' })).toMatchObject({ status: 400 });
  });
});

describe('a game round and the leaderboard', () => {
  it('never ranks, even when the browser passes the bot check', async () => {
    const { cookie } = await newPlayer();
    const issued = await api<{ runId: string; token?: string }>('/runs', {
      cookie,
      body: { roundId: FIRST.roundId, seed: FIRST.seed, turnstileToken: HUMAN },
    });
    expect(issued.data.token).toBeUndefined();

    await api(`/runs/${issued.data.runId}/finish`, { cookie, body: { keystrokes: FIRST.keystrokes } });

    const rows = await env.DB.prepare('SELECT count(*) AS n FROM leaderboard').first();
    expect(rows).toEqual({ n: 0 });
  });
});
