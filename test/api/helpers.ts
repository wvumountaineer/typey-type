import { applyD1Migrations } from 'cloudflare:test';
import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, expect, vi } from 'vitest';
import type { Env as AppEnv } from '../../src/worker/env';
import type { Me } from '../../src/shared/api';
import type { Recorded } from '../fixtures/game-logs';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Cloudflare {
    interface Env extends AppEnv {
      TEST_MIGRATIONS: Parameters<typeof applyD1Migrations>[1];
    }
  }
}

/** The one token the stand-in for Turnstile's siteverify accepts. */
export const HUMAN = 'human-token';

export function useDatabaseAndTurnstile() {
  beforeAll(() => applyD1Migrations(env.DB, env.TEST_MIGRATIONS));
  beforeEach(() => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      const url = input instanceof Request ? input.url : String(input);
      if (url !== 'https://challenges.cloudflare.com/turnstile/v0/siteverify') throw new Error(`Unexpected ${url}`);
      const token = (init?.body as URLSearchParams).get('response');
      return Response.json({ success: token === HUMAN, hostname: 'localhost' });
    });
  });
  afterEach(() => void vi.restoreAllMocks());
}

export async function api<T = Record<string, unknown>>(
  path: string,
  options: { body?: unknown; cookie?: string; ip?: string } = {},
) {
  const headers = new Headers();
  if (options.cookie) headers.set('cookie', options.cookie);
  if (options.ip) headers.set('cf-connecting-ip', options.ip);
  if (options.body !== undefined) headers.set('content-type', 'application/json');
  const worker = (exports as unknown as { default: Fetcher }).default;
  const response = await worker.fetch(`https://typey-type.com/api${path}`, {
    method: options.body === undefined ? 'GET' : 'POST',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  return { status: response.status, headers: response.headers, data: (await response.json()) as T };
}

/**
 * Sends `allowed` + 1 requests for one key, then as many for a second key, and checks that neither key is
 * stopped within `allowed` and that one is stopped at its last request. Miniflare's rate limiter counts each
 * key in fixed windows that turn over with the wall clock's minute, a clock the test cannot hold still: a
 * burst that crosses a turn starts counting again and is never stopped. A test ends within its 30 s timeout,
 * so at most one of the two bursts crosses a turn.
 */
export async function expectStoppedAfter(allowed: number, status: number, send: (key: 0 | 1) => Promise<number>) {
  const lastStatuses = [];
  for (const key of [0, 1] as const) {
    const statuses = [];
    for (let attempt = 0; attempt <= allowed; attempt++) statuses.push(await send(key));
    expect(statuses.slice(0, allowed)).toEqual(Array<number>(allowed).fill(status));
    lastStatuses.push(statuses[allowed]);
  }
  expect(lastStatuses).toContain(429);
}

export async function newPlayer(nickname = 'Brave Otter 27') {
  const answer = await api<{ saveCode: string }>('/players', { body: { nickname, turnstileToken: HUMAN } });
  const setCookie = answer.headers.get('set-cookie')!;
  return { cookie: setCookie.split(';')[0]!, setCookie, saveCode: answer.data.saveCode, status: answer.status };
}

/** Starts a recorded round, naming its seed as a browser does for one it played offline. */
export async function startRound(cookie: string, { roundId, seed }: Recorded) {
  const answer = await api<{ runId: string; error?: string }>('/runs', { cookie, body: { roundId, seed } });
  return { status: answer.status, ...answer.data };
}

/** Plays a recorded round through the API. */
export async function playRound(cookie: string, recorded: Recorded, day?: string) {
  const { runId } = await startRound(cookie, recorded);
  return api<{ result: { stars: number; score: number }; progress: Me['progress'] }>(`/runs/${runId}/finish`, {
    cookie,
    body: { keystrokes: recorded.keystrokes, day },
  });
}
