// Intent: the approved plan's events function "from a round's state before and after a key or clock tick to sound
// events", on real round states: rounds recorded in Chrome, replayed through the game's own engines.
import { describe, expect, it } from 'vitest';
import { findRound } from '../../src/shared/definitions';
import { outcomeOf, pressKey, settle, startRound, type Tally } from '../../src/shared/games';
import { soundEvents, trialEvents, type SoundEvent } from '../../src/client/sound/events';
import { RECORDED, type Recorded } from '../fixtures/game-logs';

/** What a child would hear, in order, playing a recorded round the way Play.tsx drives it. */
function heard({ roundId, seed, keystrokes }: Recorded): { events: SoundEvent[]; final: Tally } {
  const round = findRound(roundId)!;
  const events: SoundEvent[] = [];
  let shown: Tally = startRound(round, seed);
  events.push(...soundEvents(round, null, shown));
  const readyAt = keystrokes[0]![1];
  for (const [key, at] of keystrokes.slice(1)) {
    const after = pressKey(round, shown, key, at - readyAt);
    events.push(...soundEvents(round, shown, after));
    shown = after;
  }
  const last = settle(round, shown, Number.POSITIVE_INFINITY);
  events.push(...soundEvents(round, shown, last));
  return { events, final: last };
}

const count = (events: SoundEvent[], id: SoundEvent) => events.filter((event) => event === id).length;
const RESULTS: SoundEvent[] = ['win1', 'win2', 'win3', 'notyet'];

describe('the sounds of a recorded Sky Spotter round', () => {
  // The round has 20 right letters and 2 wrong keys, and 2 stars (games.test.ts). The last right letter ends the
  // round, so it plays the win tune and not a tick.
  const { events } = heard(RECORDED['finger-match']);

  it('starts with the chime and ends with the 2-star win', () => {
    expect(events[0]).toBe('start');
    expect(events.at(-1)).toBe('win2');
  });

  it('ticks each right letter before the last and bumps each slip', () => {
    expect(count(events, 'tick')).toBe(19);
    expect(count(events, 'slip')).toBe(2);
  });

  it('has no word to finish, since every letter is its own target', () => {
    expect(count(events, 'target')).toBe(0);
  });
});

describe.each([
  ['Sky Spotter', 'finger-match', 'win2'],
  ['Tunnel Train', 'word-train', 'win3'],
  ['Backyard Balloons', 'word-drops', 'win2'],
  ['City Detective', 'code-lock', 'win2'],
  ['Rooftop Swing', 'pick-a-path', 'win3'],
  ['Noodle Reef, no slips', 'memory-flash', 'win3'],
  ['Noodle Reef, too many slips', 'memory-flash-failed', 'notyet'],
  ['Toy Dash, behind all but one pacer', 'pace-race-slow', 'win1'],
  ['Toy Dash, ahead of all three', 'pace-race', 'win3'],
  ['Jump Run', 'careful-climb', 'win2'],
] as const)('the sounds of a recorded %s round', (_, name, result) => {
  const recorded = RECORDED[name];
  const { events, final } = heard(recorded);

  it(`play the start chime first and the ${result} tune last, with no other result between`, () => {
    expect(events[0]).toBe('start');
    expect(events.at(-1)).toBe(result);
    expect(events.filter((event) => RESULTS.includes(event))).toEqual([result]);
  });

  it('agree with the stars the engine scored', () => {
    const stars = outcomeOf(findRound(recorded.roundId)!, final).stars;

    expect(result).toBe(stars === 0 ? 'notyet' : `win${stars}`);
  });

  it('bump every slip the round counted and tick the rest of the right keys', () => {
    // The key that ended the round plays its result in place of a tick, so one scored key has no tick or bump.
    expect(count(events, 'slip') + count(events, 'tick') + 1).toBe(final.right + final.wrong);
    expect(count(events, 'slip')).toBe(final.wrong);
  });
});

describe('the target chime', () => {
  it('plays once for each of the 12 blocks of a Tunnel Train round except the one that wins it', () => {
    const { events } = heard(RECORDED['word-train']);

    // 12 blocks win this round, but a slip costs a block, so 13 words were typed: 12 chimes and the win.
    expect(count(events, 'target')).toBe(12);
    expect(events.at(-1)).toBe('win3');
  });

  it('plays after the tick of the key that finished the word, not instead of it', () => {
    const round = findRound('c1-word-train-1')!;
    let state = startRound(round, 1095106811);
    const word = (state as Tally & { words: string[] }).words[0]!;
    const played: SoundEvent[][] = [];
    for (const [i, key] of [...word].entries()) {
      const after = pressKey(round, state, key, 100 + i * 100);
      played.push(soundEvents(round, state, after));
      state = after;
    }

    expect(played.slice(0, -1).every((step) => step.join() === 'tick')).toBe(true);
    expect(played.at(-1)).toEqual(['tick', 'target']);
  });
});

describe('the target chime in Toy Dash', () => {
  it('plays once for each word of the race but the last, which the win tune takes', () => {
    const { roundId, seed } = RECORDED['pace-race'];
    const { events } = heard(RECORDED['pace-race']);
    const text = (startRound(findRound(roundId)!, seed) as Tally & { text: string }).text;

    expect(text.split(' ').length).toBeGreaterThan(2);
    expect(count(events, 'target')).toBe(text.split(' ').length - 1);
  });
});

describe('the clock', () => {
  it('plays nothing when time passes and nothing changes', () => {
    const round = findRound(RECORDED['word-drops'].roundId)!;
    const before = startRound(round, RECORDED['word-drops'].seed);

    expect(soundEvents(round, before, settle(round, before, 500))).toEqual([]);
  });

  it('plays the not-this-time when the balloons land with no key and the round ends on the clock', () => {
    const { roundId, seed } = RECORDED['word-drops'];
    const round = findRound(roundId)!;
    const before = startRound(round, seed);
    const after = settle(round, before, Number.POSITIVE_INFINITY);

    expect(after.done).toBe(true);
    expect(soundEvents(round, before, after)).toEqual(['notyet']);
  });

  it('stays silent for a finished round that is shown again', () => {
    const round = findRound(RECORDED['finger-match'].roundId)!;
    const { final } = heard(RECORDED['finger-match']);

    expect(soundEvents(round, final, final)).toEqual([]);
  });
});

describe('the Speed Trial', () => {
  const start = { position: 0, mistakes: 0, done: false };

  it('plays effects for the start, each right key, each slip and the end', () => {
    expect(trialEvents(null, start)).toEqual(['start']);
    expect(trialEvents(start, { ...start, position: 1 })).toEqual(['tick']);
    expect(trialEvents(start, { ...start, mistakes: 1 })).toEqual(['slip']);
    expect(trialEvents({ ...start, position: 9 }, { position: 10, mistakes: 0, done: true })).toEqual(['target']);
  });

  it('plays nothing for a key that types nothing', () => {
    expect(trialEvents(start, start)).toEqual([]);
  });
});
