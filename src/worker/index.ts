import { and, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { acceptedDay } from '../shared/awards';
import { boardsFor, isBoardId } from '../shared/boards';
import { findRound, findTrial, RANK_ACCURACY } from '../shared/definitions';
import { starsFor } from '../shared/games/core';
import { isSeed, randomSeed, replayRound } from '../shared/games';
import { isNickname, normalizeSaveCode, randomSaveCode } from '../shared/names';
import { isRoundOpen, isTrialOpen } from '../shared/path';
import { isKeystrokeLog, replay, type Keystroke } from '../shared/typing';
import { outlastsServer, suspicions } from './checks';
import { cleanUp } from './cleanup';
import type { Env } from './env';
import { enter, ownRank, topEntries } from './leaderboard';
import { award, readProgress, readRounds } from './progress';
import { isRunToken, signRun } from './run-token';
import { lessonProgress, players, runs } from './schema';
import { passesTurnstile } from './turnstile';

type App = { Bindings: Env; Variables: { player: typeof players.$inferSelect } };

const COOKIE = 'pid';

/** 128 random bits. The player id doubles as the sign-in secret, so it must be unguessable. */
function newId(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

async function hashCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(code));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function signIn(c: Context<App>, playerId: string) {
  setCookie(c, COOKIE, playerId, {
    path: '/',
    httpOnly: true,
    secure: true,
    sameSite: 'Lax',
    maxAge: 365 * 86_400,
  });
}

async function readBody(c: Context<App>): Promise<Record<string, unknown>> {
  // Requiring JSON keeps other sites' plain HTML forms from posting here.
  if (!c.req.header('content-type')?.startsWith('application/json')) return {};
  const body: unknown = await c.req.json().catch(() => null);
  return typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};
}

const signedIn = createMiddleware<App>(async (c, next) => {
  const id = getCookie(c, COOKIE);
  const db = drizzle(c.env.DB);
  const player = id ? await db.select().from(players).where(eq(players.id, id)).get() : undefined;
  if (!player) return c.json({ error: 'not-signed-in' }, 401);
  // Once a day is enough for a 12-month retention rule and saves database writes.
  const now = Date.now();
  if (now - player.lastSeenAt > 86_400_000) {
    await db.update(players).set({ lastSeenAt: now }).where(eq(players.id, player.id));
    signIn(c, player.id);
  }
  c.set('player', player);
  await next();
});

const tooMany = (c: Context<App>) => c.json({ error: 'too-many-tries' }, 429);

/** The address is only the limiter's counting key; it is never stored or logged. */
const addressKey = (c: Context<App>) => c.req.header('cf-connecting-ip') ?? 'local';

const addressLimit = createMiddleware<App>(async (c, next) => {
  const { success } = await c.env.ADDRESS_LIMITER.limit({ key: addressKey(c) });
  if (!success) return tooMany(c);
  await next();
});

/** Counted apart for each action, so reading the board never uses up a player's runs. */
const playerLimit = (action: string) =>
  createMiddleware<App>(async (c, next) => {
    const { success } = await c.env.PLAYER_LIMITER.limit({ key: `${action}:${c.get('player').id}` });
    if (!success) return tooMany(c);
    await next();
  });

const app = new Hono<App>().basePath('/api');

app.use(bodyLimit({ maxSize: 64 * 1024 }));
app.use(async (c, next) => {
  await next();
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'no-store');
});

app.get('/health', async (c) => {
  await c.env.DB.prepare('SELECT 1 FROM players LIMIT 1').all();
  return c.json({ ok: true });
});

app.get('/config', (c) => c.json({ turnstileSiteKey: c.env.TURNSTILE_SITE_KEY }));

app.post('/players', async (c) => {
  const body = await readBody(c);
  const nickname = body.nickname;
  if (!isNickname(nickname)) return c.json({ error: 'bad-nickname' }, 400);
  if (!(await passesTurnstile(c.env, body.turnstileToken))) return c.json({ error: 'bot-check-failed' }, 403);

  const db = drizzle(c.env.DB);
  const id = newId();
  const saveCode = randomSaveCode();
  const now = Date.now();
  await db
    .insert(players)
    .values({ id, nickname, saveCodeHash: await hashCode(saveCode), createdAt: now, lastSeenAt: now });
  signIn(c, id);
  return c.json({ nickname, saveCode, progress: await readProgress(db, id, now) }, 201);
});

