import type { Round } from '../../shared/definitions';
import { outcomeOf, type Tally } from '../../shared/games';
import type { PaceRace } from '../../shared/games/pace-race';
import { caught, type WordDrops } from '../../shared/games/word-drops';
import type { CarefulClimb } from '../../shared/games/careful-climb';
import type { SoundId } from './effects';

/** What a game moment sounds like, named by the shared sound that plays. */
export type SoundEvent = SoundId;

/** How many words, codes, lines, balloons or race words the player has finished. Finger-match has none: every key is a target. */
function targetsDone(round: Round, state: Tally): number {
  switch (round.game) {
    case 'word-train':
    case 'code-lock':
    case 'pick-a-path':
    case 'memory-flash':
      return (state as Tally & { index: number }).index;
    case 'careful-climb':
      return (state as CarefulClimb).line;
    case 'word-drops':
      return caught(state as WordDrops);
    case 'pace-race': {
      // The race is one run of words: each space typed is a word finished.
      const { text, index } = state as PaceRace;
      return [...text.slice(0, index)].filter((key) => key === ' ').length;
    }
    case 'finger-match':
      return 0;
  }
}

/**
 * The sounds for one step of a round, from its state before a key or a clock tick and after it. `before` is null for
 * the ready key that starts the round. A finished round plays only its result: a win tune for 1 to 3 stars or the
 * gentle not-this-time.
 */
export function soundEvents(round: Round, before: Tally | null, after: Tally): SoundEvent[] {
  if (!before) return ['start'];
  if (after.done && !before.done) {
    const stars = outcomeOf(round, after).stars;
    return [stars > 0 ? (`win${Math.min(stars, 3)}` as SoundEvent) : 'notyet'];
  }
  if (after.done) return [];
  const events: SoundEvent[] = [];
  if (after.wrong > before.wrong) events.push('slip');
  else if (after.right > before.right) events.push('tick');
  if (targetsDone(round, after) > targetsDone(round, before)) events.push('target');
  return events;
}

/** The Speed Trial has no rounds or stars: a start chime, a tick or a bump per key and a chime when it ends. */
export function trialEvents(
  before: { position: number; mistakes: number; done: boolean } | null,
  after: { position: number; mistakes: number; done: boolean },
): SoundEvent[] {
  if (!before) return ['start'];
  if (after.done && !before.done) return ['target'];
  if (after.mistakes > before.mistakes) return ['slip'];
  if (after.position > before.position) return ['tick'];
  return [];
}
