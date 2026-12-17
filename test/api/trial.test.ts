// Intent: the approved plan's Speed Trial: it opens once chapter 3 is mastered, ranks only runs with 90% or
// more of their keys right, on a weekly and an all-time board, scored as words a minute × accuracy × 10,
// and counts for no goal or round.
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BoardEntry, Me } from '../../src/shared/api';
import { periodKey } from '../../src/shared/awards';
import { TRIALS } from '../../src/shared/definitions';
import { typedLog } from '../fixtures/trial-logs';
import { api, HUMAN, newPlayer, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await env.DB.prepare('DELETE FROM leaderboard').run();
  await caches.default.delete('https://typey-type.com/api/leaderboard/all-time');
  await caches.default.delete(`https://typey-type.com/api/leaderboard/${periodKey('week', Date.now())}`);
});
afterEach(() => void vi.useRealTimers());

/** Chapter 3's skip test: 2 stars in every round of its last game. */
async function masterChapter3(cookie: string) {
  // The cookie is `pid=<player id>`.
  const playerId = cookie.split('=')[1]!;
  for (const level of [1, 2, 3]) {
    await env.DB.prepare('INSERT INTO lesson_progress VALUES (?, ?, 100, 2, 1)')
      .bind(playerId, `c3-code-lock-${level}`)
      .run();
  }
}

const start = (cookie: string) =>
  api<{ runId: string; passageId: string; token?: string; error?: string }>('/runs', {
    cookie,
    body: { lessonId: 'speed-trial', turnstileToken: HUMAN },
  });

const textOf = (passageId: string) => TRIALS[0]!.passages.find((passage) => passage.id === passageId)!.text;

async function typeTrial(cookie: string, slips: number, stretch = 1, ranked = true) {
  const run = ranked
    ? (await start(cookie)).data
    : (await api<{ runId: string; passageId: string }>('/runs', { cookie, body: { lessonId: 'speed-trial' } })).data;
  const log = typedLog(textOf(run.passageId), slips, stretch);
  vi.setSystemTime(Date.now() + log.at(-1)![1] + 1000);
  const answer = await api<{ result: { score: number; accuracy: number }; progress: Me['progress'] }>(
    `/runs/${run.runId}/finish`,
    { cookie, body: { keystrokes: log, token: (run as { token?: string }).token, day: periodKey('day', Date.now()) } },
  );
  return { log, answer, text: textOf(run.passageId) };
}

const boardOf = async (id: string) => (await api<{ entries: BoardEntry[] }>(`/leaderboard/${id}`)).data.entries;
const weekly = () => `${periodKey('week', Date.now())}`;

describe('the Speed Trial', () => {
  it('stays shut until chapter 3 is mastered', async () => {
    const { cookie } = await newPlayer();

    const shut = await start(cookie);
    expect([shut.status, shut.data]).toEqual([403, { error: 'locked' }]);

    await masterChapter3(cookie);
    const open = await start(cookie);
    expect(open.status).toBe(201);
    expect(open.data.token).toMatch(/^[0-9a-f]{64}$/);
  });

  it('hands out lowercase passages of about 200 characters', () => {
    for (const { text } of TRIALS[0]!.passages) {
      expect(text).toMatch(/^[a-z ]+$/);
      expect(text.length).toBeGreaterThanOrEqual(180);
      expect(text.length).toBeLessThanOrEqual(215);
    }
  });

  it('ranks an accurate run on the weekly and all-time boards with words a minute × accuracy × 10', async () => {
    const { cookie } = await newPlayer();
    await masterChapter3(cookie);

    const { log, answer, text } = await typeTrial(cookie, 5);

    expect(answer.status).toBe(200);
    const right = text.length;
    const seconds = (log.at(-1)![1] - log[0]![1]) / 1000;
    const wpm = Math.round((right / 5 / (seconds / 60)) * 10) / 10;
    const accuracy = Math.round((right / (right + 5)) * 1000) / 1000;
    const score = Math.round(wpm * accuracy * 10);
    expect(answer.data.result.score).toBe(score);
    expect(await boardOf('all-time')).toEqual([{ rank: 1, nickname: 'Brave Otter 27', score }]);
    expect(await boardOf(weekly())).toEqual([{ rank: 1, nickname: 'Brave Otter 27', score }]);
  });

  it('keeps a run below 90% of keys right off both boards, but still finishes it', async () => {
    const { cookie } = await newPlayer();
    await masterChapter3(cookie);

    const { answer } = await typeTrial(cookie, 30);

    expect(answer.status).toBe(200);
    expect(answer.data.result.accuracy).toBeLessThan(0.9);
    expect(await boardOf('all-time')).toEqual([]);
    expect(await boardOf(weekly())).toEqual([]);
  });

  it('counts for no daily goal or round badge, and earns its own', async () => {
    const { cookie } = await newPlayer();
    await masterChapter3(cookie);

    // A perfect run would earn the round badge for no mistakes if trials counted as rounds.
    const { answer } = await typeTrial(cookie, 0);

    expect(answer.data.progress.days).toEqual([]);
    expect(answer.data.progress.achievements).toContain('speed-trial');
    expect(answer.data.progress.achievements).not.toContain('clean-round');
  });

  // The plan's Skill badges: 6 speed ranks, 10 to 40 words a minute, at 90% or more of keys right.
  const ranks = (answer: { data: { progress: Me['progress'] } }) =>
    answer.data.progress.achievements.filter((id) => id.startsWith('speed-rank')).sort();

  it('gives every speed rank to a ranked run of about 60 words a minute', async () => {
    const { cookie } = await newPlayer();
    await masterChapter3(cookie);

    const { answer } = await typeTrial(cookie, 5);

    expect(ranks(answer)).toEqual(['speed-rank-10', 'speed-rank-16', 'speed-rank-22', 'speed-rank-28', 'speed-rank-34', 'speed-rank-40']);
  });

  it('gives only the first rank to a ranked run of about 12 words a minute', async () => {
    const { cookie } = await newPlayer();
    await masterChapter3(cookie);

    const { answer } = await typeTrial(cookie, 5, 5);

    expect(ranks(answer)).toEqual(['speed-rank-10']);
  });

  it.each([
    ['a fast run below 90% accuracy', 30, true],
    ['a fast run the server did not sign', 5, false],
  ])('gives no speed rank for %s', async (_name, slips, ranked) => {
    const { cookie } = await newPlayer();
    await masterChapter3(cookie);

    const { answer } = await typeTrial(cookie, slips, 1, ranked);

    expect(answer.status).toBe(200);
    expect(ranks(answer)).toEqual([]);
  });
});
