import type { Round } from '../definitions';
import { WORDS } from './words';
import { CLAUSES, WHOLE_WORDS } from './whole-words';

/** A clause is about three words, so a chapter 6 limit counts three times the letters of a chapter 1 one. */
const CLAUSE_LETTERS = 3;

/**
 * The words these keys can spell, at most `longest` letters, preferring ones that use the round's focus.
 * Chapter 5 draws whole words and chapter 6 short sentences, from lists of their own.
 */
export function wordsFor(round: Round, longest = Infinity): string[] {
  const source = round.chapter === 5 ? WHOLE_WORDS : round.chapter === 6 ? CLAUSES : WORDS;
  const limit = round.chapter === 6 ? longest * CLAUSE_LETTERS : longest;
  const usable = source.filter((word) => word.length <= limit && [...word].every((key) => round.keys.includes(key)));
  const focused = usable.filter((word) => [...word].some((key) => round.focus.includes(key)));
  return focused.length >= 20 ? focused : usable;
}
