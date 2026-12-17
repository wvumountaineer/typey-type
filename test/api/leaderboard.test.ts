// Intent: the task's ranked runs and worldwide leaderboard: server-issued single-use runs, scores
// computed and checked by the server, top 100 cached for 60 seconds, ties, the player's own rank,
// rate limits, and moderation by command.
import { createScheduledController } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BoardEntry, OwnRank } from '../../src/shared/api';
import type { Keystroke } from '../../src/shared/typing';
import worker from '../../src/worker';
import { FLAGGED, hide, restore } from '../../src/worker/moderation';
import { SCRIPTED_120_MS, SCRIPTED_5_MS } from '../fixtures/scripted-logs';
import { lendTrials } from '../fixtures/trial-passages';
import { UNEVEN_LOGS } from '../fixtures/uneven-logs';
import { api, HUMAN, newPlayer, useDatabaseAndTurnstile } from './helpers';

useDatabaseAndTurnstile();
lendTrials();

const HOME = UNEVEN_LOGS['home-row-1']!;
/** The same keys with every time stretched: slower typing with the same rhythm. */
const slower = (log: Keystroke[], by: number) => log.map(([key, at]): Keystroke => [key, Math.round(at * by)]);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  await env.DB.prepare('DELETE FROM leaderboard').run();
  await forgetCachedBoard();
});
afterEach(() => void vi.useRealTimers());

const forgetCachedBoard = () => caches.default.delete('https://typey-type.com/api/leaderboard/all-time');

const wait = (ms: number) => vi.setSystemTime(Date.now() + ms);

async function board(query = '') {
  return (await api<{ entries: BoardEntry[] }>(`/leaderboard/all-time${query}`)).data.entries;
}
async function freshBoard() {
  await forgetCachedBoard();
  return board();
}
const ownRank = async (cookie: string) => (await api<OwnRank>('/leaderboard/all-time/me', { cookie })).data;

/** `passage` picks which of the lesson's two passages the server gives out. */
async function issue(cookie: string, lessonId = 'home-row', passage: 0 | 1 = 0, turnstileToken = HUMAN) {
  const random = vi.spyOn(Math, 'random').mockReturnValue(passage / 2);
  const answer = await api<{ runId: string; token?: string }>('/runs', { cookie, body: { lessonId, turnstileToken } });
  random.mockRestore();
  return answer.data;
}

const finish = (cookie: string, run: { runId: string; token?: string }, keystrokes: Keystroke[]) =>
  api(`/runs/${run.runId}/finish`, { cookie, body: { keystrokes, token: run.token } });

/** Issues a run, lets as long pass on the server as the log took to type, and sends it. */
async function play(cookie: string, log = HOME, lessonId = 'home-row', passage: 0 | 1 = 0) {
  const run = await issue(cookie, lessonId, passage);
  wait(log.at(-1)![1] + 1000);
  return { run, answer: await finish(cookie, run, log) };
}

const flagsOf = async (runId: string) =>
  (await env.DB.prepare('SELECT flags FROM runs WHERE id = ?').bind(runId).first<{ flags: string | null }>())!.flags;

