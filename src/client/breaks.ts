/** When the current sitting began and when the player last did something in a game. */
export interface Sitting {
  since: number;
  last: number;
}

export const BREAK_AFTER_MS = 20 * 60_000;
/** A pause this long was already a break. */
export const RESTED_MS = 5 * 60_000;

export function played(sitting: Sitting | null, now: number): Sitting {
  if (!sitting || now - sitting.last >= RESTED_MS) return { since: now, last: now };
  return { since: sitting.since, last: now };
}

export const breakDue = (sitting: Sitting | null, now: number) =>
  sitting !== null && now - sitting.last < RESTED_MS && now - sitting.since >= BREAK_AFTER_MS;

const KEY = 'typey-type:sitting';

export function loadSitting(): Sitting | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Sitting | null;
  } catch {
    return null;
  }
}

function save(sitting: Sitting): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(sitting));
  } catch {
    // Private windows can refuse storage; the prompt is then skipped.
  }
}

export const notePlay = (now = Date.now()) => save(played(loadSitting(), now));

/** The player saw the prompt: count the next 20 minutes from here. */
export const noteBreakSeen = (now = Date.now()) => save({ since: now, last: now });
