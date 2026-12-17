// Intent: the approved plan's "content uses only keys taught so far, from kid-safe word lists".
import { describe, expect, it } from 'vitest';
import { findRound, ROUNDS } from '../../src/shared/definitions';
import { contentOf, startRound } from '../../src/shared/games';
import type { WordDrops } from '../../src/shared/games/word-drops';
import { falling, spawnedAt } from '../../src/shared/games/word-drops';
import type { PickAPath } from '../../src/shared/games/pick-a-path';
import { PHRASES, WORDS } from '../../src/shared/games/words';

const HOME = 'asdfghjkl; ';
/** The keys each round may use, as the plan teaches them: two more at each first-game round. */
const TAUGHT: Record<string, string> = {
  'c1-finger-match-1': 'fj',
  'c1-finger-match-2': 'fjdk',
  'c1-finger-match-3': 'fjdksl',
  'c1-finger-match-4': 'fjdksla;',
  'c2-pick-a-path-1': `${HOME}ei`,
  'c2-pick-a-path-2': `${HOME}eiru`,
  'c2-pick-a-path-3': `${HOME}eiruty`,
  'c2-pick-a-path-4': `${HOME}eirutywo`,
};
const taughtBy = (id: string) => TAUGHT[id] ?? (id.startsWith('c1-') ? HOME : `${HOME}eirutywoqp`);

const SEEDS = Array.from({ length: 200 }, (_, seed) => seed);
const contents = (id: string, seed: number) => {
  const round = findRound(id)!;
  return contentOf(round, startRound(round, seed));
};

describe('what a round asks a child to type', () => {
  it.each(ROUNDS.map((round) => round.id))('uses only taught keys in %s', (id) => {
    const allowed = new Set(taughtBy(id));
    for (const seed of SEEDS) {
      const strings = contents(id, seed);
      expect(strings.length).toBeGreaterThan(0);
      for (const text of strings) {
        expect([...text].filter((key) => !allowed.has(key)), `seed ${seed}: "${text}"`).toEqual([]);
      }
    }
  });

  it('keeps no word or phrase that no chapter can spell', () => {
    const allowed = new Set(taughtBy('c2-careful-climb-1'));
    expect([...WORDS, ...PHRASES].filter((text) => ![...text].every((key) => allowed.has(key)))).toEqual([]);
  });

  it('never deals a code that spells something unkind', () => {
    const codes = ['c1-code-lock-1', 'c1-code-lock-2', 'c1-code-lock-3'].flatMap((id) =>
      SEEDS.flatMap((seed) => contents(id, seed)),
    );

    expect(codes.filter((code) => /ass|fag/.test(code))).toEqual([]);
  });

  // A first letter picks a word, so two words on show must never share one.
  it('never has two balloons in the air that start alike, nor more than 3', () => {
    for (const id of ['c1-word-drops-1', 'c1-word-drops-2', 'c1-word-drops-3']) {
      for (const seed of SEEDS) {
        const state = startRound(findRound(id)!, seed) as WordDrops;
        for (const index of state.words.keys()) {
          const inAir = falling(state, spawnedAt(state, index)).map((other) => state.words[other]![0]);
          expect(inAir.length).toBeLessThanOrEqual(3);
          expect(new Set(inAir).size).toBe(inAir.length);
        }
      }
    }
  });

  it('offers 2 or 3 hooks at each swing, each starting differently', () => {
    for (const round of ROUNDS.filter((candidate) => candidate.game === 'pick-a-path')) {
      for (const seed of SEEDS) {
        for (const fork of (startRound(round, seed) as PickAPath).forks) {
          expect([2, 3]).toContain(fork.length);
          expect(new Set(fork.map((word) => word[0])).size).toBe(fork.length);
        }
      }
    }
  });
});