describe('a ranked run', () => {
  it.each([
    ['home-row-1', 'home-row', 0],
    ['top-row-2', 'top-row', 1],
    ['sentences-1', 'sentences', 0],
    ['sentences-2', 'sentences', 1],
  ] as const)('puts unevenly paced typing of %s on the board', async (passageId, lessonId, passage) => {
    const { cookie } = await newPlayer();

    const { run, answer } = await play(cookie, UNEVEN_LOGS[passageId]!, lessonId, passage);

    expect(answer.status).toBe(200);
    expect(await flagsOf(run.runId)).toBeNull();
    const { score } = answer.data.result as { score: number };
    expect(await freshBoard()).toEqual([{ rank: 1, nickname: 'Brave Otter 27', score }]);
  });

  it.each([
    ['a constant-rhythm script', SCRIPTED_120_MS, 'rhythm'],
    ['an impossible speed', SCRIPTED_5_MS, 'speed,key-gap'],
  ])('keeps %s off the board, awaiting review', async (_name, log, flags) => {
    const { cookie } = await newPlayer();

    const { run, answer } = await play(cookie, log);

    expect(answer.status).toBe(200);
    expect(await flagsOf(run.runId)).toBe(flags);
    expect(await freshBoard()).toEqual([]);
    expect(await ownRank(cookie)).toEqual({ rank: null, score: null });
  });

  it('refuses a log that took longer to type than the server has been waiting', async () => {
    const { cookie } = await newPlayer();
    const run = await issue(cookie);
    wait(HOME.at(-1)![1] - 1000);

    const early = await finish(cookie, run, HOME);

    expect([early.status, early.data]).toEqual([422, { error: 'log-too-long' }]);
    expect(await freshBoard()).toEqual([]);
  });

  it('refuses a token used a second time, whatever log comes with it', async () => {
    const { cookie } = await newPlayer();
    const { run } = await play(cookie, slower(HOME, 2));
    const before = await freshBoard();

    const again = await finish(cookie, run, HOME);

    expect([again.status, again.data]).toEqual([409, { error: 'run-used' }]);
    expect(await freshBoard()).toEqual(before);
  });

  it('counts one of two finishes arriving together', async () => {
    const { cookie } = await newPlayer();
    const run = await issue(cookie);
    wait(HOME.at(-1)![1] + 1000);

    const answers = await Promise.all([finish(cookie, run, HOME), finish(cookie, run, HOME)]);

    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
    expect(await freshBoard()).toHaveLength(1);
  });

  it("refuses another run's token", async () => {
    const { cookie } = await newPlayer();
    const first = await issue(cookie);
    const second = await issue(cookie);
    wait(HOME.at(-1)![1] + 1000);

    const swapped = await finish(cookie, { runId: second.runId, token: first.token }, HOME);

    expect([swapped.status, swapped.data]).toEqual([403, { error: 'bad-run-token' }]);
    expect(await freshBoard()).toEqual([]);
  });

  it('is not issued without the bot check, or for a passage the browser chose', async () => {
    const { cookie } = await newPlayer();
    const bot = await issue(cookie, 'home-row', 0, 'bot');
    const chosen = await api<{ runId: string; token?: string }>('/runs', {
      cookie,
      body: { lessonId: 'home-row', passageId: 'home-row-1', turnstileToken: HUMAN },
    });
    wait(HOME.at(-1)![1] + 1000);

    for (const run of [bot, chosen.data]) {
      expect(run.token).toBeUndefined();
      expect((await finish(cookie, run, HOME)).status).toBe(200);
    }
    expect(await freshBoard()).toEqual([]);
  });
});

