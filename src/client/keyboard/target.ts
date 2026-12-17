import type { Round } from '../../shared/definitions';
import type { Tally } from '../../shared/games';
import type { CarefulClimb } from '../../shared/games/careful-climb';
import type { CodeLock } from '../../shared/games/code-lock';
import type { FingerMatch } from '../../shared/games/finger-match';
import { visible, type MemoryFlash } from '../../shared/games/memory-flash';
import type { PaceRace } from '../../shared/games/pace-race';
import type { PickAPath } from '../../shared/games/pick-a-path';
import { falling, type WordDrops } from '../../shared/games/word-drops';
import { currentWord, type WordTrain } from '../../shared/games/word-train';

/**
 * The character the hands should reach for next, or null when they should rest. Where a game lets the
 * player choose a word, the hands point at its first choice (the lowest balloon, the first hook).
 */
export function nextCharacter(round: Round, state: Tally, at: number): string | null {
  switch (round.game) {
    case 'finger-match': {
      const s = state as FingerMatch;
      return s.keys[s.index] ?? null;
    }
    case 'word-train': {
      const s = state as WordTrain;
      return currentWord(s)[s.typed] ?? null;
    }
    case 'word-drops': {
      const s = state as WordDrops;
      const word = s.words[s.locked ?? falling(s, at)[0] ?? -1];
      return word?.[s.locked === null ? 0 : s.typed] ?? null;
    }
    case 'code-lock': {
      const s = state as CodeLock;
      return s.codes[s.index]?.[s.typed] ?? null;
    }
    case 'pick-a-path': {
      const s = state as PickAPath;
      const word = s.forks[s.index]?.[s.choice ?? 0];
      return word?.[s.choice === null ? 0 : s.typed] ?? null;
    }
    case 'memory-flash': {
      const s = state as MemoryFlash;
      // Pointing at a hidden word would give it away: the round is about remembering it.
      return visible(s, at) ? (s.words[s.index]?.[s.typed] ?? null) : null;
    }
    case 'pace-race': {
      const s = state as PaceRace;
      return s.text[s.index] ?? null;
    }
    case 'careful-climb': {
      const s = state as CarefulClimb;
      return s.lines[s.line]?.[s.index] ?? null;
    }
  }
}
