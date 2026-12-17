// Intent: the keyboard names the right finger for every key and the right Shift hand (the approved art
// plan, TYG-10 and its keyboard-hands-worlds part). Chart: the standard QWERTY touch-typing assignment,
// home row and columns as in https://en.wikipedia.org/wiki/Touch_typing and
// https://agilefingers.com/touch-typing-finger-placement (number row: ring finger on 2, pointer on 4 and 5 and,
// on the right hand, on 6 and 7).
import { describe, expect, it } from 'vitest';
import { GAMES, ROUNDS, type GameId } from '../../src/shared/definitions';
import { startRound } from '../../src/shared/games';
import { CHARACTER_KEYS, FINGER_OF, fingerFor, fingerLine, keyOf, keysFor, pressFor, spoken } from '../../src/client/keyboard/layout';
import { nextCharacter } from '../../src/client/keyboard/target';

const CHART: Record<string, string> = {
  'left pinky': '`1qaz',
  'left ring finger': '2wsx',
  'left middle finger': '3edc',
  'left pointer finger': '45rtfgvb',
  'right pointer finger': '67yuhjnm',
  'right middle finger': '8ik,',
  'right ring finger': '9ol.',
  'right pinky': "0-=p[]\\;'/",
};

describe('finger chart', () => {
  it('covers exactly the 47 character keys', () => {
    expect(CHARACTER_KEYS).toHaveLength(47);
    expect([...Object.values(CHART).join('')].sort()).toEqual([...CHARACTER_KEYS].sort());
  });

  for (const [finger, keys] of Object.entries(CHART)) {
    it(`gives ${finger} its keys`, () => {
      for (const key of keys) expect(spoken(FINGER_OF[key]!), key).toBe(finger);
    });
  }

  it('gives the space bar to the right thumb', () => {
    expect(spoken(FINGER_OF[' ']!)).toBe('right thumb');
    expect(fingerFor(' ')).toBe('your right thumb');
  });
});

describe('the finger a new key is taught with', () => {
  it('names the Shift pinky of the other hand for a capital or a mark', () => {
    expect(fingerFor('A')).toBe('your left pinky, holding Shift with your right pinky');
    expect(fingerFor('J')).toBe('your right pointer finger, holding Shift with your left pinky');
    expect(fingerFor('?')).toBe('your right pinky, holding Shift with your left pinky');
    expect(fingerFor('!')).toBe('your left pinky, holding Shift with your right pinky');
    expect(fingerFor("'")).toBe('your right pinky');
  });
});

describe('the keys a round leaves lit', () => {
  it('open both Shift keys and the keys behind ? and ! once chapter 4 teaches them', () => {
    const open = keysFor("ASDFJ?!'");

    expect(['lshift', 'rshift', '/', '1', "'"].filter((key) => !open.has(key))).toEqual([]);
  });

  it('leave the Shift keys and the number row dimmed in a lowercase chapter', () => {
    const open = keysFor('asdfghjkl; ');

    expect(['lshift', 'rshift', '/', '1', 'q'].filter((key) => open.has(key))).toEqual([]);
  });
});

describe('Shift', () => {
  it('is pressed by the pinky of the hand that is not typing', () => {
    expect(pressFor('A')?.shift).toEqual({ key: 'rshift', finger: 'R5' });
    expect(pressFor('J')?.shift).toEqual({ key: 'lshift', finger: 'L5' });
    expect(pressFor('!')).toMatchObject({ key: '1', finger: 'L5', shift: { key: 'rshift', finger: 'R5' } });
    expect(pressFor('?')).toMatchObject({ key: '/', finger: 'R5', shift: { key: 'lshift', finger: 'L5' } });
    expect(pressFor(':')).toMatchObject({ key: ';', shift: { key: 'lshift' } });
  });

  it('is not needed for an unshifted key or the space bar', () => {
    expect(pressFor('a')?.shift).toBeUndefined();
    expect(pressFor(' ')?.shift).toBeUndefined();
  });

  it('is named in the finger line', () => {
    expect(fingerLine('A')).toBe('Hold Shift with your right pinky, then press A with your left pinky.');
    expect(fingerLine('f')).toBe('Press f with your left pointer finger.');
    expect(fingerLine(' ')).toBe('Press the space bar with your right thumb.');
    expect(fingerLine(null)).toBe('Rest your hands on the home row.');
  });

  it('lights no key for a mark this keyboard cannot type', () => {
    expect(keyOf('é')).toBeNull();
    expect(pressFor('é')).toBeNull();
    expect(keyOf('Q')).toBe('q');
  });
});

describe('what the hands reach for', () => {
  it('points at the next letter of a round', () => {
    const round = ROUNDS.find((r) => r.id === 'c1-finger-match-1')!;
    const state = startRound(round, 7) as unknown as { keys: string[] };
    expect(nextCharacter(round, state as never, 0)).toBe(state.keys[0]);
  });

  it('gives away no letter of a hidden word', () => {
    const round = ROUNDS.find((r) => r.game === 'memory-flash')!;
    // A round starts showing its word; once the show time has passed with a first key typed, it hides.
    const state = { ...(startRound(round, 3) as object), started: true, shownAt: 0, again: 0 } as never;
    expect(nextCharacter(round, state, 5000)).toBeNull();
  });
});

describe('worlds of games', () => {
  it('dress each game as the art plan chose', () => {
    const chosen: Record<GameId, string> = {
      'finger-match': 'sprites',
      'pick-a-path': 'swing',
      'careful-climb': 'jump',
      'word-train': 'mine',
      'word-drops': 'balloons',
      'memory-flash': 'shack',
      'pace-race': 'toys',
      'code-lock': 'detective',
    };
    expect(Object.fromEntries(Object.entries(GAMES).map(([id, game]) => [id, game.world]))).toEqual(chosen);
  });
});
