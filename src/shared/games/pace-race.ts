import { accuracyOf, FRESH, hit, miss, PLAY_ACCURACY, shuffle, wordsAMinute, type Game, type Tally } from './core';
import { SENTENCES } from './whole-words';
import { PHRASES } from './words';

export interface PaceRace extends Tally {
  text: string;
  index: number;
}

/** Words a minute, after school benchmarks of about 5 for each grade. */
export const PACERS = [10, 15, 20];
const PHRASES_IN_ROUND = [1, 2, 3];

/** The race starts at the ready key, for the pacers and the player alike. */
export const paceAt = (wpm: number, at: number) => (at / 60_000) * wpm * 5;
export const beaten = (state: PaceRace) =>
  state.done ? PACERS.filter((wpm) => paceAt(wpm, state.lastAt) < state.text.length).length : 0;

export const paceRace: Game<PaceRace> = {
  start(round, random) {
    const source = round.chapter === 6 ? SENTENCES : PHRASES;
    const spellable = source.filter((phrase) => [...phrase].every((key) => round.keys.includes(key)));
    // Prefer sentences that use what the chapter adds; chapter 2's phrases all do, so its races are as before.
    const fresh = spellable.filter((phrase) => [...phrase].some((key) => round.focus.includes(key)));
    const usable = fresh.length >= PHRASES_IN_ROUND.at(-1)! ? fresh : spellable;
    const text = shuffle(random, usable).slice(0, PHRASES_IN_ROUND[round.level]).join(' ');
    return { ...FRESH, text, index: 0 };
  },
  press(state, key, at) {
    if (key !== state.text[state.index]) return miss(state, at);
    const index = state.index + 1;
    return { ...hit(state, at), index, done: index === state.text.length };
  },
  content: (state) => [state.text],
  stars: (state) => (accuracyOf(state) < PLAY_ACCURACY ? 0 : beaten(state)),
  score: (state) => Math.round(wordsAMinute(state.right, state.lastAt) * accuracyOf(state) * 10),
};
