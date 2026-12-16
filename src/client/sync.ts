import type { Progress } from '../shared/api';
import { starsFor } from '../shared/awards';
import { replay } from '../shared/typing';
import { findLesson } from '../shared/definitions';
import { call } from './api';
import { loadProfile, saveProfile, type PendingRun, type Profile } from './store';

/** Bounds what a long outage can pile up in the browser; the oldest runs go first. */
const MAX_PENDING = 30;

function withLocalResult(progress: Progress, run: PendingRun): Progress {
  const passage = findLesson(run.lessonId)?.passages.find((candidate) => candidate.id === run.passageId);
  const result = passage && replay(passage.text, run.keystrokes);
  if (!result) return progress;
  const before = progress.lessons.find((lesson) => lesson.lessonId === run.lessonId);
  const stars = Math.max(before?.stars ?? 0, starsFor(result.accuracy));
  const lesson = {
    lessonId: run.lessonId,
    bestScore: Math.max(before?.bestScore ?? 0, result.score),
    stars,
    completed: stars > 0,
  };
  return { ...progress, lessons: [...progress.lessons.filter((other) => other !== before), lesson] };
}

/** Records a finished run in this browser before anything is sent, so a closed tab loses nothing. */
export function keepRun(run: PendingRun): void {
  const profile = loadProfile();
  if (!profile) return;
  saveProfile({
    ...profile,
    progress: withLocalResult(profile.progress, run),
    pending: [...profile.pending, run].slice(-MAX_PENDING),
  });
}

/**
 * Changes one waiting run in the copy as it is now, not as it was before a request: another lesson may
 * have finished meanwhile, or another player may have signed in, in which case the run is gone.
 */
function update(run: PendingRun, change: (rest: PendingRun[], profile: Profile) => Profile): void {
  const profile = loadProfile();
  const key = JSON.stringify(run.keystrokes);
  const index = profile?.pending.findIndex((other) => JSON.stringify(other.keystrokes) === key) ?? -1;
  if (profile && index >= 0) saveProfile(change(profile.pending.toSpliced(index, 1), profile));
}

async function send(run: PendingRun): Promise<'sent' | 'waiting' | 'signed-out'> {
  // A run the server will never accept must not hold up the ones behind it.
  const refused = (status: number) => {
    if (status === 401) return 'signed-out' as const;
    // Over a rate limit: the same run is accepted a little later.
    if (status === 429) return 'waiting' as const;
    update(run, (pending, profile) => ({ ...profile, pending }));
    return 'sent' as const;
  };

  let runId = run.runId;
  if (!runId) {
    const issued = await call<{ runId: string }>('/runs', { lessonId: run.lessonId, passageId: run.passageId });
    if (issued.kind === 'unavailable') return 'waiting';
    if (issued.kind === 'refused') return refused(issued.status);
    runId = issued.data.runId;
    update(run, (rest, profile) => ({ ...profile, pending: [{ ...run, runId }, ...rest] }));
  }
  const finished = await call<{ progress: Progress }>(`/runs/${runId}/finish`, {
    keystrokes: run.keystrokes,
    token: run.token,
  });
  if (finished.kind === 'unavailable') return 'waiting';
  if (finished.kind === 'refused') return refused(finished.status);
  // Runs still waiting are laid over the server's copy, which does not know them yet.
  update(run, (pending, profile) => ({
    ...profile,
    progress: pending.reduce(withLocalResult, finished.data.progress),
    pending,
  }));
  return 'sent';
}

let sending: Promise<'saved' | 'waiting' | 'signed-out'> | null = null;

async function sendAll(): Promise<'saved' | 'waiting' | 'signed-out'> {
  for (;;) {
    const run = loadProfile()?.pending[0];
    if (!run) return 'saved';
    const outcome = await send(run);
    if (outcome !== 'sent') return outcome;
  }
}

/** Sends waiting runs oldest first. Calls made while one is under way share it. */
export function sync(): Promise<'saved' | 'waiting' | 'signed-out'> {
  sending ??= sendAll().finally(() => (sending = null));
  return sending;
}
