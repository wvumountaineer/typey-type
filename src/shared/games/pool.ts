import type { Round } from '../definitions';
import { WORDS } from './words';

/** The words these keys can spell, at most `longest` letters, preferring ones that use the round's focus. */
export function wordsFor(round: Round, longest = Infinity): string[] {
  const usable = WORDS.filter((word) => word.length <= longest && [...word].every((key) => round.keys.includes(key)));
  const focused = usable.filter((word) => [...word].some((key) => round.focus.includes(key)));
  return focused.length >= 20 ? focused : usable;
}
