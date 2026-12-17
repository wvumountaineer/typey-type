import { CHAPTERS, MASTER, ROUNDS, roundsFor, type Round, type Trial } from './definitions';

export interface RoundProgress {
  roundId: string;
  stars: number;
  bestScore: number;
}

export const roundStars = (done: RoundProgress[], round: Round) =>
  done.find((entry) => entry.roundId === round.id)?.stars ?? 0;

/** A game has a star once every one of its rounds has one. */
export const gameStars = (done: RoundProgress[], chapter: number, slot: number) =>
  Math.min(...roundsFor(chapter, slot).map((round) => roundStars(done, round)));

export const MASTERY_STARS = 2;

/**
 * 2 stars on a chapter's last game master it. On the usual path that game opens only once the other
 * three have a star; in a locked chapter it is the skip test, which proves the chapters before too.
 */
export const isMastered = (done: RoundProgress[], chapter: number) =>
  CHAPTERS.some((later) => later.number >= chapter && gameStars(done, later.number, MASTER) >= MASTERY_STARS);

export const isChapterOpen = (done: RoundProgress[], chapter: number) =>
  chapter === 1 || isMastered(done, chapter - 1);

export function isGameOpen(done: RoundProgress[], chapter: number, slot: number): boolean {
  if (!isChapterOpen(done, chapter)) return slot === MASTER;
  return slot === 0 || isMastered(done, chapter) || gameStars(done, chapter, slot - 1) > 0;
}

export function isRoundOpen(done: RoundProgress[], round: Round): boolean {
  if (!isGameOpen(done, round.chapter, round.slot)) return false;
  if (round.level === 0 || isMastered(done, round.chapter)) return true;
  return roundStars(done, roundsFor(round.chapter, round.slot)[round.level - 1]!) > 0;
}

/** What a game's play button starts: its first unwon round, or else its weakest. */
export function nextRound(done: RoundProgress[], chapter: number, slot: number): Round {
  const open = roundsFor(chapter, slot).filter((round) => isRoundOpen(done, round));
  const fewest = Math.min(...open.map((round) => roundStars(done, round)));
  return open.find((round) => roundStars(done, round) === fewest)!;
}

/** The won round with the fewest stars, the earliest first; null when every won round has all 3. */
export function reviewRound(done: RoundProgress[]): Round | null {
  for (const stars of [1, 2]) {
    const found = ROUNDS.find((round) => roundStars(done, round) === stars && isRoundOpen(done, round));
    if (found) return found;
  }
  return null;
}

/** The Speed Trial and any like it open once the chapter before it is mastered. */
export const isTrialOpen = (done: RoundProgress[], trial: Trial) =>
  trial.opensAfter === undefined || isMastered(done, trial.opensAfter);