app.post('/players/restore', async (c) => {
  const { success } = await c.env.RESTORE_LIMITER.limit({ key: addressKey(c) });
  if (!success) return tooMany(c);

  const body = await readBody(c);
  if (!(await passesTurnstile(c.env, body.turnstileToken))) return c.json({ error: 'bot-check-failed' }, 403);
  const code = normalizeSaveCode(body.saveCode);
  const db = drizzle(c.env.DB);
  const player = code
    ? await db
        .select()
        .from(players)
        .where(eq(players.saveCodeHash, await hashCode(code)))
        .get()
    : undefined;
  if (!player) return c.json({ error: 'code-not-found' }, 404);

  const now = Date.now();
  await db.update(players).set({ lastSeenAt: now }).where(eq(players.id, player.id));
  signIn(c, player.id);
  return c.json({ nickname: player.nickname, progress: await readProgress(db, player.id, now) });
});

app.get('/me', signedIn, async (c) => {
  const player = c.get('player');
  const progress = await readProgress(drizzle(c.env.DB), player.id, Date.now());
  return c.json({ nickname: player.nickname, progress });
});

app.post('/runs', addressLimit, signedIn, playerLimit('start'), async (c) => {
  const body = await readBody(c);
  const playerId = c.get('player').id;
  const db = drizzle(c.env.DB);

  if (body.roundId !== undefined) {
    const round = typeof body.roundId === 'string' ? findRound(body.roundId) : undefined;
    if (!round) return c.json({ error: 'unknown-round' }, 400);
    if (!isRoundOpen(await readRounds(db, playerId), round)) return c.json({ error: 'locked' }, 403);
    // A browser that played while the server was away names the seed it used.
    const seed = isSeed(body.seed) ? body.seed : randomSeed();
    const runId = newId();
    await db
      .insert(runs)
      .values({ id: runId, playerId, lessonId: round.id, passageId: String(seed), startedAt: Date.now(), status: 'started' });
    return c.json({ runId, seed }, 201);
  }

  const lesson = typeof body.lessonId === 'string' ? findTrial(body.lessonId) : undefined;
  if (!lesson) return c.json({ error: 'unknown-lesson' }, 400);
  if (!isTrialOpen(await readRounds(db, playerId), lesson)) return c.json({ error: 'locked' }, 403);
  // A browser that played while the server was away names the passage it showed.
  const passage =
    body.passageId === undefined
      ? lesson.passages[Math.floor(Math.random() * lesson.passages.length)]
      : lesson.passages.find((candidate) => candidate.id === body.passageId);
  if (!passage) return c.json({ error: 'unknown-passage' }, 400);

  const run = { id: newId(), playerId, passageId: passage.id, startedAt: Date.now() };
  await db
    .insert(runs)
    .values({ ...run, lessonId: lesson.id, status: 'started' });
  // Ranked only when the server chose the passage and a person asked: a run already typed cannot be
  // timed against the server's clock. An unranked run still counts for the player's own progress.
  const secret = c.env.RUN_TOKEN_SECRET;
  const ranked = body.passageId === undefined && secret && (await passesTurnstile(c.env, body.turnstileToken));
  const token = ranked ? await signRun(secret, run) : undefined;
  return c.json({ runId: run.id, passageId: passage.id, token }, 201);
});

/** A round's or a trial's result from the keys pressed, or null when they do not finish it. */
function score(lessonId: string, passageId: string, log: Keystroke[]) {
  const round = findRound(lessonId);
  if (round) return replayRound(round, Number(passageId), log);
  const passage = findTrial(lessonId)?.passages.find((candidate) => candidate.id === passageId);
  const result = passage ? replay(passage.text, log) : null;
  return result && { ...result, stars: starsFor(result.accuracy) };
}

