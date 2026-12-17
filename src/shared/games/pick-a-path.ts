import { FRESH, hit, miss, pick, shuffle, type Game, type Tally } from './core';
import { wordsFor } from './pool';

export interface PickAPath extends Tally {
  forks: string[][];
  index: number;
  /** Which of the fork's words is being typed. */
  choice: number | null;
  typed: number;
}

export const FORKS = 10;

export const pickAPath: Game<PickAPath> = {
  start(round, random) {
    const pool = wordsFor(round);
    const forks = Array.from({ length: FORKS }, () => {
      const size = pick(random, [2, 3]);
      const fork: string[] = [];
      // A first letter picks the branch.
      for (const word of shuffle(random, pool)) {
        if (fork.length < size && fork.every((other) => other[0] !== word[0])) fork.push(word);
      }
      return fork;
    });
    return { ...FRESH, forks, index: 0, choice: null, typed: 0 };
  },
  press(state, key, at) {
    const fork = state.forks[state.index]!;
    const choice = state.choice ?? fork.findIndex((word) => word[0] === key);
    const word = fork[choice];
    const typed = state.choice === null ? 0 : state.typed;
    if (!word || key !== word[typed]) return miss(state, at);
    if (typed + 1 < word.length) return { ...hit(state, at), choice, typed: typed + 1 };
    const index = state.index + 1;
    return { ...hit(state, at), index, choice: null, typed: 0, done: index === state.forks.length };
  },
  content: (state) => state.forks.flat(),
};
