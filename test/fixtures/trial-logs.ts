// Keystroke logs for the Speed Trial, made by a script that types a passage the way the recorded logs were
// typed: gaps of 80 to 320 ms in an uneven order, with a given number of wrong keys spread through the text.
// It is not a person, so it shows what the server does with typing like this, not that real typing passes.
import type { Keystroke } from '../../src/shared/typing';

/** `stretch` slows every gap by that factor, for the same rhythm at a lower speed. */
export function typedLog(text: string, slips: number, stretch = 1): Keystroke[] {
  let state = 12345;
  const gap = () => {
    state = (Math.imul(state, 1103515245) + 12345) >>> 0;
    return Math.round((80 + (state >>> 8) % 241) * stretch);
  };
  const slipAt = new Set(Array.from({ length: slips }, (_, n) => Math.floor(((n + 0.5) * text.length) / slips)));
  const log: Keystroke[] = [];
  let at = 0;
  for (const [index, key] of [...text].entries()) {
    if (slipAt.has(index)) {
      log.push([key === 'q' ? 'w' : 'q', at]);
      at += gap();
    }
    log.push([key, at]);
    at += gap();
  }
  return log;
}