describe('the board', () => {
  it("keeps a player's best, shares a rank between ties and tells a player their own", async () => {
    const first = await newPlayer('Calm Koala 12');
    const second = await newPlayer('Quick Fox 30');
    const third = await newPlayer('Brave Otter 27');
    await play(first.cookie);
    await play(second.cookie);
    await play(third.cookie, slower(HOME, 3));
    await play(third.cookie, slower(HOME, 2));
    await play(third.cookie, slower(HOME, 4));

    const entries = await freshBoard();

    expect(entries.map(({ rank, nickname }) => [rank, nickname])).toEqual([
      [1, 'Calm Koala 12'],
      [1, 'Quick Fox 30'],
      [3, 'Brave Otter 27'],
    ]);
    expect(entries[0]!.score).toBe(entries[1]!.score);
    // Half the speed of the others, the best of this player's three runs.
    expect(entries[2]!.score).toBeGreaterThanOrEqual(Math.floor(entries[0]!.score / 2));
    expect(entries[2]!.score).toBeLessThanOrEqual(Math.ceil(entries[0]!.score / 2));
    expect(await ownRank(second.cookie)).toEqual({ rank: 1, score: entries[1]!.score });
    expect(await ownRank(third.cookie)).toEqual({ rank: 3, score: entries[2]!.score });
  });

  it('lists 100 entries and still ranks the player below them', async () => {
    const { cookie } = await newPlayer();
    await play(cookie, slower(HOME, 4));
    const ahead = Array.from({ length: 100 }, (_, index) => `ahead-${index}`);
    await env.DB.batch(
      ahead.flatMap((id) => [
        env.DB.prepare('INSERT INTO players VALUES (?, ?, ?, ?, ?)').bind(id, 'Calm Koala 12', id, 0, Date.now()),
        env.DB.prepare("INSERT INTO leaderboard VALUES ('all-time', ?, 100000, ?, 0, 0)").bind(id, id),
      ]),
    );

    expect(await freshBoard()).toHaveLength(100);
    expect((await ownRank(cookie)).rank).toBe(101);
  });

  it('is served from the edge cache for 60 seconds, query strings included', async () => {
    const empty = await api('/leaderboard/all-time');
    expect(empty.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60');

    await play((await newPlayer()).cookie);

    expect(await board()).toEqual([]);
    expect(await board('?again')).toEqual([]);
    expect(await freshBoard()).toHaveLength(1);
  });

  it('tells browsers to ask again even when the stored copy carries the zone browser cache time', async () => {
    // Intent: reviewer finding leaderboard-browser-cache; the live edge stamped max-age=14400 on a hit.
    const stored = Response.json({ entries: [] }, { headers: { 'Cache-Control': 'public, max-age=14400, s-maxage=60' } });
    await caches.default.put('https://typey-type.com/api/leaderboard/all-time', stored);

    const hit = await api('/leaderboard/all-time');
    expect(hit.headers.get('cache-control')).toBe('public, max-age=0, s-maxage=60');
  });

  it('has no board by another name, and ranks nobody who is not signed in', async () => {
    expect((await api('/leaderboard/nope')).status).toBe(404);
    expect((await api('/leaderboard/all-time/me')).status).toBe(401);
  });

  it('forgets a player the nightly clean-up deletes', async () => {
    await play((await newPlayer()).cookie);

    wait(400 * 86_400_000);
    await worker.scheduled(createScheduledController({ scheduledTime: Date.now() }), env);

    expect(await freshBoard()).toEqual([]);
  });
});

describe('rate limits', () => {
  it('stops one player after 20 run starts a minute, without stopping others', async () => {
    const eager = await newPlayer();
    const other = await newPlayer();
    const start = async (cookie: string) =>
      (await api('/runs', { cookie, body: { lessonId: 'home-row' } })).status;

    const statuses = [];
    for (let attempt = 0; attempt < 21; attempt++) statuses.push(await start(eager.cookie));

    expect(statuses).toEqual([...Array<number>(20).fill(201), 429]);
    expect(await start(other.cookie)).toBe(201);
  });

  it('stops one player after 20 finishes a minute', async () => {
    const { cookie } = await newPlayer();
    const run = await issue(cookie);

    const statuses = [];
    for (let attempt = 0; attempt < 21; attempt++) statuses.push((await finish(cookie, run, [])).status);

    expect(statuses).toEqual([...Array<number>(20).fill(422), 429]);
  });

  it('stops one address after 300 requests a minute, without stopping others', async () => {
    const read = async (ip: string) => (await api('/leaderboard/all-time', { ip })).status;

    const statuses = [];
    for (let attempt = 0; attempt < 301; attempt++) statuses.push(await read('busy'));

    expect(statuses).toEqual([...Array<number>(300).fill(200), 429]);
    expect(await read('quiet')).toBe(200);
  });
});

describe('moderation', () => {
  const run = async (statements: string[]) => env.DB.batch(statements.map((sql) => env.DB.prepare(sql)));
  const flagged = async () =>
    (await env.DB.prepare(FLAGGED).all<{ run_id: string; flags: string }>()).results.map((row) => row.run_id);

  it('lists a flagged run, restores it to the board and hides it again', async () => {
    const { cookie } = await newPlayer();
    const { run: scripted } = await play(cookie, SCRIPTED_120_MS);
    expect(await flagged()).toContain(scripted.runId);

    await run(restore(scripted.runId));

    expect(await flagged()).not.toContain(scripted.runId);
    expect(await freshBoard()).toHaveLength(1);

    await run(hide(scripted.runId));

    expect(await freshBoard()).toEqual([]);
    expect(await flagged()).not.toContain(scripted.runId);
  });

  it("shows the better of a restored run and the player's clean one", async () => {
    const { cookie } = await newPlayer();
    await play(cookie, slower(HOME, 8));
    const [clean] = await freshBoard();
    const { run: scripted, answer } = await play(cookie, SCRIPTED_120_MS);
    const { score } = answer.data.result as { score: number };
    expect(score).toBeGreaterThan(clean!.score);

    await run(restore(scripted.runId));

    expect((await freshBoard()).map((entry) => entry.score)).toEqual([score]);
  });

  it('leaves a higher clean entry standing when a lower run is restored', async () => {
    const { cookie } = await newPlayer();
    await play(cookie);
    const before = await freshBoard();
    const { run: scripted } = await play(cookie, slower(SCRIPTED_120_MS, 20));

    await run(restore(scripted.runId));

    expect(await freshBoard()).toEqual(before);
  });

  it('takes nothing but a run id into its SQL', () => {
    expect(() => hide("x' OR '1'='1")).toThrow('Not a run id');
    expect(() => restore('')).toThrow('Not a run id');
  });
});
