// Keystroke logs of real people typing, from two public recordings, each about as long as a Speed Trial passage and put
// in the form the game logs: [KeyboardEvent.key, ms since the stretch's first key]. Each key keeps the time it went
// down in the recording. Keys the game ignores were dropped: auto-repeats of a held key, Ctrl and Meta shortcuts, and a
// press the recorder wrote twice at the same millisecond. Backspace and other keys that type nothing stay, as the game
// logs them. `text` is what the typist's keys left after their own corrections, so it is the passage the log finishes.
// `source` names the stretch, counting keys as the game would log them. Both recordings allow commercial use.
import type { Keystroke } from '../../src/shared/typing';
import { ADULTS } from './recordings-adults';
import { BEGINNERS } from './recordings-beginners';

export interface Recording {
  typist: string;
  source: string;
  text: string;
  log: Keystroke[];
}

export const RECORDINGS: Record<string, Recording> = { ...ADULTS, ...BEGINNERS };
