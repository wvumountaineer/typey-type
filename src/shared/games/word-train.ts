import { FRESH, hit, miss, shuffle, type Game, type Tally } from './core';
import { wordsFor } from './pool';

export interface WordTrain extends Tally {
  words: string[];
  index: number;
  typed: number;
  blocks: number;
}

export const BLOCKS_TO_BUILD = 12;
const LONGEST = [3, 4, Infinity];

export const currentWord = (state: WordTrain) => state.words[state.index % state.words.length]!;

export const wordTrain: Game<WordTrain> = {
  start(round, random) {
    const words = shuffle(random, wordsFor(round, LONGEST[round.level]));
    return { ...FRESH, words, index: 0, typed: 0, blocks: 0 };
  },
  press(state, key, at) {
    const word = currentWord(state);
    if (key !== word[state.typed]) return { ...miss(state, at), blocks: Math.max(state.blocks - 1, 0) };
    const typed = state.typed + 1;
    if (typed < word.length) return { ...hit(state, at), typed };
    const blocks = state.blocks + 1;
    return { ...hit(state, at), typed: 0, index: state.index + 1, blocks, done: blocks === BLOCKS_TO_BUILD };
  },
  content: (state) => state.words,
};
