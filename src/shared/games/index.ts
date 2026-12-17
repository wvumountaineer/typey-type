import type { GameId, Round } from '../definitions';
import type { Keystroke } from '../typing';
import { carefulClimb } from './careful-climb';
import { codeLock } from './code-lock';
import { accuracyOf, seeded, starsFor, wordsAMinute, type Game, type Outcome, type Tally } from './core';
import { fingerMatch } from './finger-match';
import { memoryFlash } from './memory-flash';
import { paceRace } from './pace-race';
import { pickAPath } from './pick-a-path';
import { wordDrops } from './word-drops';
import { wordTrain } from './word-train';

export type { Outcome, Tally };

/** A log's first entry: the press that started the round and its clock. */
export const READY_KEY = ' ';

const ENGINES = {
  'finger-match': fingerMatch,
  'word-train': wordTrain,
  'word-drops': wordDrops,
  'code-lock': codeLock,
  'pick-a-path': pickAPath,
  'memory-flash': memoryFlash,
  'pace-race': paceRace,
  'careful-climb': carefulClimb,
} satisfies Record<GameId, unknown>;

/** A round's state is only ever read by the engine that made it. */
const engine = (round: Round) => ENGINES[round.game] as unknown as Game<Tally>;

export const isSeed = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 0xffff_ffff;

export const randomSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!;

export const startRound = (round: Round, seed: number): Tally => engine(round).start(round, seeded(seed));

/** The state as time alone leaves it at `at`. */
export function settle(round: Round, state: Tally, at: number): Tally {
  return state.done ? state : (engine(round).settle?.(state, at) ?? state);
}

/** Keys whose name is longer than one character (Shift, Backspace, arrows) type nothing. */
export function pressKey(round: Round, state: Tally, key: string, at: number): Tally {
  const now = settle(round, state, at);
  return now.done || [...key].length !== 1 ? now : engine(round).press(now, key, at);
}

export const contentOf = (round: Round, state: Tally): string[] => engine(round).content(state);

export function outcomeOf(round: Round, state: Tally): Outcome {
  const { stars, score } = engine(round);
  const accuracy = accuracyOf(state);
  return {
    stars: stars ? stars(state) : starsFor(accuracy),
    accuracy,
    score: score ? score(state) : Math.round(state.right * accuracy * 10),
    wpm: wordsAMinute(state.right, state.lastAt),
  };
}

/** Plays a log through its round. Returns null when the log does not finish it. */
export function replayRound(round: Round, seed: number, log: Keystroke[]): Outcome | null {
  if (log[0]?.[0] !== READY_KEY) return null;
  const readyAt = log[0][1];
  let state = startRound(round, seed);
  for (const [key, at] of log.slice(1)) state = pressKey(round, state, key, at - readyAt);
  // Once the typing stops, whatever is still on a clock runs out.
  state = settle(round, state, Number.POSITIVE_INFINITY);
  return state.done ? outcomeOf(round, state) : null;
}
