// Intent: the approved plan's "the browser keeps a local copy so play continues if the API is down":
// no finished lesson is lost on its way to the server.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadProfile, saveProfile } from '../../src/client/store';
import { keepRun, sync } from '../../src/client/sync';
import type { Keystroke } from '../../src/shared/typing';

const typed = (gap: number): Keystroke[] => [...'sad lad; a flask; dad asks'].map((key, index) => [key, index * gap]);
const run = (gap: number) => ({ lessonId: 'home-row', passageId: 'home-row-1', keystrokes: typed(gap) });
const progress = { lessons: [], goals: [], achievements: [] };

afterEach(() => void vi.unstubAllGlobals());

describe('sending finished lessons', () => {
  it('sends a lesson finished while an earlier one was on its way', async () => {
    const stored = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => stored.get(key) ?? null,
      setItem: (key: string, value: string) => stored.set(key, value),
      removeItem: (key: string) => stored.delete(key),
    });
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
