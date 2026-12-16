// Intent: the approved plan's "the browser keeps a local copy so play continues if the API is down":
// no finished lesson is lost on its way to the server. And the task's ranked runs: a run keeps its
// server-issued token until the server has taken it, including past a rate limit.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadProfile, saveProfile } from '../../src/client/store';
import { keepRun, sync } from '../../src/client/sync';
import type { Keystroke } from '../../src/shared/typing';

const typed = (gap: number): Keystroke[] => [...'sad lad; a flask; dad asks'].map((key, index) => [key, index * gap]);
const run = (gap: number) => ({ lessonId: 'home-row', passageId: 'home-row-1', keystrokes: typed(gap) });
const progress = { lessons: [], goals: [], achievements: [] };

afterEach(() => void vi.unstubAllGlobals());

function browserStorage() {
  const stored = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
    removeItem: (key: string) => stored.delete(key),
  });
}

describe('sending finished lessons', () => {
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
    keepRun({ ...run(200), runId: 'run-1', token: 'signed' });

    await expect(sync()).resolves.toBe('waiting');
    await expect(sync()).resolves.toBe('saved');

    expect(sent).toEqual(Array(2).fill({ keystrokes: typed(200), token: 'signed' }));
  });

  it('sends a lesson finished while an earlier one was on its way', async () => {
    browserStorage();
    const finishes: Keystroke[][] = [];
    let issued = 0;
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
      if (url === '/api/runs') {
        // The second lesson ends while the server is still answering about the first.
        if (++issued === 1) keepRun(run(300));
        return Response.json({ runId: `run-${issued}` }, { status: 201 });
      }
      finishes.push((JSON.parse(init.body as string) as { keystrokes: Keystroke[] }).keystrokes);
      return Response.json({ progress });
    });
    saveProfile({ nickname: 'Brave Otter 27', progress, pending: [] });
    keepRun(run(200));

    await expect(sync()).resolves.toBe('saved');

    expect(finishes).toEqual([typed(200), typed(300)]);
    expect(loadProfile()!.pending).toEqual([]);
  });
});
