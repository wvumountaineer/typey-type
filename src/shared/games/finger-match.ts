import { FRESH, hit, miss, pick, shuffle, type Game, type Tally } from './core';

export interface FingerMatch extends Tally {
  keys: string[];
  index: number;
}

export const PROMPTS = 20;
/** Of a round's prompts, how many practise the keys it introduces. */
const NEW_PROMPTS = 14;

export const fingerMatch: Game<FingerMatch> = {
  start(round, random) {
    const old = [...round.keys].filter((key) => !round.focus.includes(key));
    const fresh = old.length === 0 ? PROMPTS : NEW_PROMPTS;
    const keys = shuffle(random, [
      ...Array.from({ length: fresh }, () => pick(random, [...round.focus])),
      ...Array.from({ length: PROMPTS - fresh }, () => pick(random, old)),
    ]);
    return { ...FRESH, keys, index: 0 };
  },
  press(state, key, at) {
    if (key !== state.keys[state.index]) return miss(state, at);
    const index = state.index + 1;
    return { ...hit(state, at), index, done: index === state.keys.length };
  },
  content: (state) => state.keys,
};
