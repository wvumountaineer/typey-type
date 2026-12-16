/** One key press: KeyboardEvent.key and whole milliseconds since the first press of the run. */
export type Keystroke = [key: string, at: number];

export const MAX_KEYSTROKES = 2000;

export interface TypingState {
  position: number;
  mistakes: number;
  done: boolean;
}

export const START: TypingState = { position: 0, mistakes: 0, done: false };

/**
 * The cursor only advances on the right character, so a finished passage always reads correctly and
 * accuracy counts the wrong presses. Keys whose name is longer than one character (Shift, Backspace,
 * arrows) type nothing.
 */
export function press(passage: string, state: TypingState, key: string): TypingState {
  if (state.done || [...key].length !== 1) return state;
  if (key !== passage[state.position]) return { ...state, mistakes: state.mistakes + 1 };
  const position = state.position + 1;
  return { ...state, position, done: position === passage.length };
}

export interface Result {
  wpm: number;
  accuracy: number;
  score: number;
  durationMs: number;
}

/** Replays a log against its passage. Returns null when the log does not finish the passage. */
export function replay(passage: string, log: Keystroke[]): Result | null {
  let state = START;
  let first: number | null = null;
  let last = 0;
  for (const [key, at] of log) {
    const next = press(passage, state, key);
    if (next !== state) {
      first ??= at;
      last = at;
    }
    state = next;
  }
  if (!state.done || first === null) return null;
  const durationMs = Math.max(last - first, 1);
  const accuracy = passage.length / (passage.length + state.mistakes);
  // A "word" is five characters, the usual typing-speed convention.
  const wpm = passage.length / 5 / (durationMs / 60_000);
  return {
    wpm: Math.round(wpm * 10) / 10,
    accuracy: Math.round(accuracy * 1000) / 1000,
    score: Math.round(wpm * accuracy * 10),
    durationMs,
  };
}

/** Accepts only a bounded list of [key, time] pairs whose times never go backwards. */
export function isKeystrokeLog(value: unknown): value is Keystroke[] {
  if (!Array.isArray(value) || value.length > MAX_KEYSTROKES) return false;
  let previous = 0;
  return value.every((entry: unknown) => {
    if (!Array.isArray(entry) || entry.length !== 2) return false;
    const [key, at] = entry as unknown[];
    if (typeof key !== 'string' || key.length > 20) return false;
    if (typeof at !== 'number' || !Number.isInteger(at) || at < previous) return false;
    previous = at;
    return true;
  });
}
