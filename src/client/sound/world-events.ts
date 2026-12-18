import { GAMES, type Round } from '../../shared/definitions';
import type { Tally } from '../../shared/games';
import { PACERS, paceAt, type PaceRace } from '../../shared/games/pace-race';
import type { CarefulClimb } from '../../shared/games/careful-climb';
import type { FingerMatch } from '../../shared/games/finger-match';
import type { PickAPath } from '../../shared/games/pick-a-path';
import type { WordDrops } from '../../shared/games/word-drops';
import type { WordTrain } from '../../shared/games/word-train';
import type { SoundEvent } from './events';
import { soundEvents } from './events';
import type { ThemedWorld, WorldSoundId } from './world-sounds';

const RESULT = /^(win[123]|notyet)$/;
const SPRITE_SOUNDS = ['chirp', 'plop', 'puff'] as const;

const count = (fates: WordDrops['fate'], fate: 'caught' | 'lost') => fates.filter((f) => f === fate).length;

/**
 * What a world adds to a step of a round. Each moment of its game gets its signature sound: the shared tick, slip bump
 * or word chime stays unless the world's own sound stands in for it, and a finished round plays the world's tune
 * rather than the shared one.
 */
export function worldCues(round: Round, before: Tally | null, after: Tally): SoundEvent[] {
  const world = GAMES[round.game].world as ThemedWorld;
  const shared = soundEvents(round, before, after);
  const own = (name: string) => `${world}:${name}` as WorldSoundId;
  const result = shared.find((id) => RESULT.test(id));
  if (result) return [own(result)];
  if (!before) return shared;
  const has = (id: SoundEvent) => shared.includes(id);
  const without = (...ids: SoundEvent[]) => shared.filter((id) => !ids.includes(id));

  switch (round.game) {
    case 'finger-match': {
      // Every letter is a sprite; the three kinds come in turn.
      const { index } = after as FingerMatch;
      const swapped = without('tick', 'slip');
      if (has('tick')) swapped.push(own(SPRITE_SOUNDS[(index - 1) % SPRITE_SOUNDS.length]!));
      if (has('slip')) swapped.push(own('rustle'));
      return swapped;
    }
    case 'word-train': {
      // A word digs a block; a slip knocks a block off, or just bumps when none is built yet.
      const knocked = (after as WordTrain).blocks < (before as WordTrain).blocks;
      const swapped = without('target', ...(knocked ? (['slip'] as const) : []));
      if (has('target')) swapped.push(own('thunk'));
      if (knocked) swapped.push(own('crumble'));
      return swapped;
    }
    case 'word-drops': {
      const a = (after as WordDrops).fate;
      const b = (before as WordDrops).fate;
      const swapped = without('target');
      if (count(a, 'caught') > count(b, 'caught')) swapped.push(own('pop'), own('float'));
      if (count(a, 'lost') > count(b, 'lost')) swapped.push(own('plup'));
      return swapped;
    }
    case 'code-lock': {
      const swapped = without('tick', 'slip', 'target');
      if (has('tick')) swapped.push(own('tumbler'));
      if (has('target')) swapped.push(own('clack'), own('chime'));
      if (has('slip')) swapped.push(own('spinback'));
      return swapped;
    }
    case 'pick-a-path': {
      // The first letter of a word picks a branch; its last letter swings the hook there.
      const swapped = without('target');
      if ((before as PickAPath).choice === null && (after as PickAPath).choice !== null) swapped.push(own('clink'));
      if (has('target')) swapped.push(own('whoosh'));
      return swapped;
    }
    case 'memory-flash': {
      // The next order's bubble rises as the finished one is served.
      const swapped = without('target');
      if (has('target')) swapped.push(own('bell'), own('bubble'));
      return swapped;
    }
    case 'pace-race': {
      const b = before as PaceRace;
      const a = after as PaceRace;
      const swapped = without('tick');
      if (has('tick')) swapped.push(own('step'));
      // A pacer is passed by the key that takes the player's place beyond where that pacer has got to by then.
      const passed = PACERS.some((wpm) => b.index <= paceAt(wpm, a.lastAt) && a.index > paceAt(wpm, a.lastAt));
      if (passed) swapped.push(own('windup'));
      return swapped;
    }
    case 'careful-climb': {
      // A line done is a hop up an island; each slip costs a heart.
      const swapped = without('target', 'slip');
      if (has('target')) swapped.push(own('boing'));
      if (has('slip') && (after as CarefulClimb).wrong > (before as CarefulClimb).wrong) swapped.push(own('lowheart'));
      return swapped;
    }
  }
}
