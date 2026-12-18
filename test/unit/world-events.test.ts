// Intent: the approved plan's signature sounds on the moments of each game: a chirp, plop or puff per Sky Spotter
// sprite and a rustle on a slip; a thunk per Tunnel Train block and a crumble when one is knocked off; a pop and a
// float when a balloon is caught and a plup when one lands; a tumbler tick, a click-clack and a chime per lock and a
// spin-back on a slip; a clink on a pick and a whoosh on a swing; a bubble per order and a bell when served; a footstep
// per key and a wind-up on passing a pacer; a boing per hop and a low note per lost heart. Run on rounds recorded in
// Chrome and replayed through the game's own engines, as the sound-events tests do.
import { describe, expect, it } from 'vitest';
import { findRound } from '../../src/shared/definitions';
import { pressKey, settle, startRound, type Tally } from '../../src/shared/games';
import { worldCues } from '../../src/client/sound/world-events';
import type { SoundEvent } from '../../src/client/sound/events';
import { RECORDED, type Recorded } from '../fixtures/game-logs';

function heard({ roundId, seed, keystrokes }: Recorded): { steps: SoundEvent[][]; final: Tally } {
  const round = findRound(roundId)!;
  let shown: Tally = startRound(round, seed);
  const steps = [worldCues(round, null, shown)];
  for (const [key, at] of keystrokes.slice(1)) {
    const after = pressKey(round, shown, key, at - keystrokes[0]![1]);
    steps.push(worldCues(round, shown, after));
    shown = after;
  }
  const last = settle(round, shown, Number.POSITIVE_INFINITY);
  steps.push(worldCues(round, shown, last));
  return { steps, final: last };
}
const names = (steps: SoundEvent[][], world: string) =>
  steps.flat().filter((id) => id.startsWith(`${world}:`)).map((id) => id.split(':')[1]);
const count = (list: (string | undefined)[], name: string) => list.filter((n) => n === name).length;

describe('Sky Spotter', () => {
  const { steps, final } = heard(RECORDED['finger-match']);

  it('gives each right letter a chirp, a plop or a puff in turn, and each slip a rustle', () => {
    const own = names(steps, 'sprites');

    expect(own.slice(0, 3)).toEqual(['chirp', 'plop', 'puff']);
    // 19 right letters before the one that wins; the win tune takes the last.
    expect(count(own, 'chirp') + count(own, 'plop') + count(own, 'puff')).toBe(final.right - 1);
    expect(count(own, 'rustle')).toBe(final.wrong);
  });

  it('plays the world’s own tune for the result, not the shared one', () => {
    expect(steps.flat()).toContain('sprites:win2');
    expect(steps.flat()).not.toContain('win2');
  });
});

describe('Tunnel Train', () => {
  const { steps } = heard(RECORDED['word-train']);

  it('thunks once for each of 12 words and crumbles when a slip knocks a block off', () => {
    const own = names(steps, 'mine');

    expect(count(own, 'thunk')).toBe(12);
    // The recorded round has one slip, after the first block is built.
    expect(count(own, 'crumble')).toBe(1);
    expect(steps.flat()).not.toContain('target');
    expect(steps.flat()).not.toContain('slip');
  });

  it('keeps the shared bump for a slip when there is no block to knock off', () => {
    const round = findRound('c1-word-train-1')!;
    const start = startRound(round, 1095106811);
    const word = (start as Tally & { words: string[] }).words[0]!;
    const wrong = [...'asdfghjkl;'].find((key) => key !== word[0])!;

    expect(worldCues(round, start, pressKey(round, start, wrong, 100))).toEqual(['slip']);
  });
});

describe('Backyard Balloons', () => {
  it('pops and floats each balloon caught, and plups each that lands', () => {
    const { steps } = heard(RECORDED['word-drops']);
    const own = names(steps, 'balloons');

    // 10 of the 12 balloons are caught and 2 land; the last catch ends the round, and the landing that comes with it,
    // with the win tune, so 9 pops and 1 plup are heard before it.
    expect(count(own, 'pop')).toBe(9);
    expect(count(own, 'float')).toBe(9);
    expect(count(own, 'plup')).toBe(1);
    expect(own.at(-1)).toBe('win2');
  });

  it('plups on the clock alone when a balloon lands with no key', () => {
    const { roundId, seed } = RECORDED['word-drops'];
    const round = findRound(roundId)!;
    const start = startRound(round, seed);
    const fall = (start as Tally & { fall: number }).fall;

    expect(worldCues(round, start, settle(round, start, fall + 1))).toEqual(['balloons:plup']);
  });
});

describe('City Detective', () => {
  const { steps, final } = heard(RECORDED['code-lock']);

  it('ticks the tumblers, click-clacks and chimes each lock, and spins back on a slip', () => {
    const own = names(steps, 'detective');

    expect(count(own, 'clack')).toBe(9);
    expect(count(own, 'chime')).toBe(9);
    expect(count(own, 'spinback')).toBe(final.wrong);
    expect(steps.flat()).not.toContain('tick');
  });
});

describe('Rooftop Swing', () => {
  it('clinks on each pick and whooshes on each swing', () => {
    const { steps } = heard(RECORDED['pick-a-path']);
    const own = names(steps, 'swing');

    // 10 forks: each is picked once; the last swing ends the round with its tune.
    expect(count(own, 'clink')).toBe(10);
    expect(count(own, 'whoosh')).toBe(9);
  });
});

describe('Noodle Reef', () => {
  it('serves an order with a bell and a bubble for the next, and ends on its tune', () => {
    const { steps } = heard(RECORDED['memory-flash']);
    const own = names(steps, 'shack');

    expect(count(own, 'bell')).toBe(9);
    expect(count(own, 'bubble')).toBe(9);
    expect(own.at(-1)).toBe('win3');
  });

  it('plays the not-this-time tune when too many slips end the round', () => {
    const { steps } = heard(RECORDED['memory-flash-failed']);

    expect(steps.flat().at(-1)).toBe('shack:notyet');
  });
});

describe('Toy Dash', () => {
  it('steps on each right key, and winds up when the player passes a pacer', () => {
    const { steps } = heard(RECORDED['pace-race']);
    const own = names(steps, 'toys');

    expect(count(own, 'step')).toBeGreaterThan(30);
    // Typing 3 words in 5 s is faster than the 20 words a minute of the quickest pacer from the first key.
    expect(count(own, 'windup')).toBe(1);
  });

  it('winds up each time a slower typist moves past another pacer', () => {
    const { steps } = heard(RECORDED['pace-race-slow']);

    expect(count(names(steps, 'toys'), 'windup')).toBeGreaterThan(1);
  });
});

describe('Jump Run', () => {
  const { steps } = heard(RECORDED['careful-climb']);

  it('boings for each hop up a line and plays a low note for each lost heart', () => {
    const own = names(steps, 'jump');

    expect(count(own, 'boing')).toBe(2);
    expect(count(own, 'lowheart')).toBe(4);
    expect(steps.flat()).not.toContain('slip');
  });
});
