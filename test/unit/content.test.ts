// Intent: the approved plan's "content uses only keys taught so far, from kid-safe word lists".
import { describe, expect, it } from 'vitest';
import { findRound, ROUNDS } from '../../src/shared/definitions';
import { contentOf, startRound } from '../../src/shared/games';
import type { WordDrops } from '../../src/shared/games/word-drops';
import { falling, spawnedAt } from '../../src/shared/games/word-drops';
import type { PickAPath } from '../../src/shared/games/pick-a-path';
import { CLAUSES, SENTENCES, WHOLE_WORDS } from '../../src/shared/games/whole-words';
import { PHRASES, WORDS } from '../../src/shared/games/words';

const HOME = 'asdfghjkl; ';
const TOP = 'eirutywoqp';
const BASE = `${HOME}${TOP}`;
const CAPITALS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = `${BASE}vmbncxz.,`;
/** The keys each round may use, as the plan teaches them: a few more at each first-game round. */
const TAUGHT: Record<string, string> = {
  'c1-finger-match-1': 'fj',
  'c1-finger-match-2': 'fjdk',
  'c1-finger-match-3': 'fjdksl',
  'c1-finger-match-4': 'fjdksla;',
  'c2-pick-a-path-1': `${HOME}ei`,
  'c2-pick-a-path-2': `${HOME}eiru`,
  'c2-pick-a-path-3': `${HOME}eiruty`,
  'c2-pick-a-path-4': `${HOME}eirutywo`,
  'c3-finger-match-1': `${BASE}vm`,
  'c3-finger-match-2': `${BASE}vmbn`,
  'c3-finger-match-3': `${BASE}vmbnc,`,
  'c3-finger-match-4': `${BASE}vmbnc,xz`,
  'c3-finger-match-5': LOWER,
  'c4-pick-a-path-1': `${LOWER}${CAPITALS}`,
  'c4-pick-a-path-2': `${LOWER}${CAPITALS}?`,
  'c4-pick-a-path-3': `${LOWER}${CAPITALS}?!`,
  'c4-pick-a-path-4': `${LOWER}${CAPITALS}?!'`,
};
const EVERYTHING = `${LOWER}${CAPITALS}?!'`;
/** The keys a chapter adds, which its later games lean on. */
const NEW_IN: Record<string, string> = { c3: 'vmbncxz.,', c4: `${CAPITALS}?!'`, c6: ",.'?!" };
const taughtBy = (id: string) =>
  TAUGHT[id] ??
  (id.startsWith('c1-') ? HOME : id.startsWith('c2-') ? BASE : id.startsWith('c3-') ? LOWER : EVERYTHING);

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
    const allowed = new Set(EVERYTHING);
    expect([...WORDS, ...PHRASES, ...WHOLE_WORDS, ...CLAUSES, ...SENTENCES].filter((text) => ![...text].every((key) => allowed.has(key)))).toEqual([]);
  });

  // The list is kept here apart from the game's own so that a word missing there shows up: whole words a
  // child must never be shown in a lock code, found by counting codes from 100,000 seeds of each round.
  it('never deals a code that spells something unkind', () => {
    const unkind =
      /ass|fag|cum|nig|vag|xxx|cunt|nazi|coon|cock|jizz|spic|kike|dick|twat|dyke|porn|bum|shit|fuck|piss|crap|slut|tits|boob|butt|damn|bitch|rape|homo|mong|wank|knob|arse|muff/;
    const ids = [1, 3, 5].flatMap((chapter) => [1, 2, 3].map((level) => `c${chapter}-code-lock-${level}`));
    const seeds = Array.from({ length: 30_000 }, (_, seed) => seed);
    const codes = ids.flatMap((id) => seeds.flatMap((seed) => contents(id, seed)));

    expect(codes.filter((code) => unkind.test(code))).toEqual([]);
  }, 60_000);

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

  // Chapters 3, 4 and 6 reuse the games of chapters 1 and 2; what is new must be what they practise.
  it.each(
    ROUNDS.filter((round) => round.chapter >= 3 && round.chapter !== 5 && round.slot > 0 && round.game !== 'code-lock').map(
      (round) => round.id,
    ),
  )('asks for the chapter’s new keys in every string of %s', (id) => {
    const fresh = NEW_IN[id.slice(0, 2)]!;
    for (const seed of SEEDS) {
      for (const text of contents(id, seed)) {
        expect([...text].some((key) => fresh.includes(key)), `seed ${seed}: "${text}"`).toBe(true);
      }
    }
  });

  // The first game of a chapter has one round per key group and no finger-match prompt, so its words must lean on the group's keys.
  it.each(
    ROUNDS.filter((round) => round.chapter >= 3 && round.slot === 0 && round.game !== 'finger-match').map((round) => round.id),
  )('leans on the round’s new keys in most strings of %s', (id) => {
    const focus = ROUNDS.find((round) => round.id === id)!.focus;
    const strings = SEEDS.flatMap((seed) => contents(id, seed));
    const hits = strings.filter((text) => [...text].some((key) => focus.includes(key))).length;
    expect(hits / strings.length).toBeGreaterThan(0.7);
  });

  it('makes most of a chapter 3 code from its new keys', () => {
    const typed = ['c3-code-lock-1', 'c3-code-lock-2', 'c3-code-lock-3'].flatMap((id) =>
      SEEDS.flatMap((seed) => contents(id, seed).flatMap((code) => [...code])),
    );

    expect(typed.filter((key) => 'vmbncxz.,'.includes(key)).length / typed.length).toBeGreaterThan(0.5);
  });

  // Chapter 5 is whole words: every word its games deal comes from the whole-word list, and Code Lock opens with words.
  it.each(ROUNDS.filter((round) => round.chapter === 5 && round.slot > 0).map((round) => round.id))(
    'deals only whole words in %s',
    (id) => {
      for (const seed of SEEDS) {
        for (const text of contents(id, seed)) {
          expect(WHOLE_WORDS, `seed ${seed}: "${text}"`).toContain(text);
        }
      }
    },
  );

  it('gives each Code Lock round of chapter 5 10 different words of 4, 5 and 6 letters', () => {
    for (const [level, length] of [4, 5, 6].entries()) {
      for (const seed of SEEDS) {
        const codes = contents(`c5-code-lock-${level + 1}`, seed);
        expect(new Set(codes).size).toBe(10);
        expect(codes.every((code) => code.length === length)).toBe(true);
      }
    }
  });

  // Chapter 6 puts sentences before a child: each starts with a capital and ends with a mark.
  it.each(ROUNDS.filter((round) => round.chapter === 6 && round.slot > 0).map((round) => round.id))(
    'deals sentences with a capital and an end mark in %s',
    (id) => {
      for (const seed of SEEDS) {
        for (const text of contents(id, seed)) {
          for (const sentence of id.includes('pace-race') ? text.split(/(?<=[.?!]) /) : [text]) {
            expect(sentence, `seed ${seed}: "${text}"`).toMatch(/^[A-Z].*[.?!]$/);
          }
        }
      }
    },
  );

  // Rooftop Swing shrinks 3 hooks to share 120 units and Noodle Reef's order bubble must stay in the scene, so
  // a clause stays short; Jump Run's lines and Toy Dash's text hold whole sentences.
  it('keeps clauses to 14 characters and sentences to 48', () => {
    expect(CLAUSES.filter((clause) => clause.length > 14)).toEqual([]);
    expect(SENTENCES.filter((sentence) => sentence.length > 48)).toEqual([]);
  });

  // Memory Flash asks for 10 orders and its easiest round shows each for 3 seconds, so the shortest clauses must be enough.
  it('offers a Memory Flash round of chapter 6 10 different clauses even at its shortest', () => {
    for (const seed of SEEDS) {
      const clauses = contents('c6-memory-flash-1', seed);
      expect(new Set(clauses).size).toBe(10);
      expect(clauses.every((clause) => clause.length <= 12)).toBe(true);
    }
  });

  it('gives Jump Run in chapter 6 a different sentence on every line', () => {
    for (const id of ['c6-careful-climb-1', 'c6-careful-climb-2', 'c6-careful-climb-3']) {
      for (const seed of SEEDS) {
        const lines = contents(id, seed);
        expect(new Set(lines).size).toBe(lines.length);
      }
    }
  });
});
