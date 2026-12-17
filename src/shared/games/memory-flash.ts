import { FRESH, hit, miss, shuffle, type Game, type Tally } from './core';
import { wordsFor } from './pool';

export interface MemoryFlash extends Tally {
  words: string[];
  index: number;
  typed: number;
  showFor: number;
  shownAt: number;
  /** The word hides at the first key on it, or after `showFor`, whichever comes first. */
  started: boolean;
  /** A slip shows the word again until then. */
  again: number;
}

export const SPRITES = 10;
const SHOW_MS = [3000, 2250, 1500];
const LONGEST = [4, 5, 6];
const SLIP_SHOW_MS = 1000;

export const visible = (state: MemoryFlash, at: number) =>
  at < state.again || (!state.started && at < state.shownAt + state.showFor);

export const memoryFlash: Game<MemoryFlash> = {
  start(round, random) {
    const words = shuffle(random, wordsFor(round, LONGEST[round.level])).slice(0, SPRITES);
    const showFor = SHOW_MS[round.level]!;
    return { ...FRESH, words, index: 0, typed: 0, showFor, shownAt: 0, started: false, again: 0 };
  },
  press(state, key, at) {
    const word = state.words[state.index]!;
    if (key !== word[state.typed]) return { ...miss(state, at), started: true, again: at + SLIP_SHOW_MS };
    const typed = state.typed + 1;
    if (typed < word.length) return { ...hit(state, at), started: true, typed };
    const index = state.index + 1;
    const next = { index, typed: 0, shownAt: at, started: false, again: 0 };
    return { ...hit(state, at), ...next, done: index === state.words.length };
  },
  content: (state) => state.words,
};
