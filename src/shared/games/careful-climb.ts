import { FRESH, hit, miss, shuffle, type Game, type Tally } from './core';
import { wordsFor } from './pool';
import { SENTENCES } from './whole-words';

export interface CarefulClimb extends Tally {
  lines: string[];
  line: number;
  index: number;
  hearts: number;
}

export const HEARTS = 3;
const LINES = [3, 4, 5];
const WORDS_A_LINE = 4;
const LONGEST = [4, 5, Infinity];

export const carefulClimb: Game<CarefulClimb> = {
  start(round, random) {
    if (round.chapter === 6) {
      // A climb of sentences: each line is one whole sentence.
      return { ...FRESH, lines: shuffle(random, SENTENCES).slice(0, LINES[round.level]), line: 0, index: 0, hearts: HEARTS };
    }
    const pool = shuffle(random, wordsFor(round, LONGEST[round.level]));
    const lines = Array.from({ length: LINES[round.level]! }, (_, line) =>
      pool.slice(line * WORDS_A_LINE, (line + 1) * WORDS_A_LINE).join(' '),
    );
    return { ...FRESH, lines, line: 0, index: 0, hearts: HEARTS };
  },
  press(state, key, at) {
    const text = state.lines[state.line]!;
    if (key !== text[state.index]) {
      const hearts = state.hearts - 1;
      // No hearts left: the same line starts again.
      return hearts === 0 ? { ...miss(state, at), index: 0, hearts: HEARTS } : { ...miss(state, at), hearts };
    }
    const index = state.index + 1;
    if (index < text.length) return { ...hit(state, at), index };
    const line = state.line + 1;
    return { ...hit(state, at), line, index: 0, hearts: HEARTS, done: line === state.lines.length };
  },
  content: (state) => state.lines,
};
