import { applyD1Migrations } from 'cloudflare:test';
import { env, exports } from 'cloudflare:workers';
import { afterEach, beforeAll, beforeEach, vi } from 'vitest';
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
