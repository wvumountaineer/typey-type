import type { Progress } from '../shared/api';
import { DEFINITIONS_VERSION } from '../shared/definitions';
import type { Keystroke } from '../shared/typing';

export interface PendingRun {
  /** Set once the server has issued the run, so a resend finishes that run and no second one. */
  runId?: string;
  /** The server's signature for a ranked run; a run without one counts for progress only. */
  token?: string;
  roundId: string;
  seed: number;
  /** The player's date when they played. */
  day: string;
  keystrokes: Keystroke[];
}

/** This browser's copy of the player, so play continues while the server cannot be reached. */
export interface Profile {
  nickname: string;
  saveCode?: string;
  progress: Progress;
  pending: PendingRun[];
}

const KEY = `typey-type:profile:v${DEFINITIONS_VERSION}`;

export function loadProfile(): Profile | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null') as Profile | null;
  } catch {
    return null;
  }
}

export function saveProfile(profile: Profile | null): void {
  try {
    if (profile) localStorage.setItem(KEY, JSON.stringify(profile));
    else localStorage.removeItem(KEY);
  } catch {
    // Private windows can refuse storage; the server copy still works.
  }
}
