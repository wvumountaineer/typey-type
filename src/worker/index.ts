import { and, eq, sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { getCookie, setCookie } from 'hono/cookie';
import { createMiddleware } from 'hono/factory';
import { starsFor } from '../shared/awards';
import { findLesson } from '../shared/definitions';
import { isNickname, normalizeSaveCode, randomSaveCode } from '../shared/names';
import { isKeystrokeLog, replay } from '../shared/typing';
import { cleanUp } from './cleanup';
import type { Env } from './env';
import { award, readProgress } from './progress';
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

const app = new Hono<App>().basePath('/api');

app.use(bodyLimit({ maxSize: 64 * 1024 }));
app.use(async (c, next) => {
  await next();
  c.header('Cache-Control', 'no-store');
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
  // The address is only the limiter's counting key; it is never stored or logged.
  const { success } = await c.env.RESTORE_LIMITER.limit({ key: c.req.header('cf-connecting-ip') ?? 'local' });
  if (!success) return c.json({ error: 'too-many-tries' }, 429);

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

app.post('/runs', signedIn, async (c) => {
  const body = await readBody(c);
  const lesson = typeof body.lessonId === 'string' ? findLesson(body.lessonId) : undefined;
  if (!lesson) return c.json({ error: 'unknown-lesson' }, 400);
  // A browser that played while the server was away names the passage it showed.
  const passage =
    body.passageId === undefined
      ? lesson.passages[Math.floor(Math.random() * lesson.passages.length)]
      : lesson.passages.find((candidate) => candidate.id === body.passageId);
  if (!passage) return c.json({ error: 'unknown-passage' }, 400);

  const runId = newId();
  await drizzle(c.env.DB).insert(runs).values({
    id: runId,
    playerId: c.get('player').id,
    lessonId: lesson.id,
    passageId: passage.id,
    startedAt: Date.now(),
    status: 'started',
  });
  return c.json({ runId, passageId: passage.id }, 201);
});

app.post('/runs/:id/finish', signedIn, async (c) => {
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
  if (run.status === 'started') {
    const { keystrokes } = await readBody(c);
    const passage = findLesson(run.lessonId)?.passages.find((candidate) => candidate.id === run.passageId);
    const result = passage && isKeystrokeLog(keystrokes) ? replay(passage.text, keystrokes) : null;
    if (!result) return c.json({ error: 'bad-keystrokes' }, 422);

    const stars = starsFor(result.accuracy);
    // One transaction, and both statements act only while the run is unfinished, so two finishes
    // arriving together count the run once.
    await db.batch([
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
      db
        .update(runs)
        .set({
          status: 'finished',
          finishedAt: now,
          wpm: result.wpm,
          accuracy: result.accuracy,
          score: result.score,
          keystrokes: JSON.stringify(keystrokes),
        })
        .where(and(eq(runs.id, runId), eq(runs.status, 'started'))),
    ]);
  }

  await award(db, playerId, runId, now);
  const saved = await db.select().from(runs).where(eq(runs.id, runId)).get();
  return c.json({
    result: { wpm: saved!.wpm, accuracy: saved!.accuracy, score: saved!.score },
    progress: await readProgress(db, playerId, now),
  });
});

app.notFound((c) => c.json({ error: 'not-found' }, 404));

export default {
  fetch: app.fetch,
  async scheduled(controller, env) {
    await cleanUp(env.DB, controller.scheduledTime);
  },
} satisfies ExportedHandler<Env>;
