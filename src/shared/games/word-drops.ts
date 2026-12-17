import { accuracyOf, FRESH, hit, miss, PLAY_ACCURACY, shuffle, type Game, type Tally } from './core';
import { wordsFor } from './pool';

export interface WordDrops extends Tally {
  words: string[];
  /** How long a word takes to fall. One starts every third of this, so at most 3 fall at once. */
  fall: number;
  /** null while still to come or falling. */
  fate: ('caught' | 'lost' | null)[];
  locked: number | null;
  typed: number;
}

export const DROPS = 12;
const FALL_MS = [15_000, 12_000, 10_500];
const LONGEST = [3, 4, Infinity];
/** Words caught for 1, 2 and 3 stars. */
export const CAUGHT_FOR_STAR = [8, 10, DROPS];

export const spawnedAt = (state: WordDrops, index: number) => index * (state.fall / 3);
const landsAt = (state: WordDrops, index: number) => spawnedAt(state, index) + state.fall;

export const falling = (state: WordDrops, at: number) =>
  state.words
    .map((_, index) => index)
    .filter((index) => state.fate[index] === null && spawnedAt(state, index) <= at && at < landsAt(state, index));

export const caught = (state: WordDrops) => state.fate.filter((fate) => fate === 'caught').length;

const over = (state: WordDrops): WordDrops => ({ ...state, done: state.fate.every((fate) => fate !== null) });

export const wordDrops: Game<WordDrops> = {
  start(round, random) {
    const pool = shuffle(random, wordsFor(round, LONGEST[round.level]));
    const words: string[] = [];
    // A first letter picks a word, so no two words in the air may share one.
    for (let next = 0; words.length < DROPS; next++) {
      const word = pool[next % pool.length]!;
      if (words.slice(-2).every((other) => other[0] !== word[0])) words.push(word);
    }
    return { ...FRESH, words, fall: FALL_MS[round.level]!, fate: words.map(() => null), locked: null, typed: 0 };
  },
  settle(state, at) {
    const landed = state.fate.map((fate, index) => (fate === null && landsAt(state, index) <= at ? 'lost' : fate));
    if (landed.every((fate, index) => fate === state.fate[index])) return state;
    const dropped = state.locked !== null && landed[state.locked] === 'lost';
    return over({ ...state, fate: landed, locked: dropped ? null : state.locked, typed: dropped ? 0 : state.typed });
  },
  press(state, key, at) {
    const target = state.locked ?? falling(state, at).find((index) => state.words[index]![0] === key);
    if (target === undefined) return miss(state, at);
    const word = state.words[target]!;
    const typed = state.locked === null ? 0 : state.typed;
    if (key !== word[typed]) return miss(state, at);
    if (typed + 1 < word.length) return { ...hit(state, at), locked: target, typed: typed + 1 };
    const fate = state.fate.map((old, index) => (index === target ? 'caught' : old));
    return over({ ...hit(state, at), fate, locked: null, typed: 0 });
  },
  content: (state) => state.words,
  stars: (state) =>
    accuracyOf(state) < PLAY_ACCURACY ? 0 : CAUGHT_FOR_STAR.filter((needed) => caught(state) >= needed).length,
};