app.post('/runs/:id/finish', addressLimit, signedIn, playerLimit('finish'), async (c) => {
  const db = drizzle(c.env.DB);
  const playerId = c.get('player').id;
  const runId = c.req.param('id');
  const run = await db
    .select()
    .from(runs)
    .where(and(eq(runs.id, runId), eq(runs.playerId, playerId)))
    .get();
  if (!run) return c.json({ error: 'unknown-run' }, 404);

  const now = Date.now();
  const { keystrokes, token, day } = await readBody(c);
  const ranked = await isRunToken(c.env.RUN_TOKEN_SECRET, run, token);
  if (token !== undefined && !ranked) return c.json({ error: 'bad-run-token' }, 403);
  // A token is good for one finish. Awarding again repairs a first finish that stopped half way.
  const used = async () => {
    await award(db, playerId, runId, now);
    return c.json({ error: 'run-used' }, 409);
  };
  if (ranked && run.status !== 'started') return used();

  if (run.status === 'started') {
    const result = isKeystrokeLog(keystrokes) ? score(run.lessonId, run.passageId, keystrokes) : null;
    if (!result || !isKeystrokeLog(keystrokes)) return c.json({ error: 'bad-keystrokes' }, 422);
    if (ranked && outlastsServer(keystrokes, now - run.startedAt)) {
      return c.json({ error: 'log-too-long' }, 422);
    }

    const { stars } = result;
    const flags = ranked ? suspicions(keystrokes, result) : [];
    // Only accurate runs rank; a careless one still finishes and is saved.
    const entries = ranked && result.accuracy >= RANK_ACCURACY
      ? boardsFor(run.lessonId, run.startedAt).map((board) =>
          enter(db, board, runId, result.score, flags.length > 0, now),
        )
      : [];
    // One transaction, and every statement acts only while the run is unfinished, so two finishes
    // arriving together count the run once.
    const results = await db.batch([
      db
        .insert(lessonProgress)
        .select(
          db
            .select({
              playerId: runs.playerId,
              lessonId: runs.lessonId,
              bestScore: sql<number>`${result.score}`.as('best_score'),
              stars: sql<number>`${stars}`.as('stars'),
              completedAt: sql<number | null>`${stars > 0 ? now : null}`.as('completed_at'),
            })
            .from(runs)
            .where(and(eq(runs.id, runId), eq(runs.status, 'started'))),
        )
        .onConflictDoUpdate({
          target: [lessonProgress.playerId, lessonProgress.lessonId],
          set: {
            bestScore: sql`max(${lessonProgress.bestScore}, excluded.best_score)`,
            stars: sql`max(${lessonProgress.stars}, excluded.stars)`,
            completedAt: sql`coalesce(${lessonProgress.completedAt}, excluded.completed_at)`,
          },
        }),
      ...entries,
      db
        .update(runs)
        .set({
          status: 'finished',
          finishedAt: now,
          wpm: result.wpm,
          accuracy: result.accuracy,
          score: result.score,
          stars,
          day: acceptedDay(day, now),
          keystrokes: JSON.stringify(keystrokes),
          flags: flags.length > 0 ? flags.join(',') : null,
          ranked: entries.length > 0,
        })
        .where(and(eq(runs.id, runId), eq(runs.status, 'started')))
        .returning({ id: runs.id }),
    ]);
    // Another finish of this ranked run got there between the read above and this write.
    if (ranked && (results.at(-1) as unknown[]).length === 0) return used();
  }

  await award(db, playerId, runId, now);
  const saved = await db.select().from(runs).where(eq(runs.id, runId)).get();
  return c.json({
    result: { wpm: saved!.wpm, accuracy: saved!.accuracy, score: saved!.score, stars: saved!.stars },
    progress: await readProgress(db, playerId, now),
  });
});

/** What the edge cache keeps a board under. */
const BOARD_STORED = 'public, max-age=0, s-maxage=60';
/** What a browser is told. A max-age, even 0, is raised to the zone's browser cache time (4 hours) on
 * a stored copy; no-cache is left alone, so the browser asks again. */
const BOARD_TO_BROWSER = 'public, no-cache, s-maxage=60';

app.get('/leaderboard/:board', addressLimit, async (c) => {
  const board = c.req.param('board');
  if (!isBoardId(board)) return c.json({ error: 'unknown-board' }, 404);
  // Keyed without the query string, so adding one cannot force a database read. The cache works on
  // the custom domain only.
  const key = new URL(`/api/leaderboard/${board}`, c.req.url).href;
  const cached = await caches.default.match(key);
  if (cached) {
    const hit = new Response(cached.body, cached);
    hit.headers.set('Cache-Control', BOARD_TO_BROWSER);
    return hit;
  }
  const response = c.json({ entries: await topEntries(drizzle(c.env.DB), board) });
  response.headers.set('Cache-Control', BOARD_STORED);
  await caches.default.put(key, response.clone());
  response.headers.set('Cache-Control', BOARD_TO_BROWSER);
  return response;
});

app.get('/leaderboard/:board/me', addressLimit, signedIn, playerLimit('rank'), async (c) => {
  const board = c.req.param('board');
  if (!isBoardId(board)) return c.json({ error: 'unknown-board' }, 404);
  return c.json(await ownRank(drizzle(c.env.DB), board, c.get('player').id));
});

app.notFound((c) => c.json({ error: 'not-found' }, 404));

export default {
  fetch: app.fetch,
  async scheduled(controller, env) {
    await cleanUp(env.DB, controller.scheduledTime);
  },
} satisfies ExportedHandler<Env>;
