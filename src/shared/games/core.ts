import { STAR_ACCURACY, type Round } from '../definitions';

/** Uniform in [0, 1). */
export type Random = () => number;

/** mulberry32: the same seed gives the same round in the browser and on the server. */
export function seeded(seed: number): Random {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

export const pick = <T>(random: Random, list: readonly T[]): T => list[Math.floor(random() * list.length)]!;

export function shuffle<T>(random: Random, list: readonly T[]): T[] {
  const copy = [...list];
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    [copy[index], copy[other]] = [copy[other]!, copy[index]!];
  }
  return copy;
}

/** What every game keeps count of. Times are milliseconds since the ready key. */
export interface Tally {
  right: number;
  wrong: number;
  /** When the last scored key was pressed. */
  lastAt: number;
  done: boolean;
}

export const FRESH: Tally = { right: 0, wrong: 0, lastAt: 0, done: false };

export const hit = <S extends Tally>(state: S, at: number): S => ({ ...state, right: state.right + 1, lastAt: at });
export const miss = <S extends Tally>(state: S, at: number): S => ({ ...state, wrong: state.wrong + 1, lastAt: at });

export interface Outcome {
  stars: number;
  accuracy: number;
  score: number;
  wpm: number;
}

export function starsFor(accuracy: number): number {
  return STAR_ACCURACY.filter((needed) => accuracy >= needed).length;
}

/** The accuracy a play game needs before its own goal counts. */
export const PLAY_ACCURACY = STAR_ACCURACY[0]!;

export function accuracyOf({ right, wrong }: Tally): number {
  return right + wrong === 0 ? 0 : Math.round((right / (right + wrong)) * 1000) / 1000;
}

/** A "word" is five characters, the usual typing-speed convention. */
export const wordsAMinute = (characters: number, ms: number) =>
  Math.round((characters / 5 / (Math.max(ms, 1) / 60_000)) * 10) / 10;

export interface Game<S extends Tally> {
  start(round: Round, random: Random): S;
  /** One typed character. The state has already been brought up to `at`. */
  press(state: S, key: string, at: number): S;
  /** Time passing with no key, for games where it changes something. */
  settle?(state: S, at: number): S;
  /** Every string the round can ask for, so a test can hold it to the taught keys. */
  content(state: S): string[];
  /** Overrides the accuracy stars, for games with a goal of their own. */
  stars?(state: S): number;
  /** Overrides letters × accuracy. */
  score?(state: S): number;
}
