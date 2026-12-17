// Intent: the approved plan's "the browser keeps a local copy so play continues if the API is down":
// no finished round is lost on its way to the server. And the task's ranked runs: a run keeps its
// server-issued token until the server has taken it, including past a rate limit.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadProfile, saveProfile } from '../../src/client/store';
import { keepRun, sync } from '../../src/client/sync';
import type { Keystroke } from '../../src/shared/typing';
import { RECORDED, type Recorded } from '../fixtures/game-logs';

const recorded = RECORDED['finger-match'];
const run = ({ roundId, seed, keystrokes }: Recorded) => ({ roundId, seed, day: '2026-12-16', keystrokes });
const progress = { rounds: [], days: [], achievements: [] };

afterEach(() => void vi.unstubAllGlobals());

function browserStorage() {
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
}

describe('sending finished rounds', () => {
  it('keeps a run the server is too busy for, and sends it later with its token', async () => {
    browserStorage();
    const sent: unknown[] = [];
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      sent.push(JSON.parse(init.body as string));
      return sent.length === 1
        ? Response.json({ error: 'too-many-tries' }, { status: 429 })
        : Response.json({ progress });
    });
    saveProfile({ nickname: 'Brave Otter 27', progress, pending: [] });
    keepRun({ ...run(recorded), runId: 'run-1', token: 'signed' });

    await expect(sync()).resolves.toBe('waiting');
    await expect(sync()).resolves.toBe('saved');

    expect(sent).toEqual(Array(2).fill({ keystrokes: recorded.keystrokes, day: '2026-12-16', token: 'signed' }));
  });

  it('sends a round finished while an earlier one was on its way', async () => {
    browserStorage();
    const finishes: Keystroke[][] = [];
    let issued = 0;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (url === '/api/runs') {
        // The second round ends while the server is still answering about the first.
        if (++issued === 1) keepRun(run(RECORDED['finger-match-2']));
        return Response.json({ runId: `run-${issued}` }, { status: 201 });
      }
      finishes.push((JSON.parse(init.body as string) as { keystrokes: Keystroke[] }).keystrokes);
      return Response.json({ progress });
    });
    saveProfile({ nickname: 'Brave Otter 27', progress, pending: [] });
    keepRun(run(recorded));

    await expect(sync()).resolves.toBe('saved');

    expect(finishes).toEqual([recorded.keystrokes, RECORDED['finger-match-2'].keystrokes]);
    expect(loadProfile()!.pending).toEqual([]);
  });

  it('shows a round’s stars and the day’s count before the server has answered', () => {
    browserStorage();
    saveProfile({ nickname: 'Brave Otter 27', progress, pending: [] });

    keepRun(run(recorded));

    expect(loadProfile()!.progress).toEqual({
      rounds: [{ roundId: 'c1-finger-match-1', bestScore: 182, stars: 2 }],
      days: [{ day: '2026-12-16', rounds: 1 }],
      achievements: [],
    });
  });
});
