import { FRESH, hit, miss, pick, shuffle, type Game, type Random, type Tally } from './core';
import { WHOLE_WORDS } from './whole-words';

export interface CodeLock extends Tally {
  codes: string[];
  index: number;
  typed: number;
}

export const LOCKS = 10;
const LENGTH = [3, 4, 5];
/** Random letters can spell what a children's game must not show. */
const UNKIND = [
  'ass', 'fag', 'kkk', 'tit', 'sex', 'fuk', 'fuc', 'poo', 'pee', 'wee', 'die', 'pis', 'hoe', 'gay',
  'cum', 'nig', 'vag', 'xxx', 'dik', 'cox',
  'cunt', 'nazi', 'coon', 'cock', 'jizz', 'spic', 'kike', 'dick', 'twat', 'dyke', 'porn', 'bum', 'shit', 'fuck',
  'mong', 'wank', 'knob', 'arse', 'muff', 'piss', 'crap', 'slut', 'tits', 'boob', 'butt', 'damn', 'bitch', 'rape', 'homo', 'fart', 'poop', 'pimp',
];

function code(random: Random, letters: string[], length: number): string {
  for (;;) {
    const made = Array.from({ length }, () => pick(random, letters)).join('');
    if (!UNKIND.some((word) => made.includes(word))) return made;
  }
}

export const codeLock: Game<CodeLock> = {
  start(round, random) {
    if (round.chapter === 5) {
      // Whole words are what this chapter is for, so its locks open with words, one length for the round.
      const length = LENGTH[round.level]! + 1;
      const codes = shuffle(random, WHOLE_WORDS.filter((word) => word.length === length)).slice(0, LOCKS);
      return { ...FRESH, codes, index: 0, typed: 0 };
    }
    const letters = [...round.keys].filter((key) => key !== ' ');
    // In later chapters most characters come from the keys the chapter adds.
    const fresh = letters.filter((key) => round.focus.includes(key));
    const pool = fresh.length < letters.length ? [...fresh, ...fresh, ...fresh, ...letters] : letters;
    const codes = Array.from({ length: LOCKS }, () => code(random, pool, LENGTH[round.level]!));
    return { ...FRESH, codes, index: 0, typed: 0 };
  },
  press(state, key, at) {
    const current = state.codes[state.index]!;
    if (key !== current[state.typed]) return { ...miss(state, at), typed: 0 };
    const typed = state.typed + 1;
    if (typed < current.length) return { ...hit(state, at), typed };
    const index = state.index + 1;
    return { ...hit(state, at), index, typed: 0, done: index === state.codes.length };
  },
  content: (state) => state.codes,
};
