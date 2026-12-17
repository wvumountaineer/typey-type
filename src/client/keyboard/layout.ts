/**
 * The on-screen keyboard's shape and the touch-typing finger chart. Coordinates are in the
 * keyboard drawing's own units; the drawing scales to the page.
 */

export type FingerId = 'L5' | 'L4' | 'L3' | 'L2' | 'LT' | 'RT' | 'R2' | 'R3' | 'R4' | 'R5';

export const FINGER_IDS: FingerId[] = ['L5', 'L4', 'L3', 'L2', 'R2', 'R3', 'R4', 'R5', 'LT', 'RT'];

export type FingerKind = 'pinky' | 'ring' | 'middle' | 'pointer' | 'thumb';

const KIND: Record<FingerId, FingerKind> = {
  L5: 'pinky',
  L4: 'ring',
  L3: 'middle',
  L2: 'pointer',
  LT: 'thumb',
  RT: 'thumb',
  R2: 'pointer',
  R3: 'middle',
  R4: 'ring',
  R5: 'pinky',
};

export const kindOf = (finger: FingerId): FingerKind => KIND[finger];

const SPOKEN: Record<FingerKind, string> = {
  pinky: 'pinky',
  ring: 'ring finger',
  middle: 'middle finger',
  pointer: 'pointer finger',
  thumb: 'thumb',
};

export const handOf = (finger: FingerId): 'left' | 'right' => (finger[0] === 'L' ? 'left' : 'right');

/** "left pinky", "right thumb". */
export const spoken = (finger: FingerId): string => `${handOf(finger)} ${SPOKEN[KIND[finger]]}`;

/** The home-row key each finger rests on; the thumbs rest by the space bar. */
export const HOME_KEY: Partial<Record<FingerId, string>> = {
  L5: 'a',
  L4: 's',
  L3: 'd',
  L2: 'f',
  R2: 'j',
  R3: 'k',
  R4: 'l',
  R5: ';',
};

export interface KeyCap {
  /** The unshifted character, or a name such as `lshift`. */
  id: string;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
  label: string;
  /** Types a character, as opposed to a modifier. */
  isChar: boolean;
}

/** [id, width in key units, label shown on a modifier]. */
type Spec = [id: string, width?: number, label?: string];

const ROWS: Spec[][] = [
  [...[...'`1234567890-='].map((id): Spec => [id]), ['backspace', 2, 'delete']],
  [['tab', 1.5, 'tab'], ...[...'qwertyuiop[]'].map((id): Spec => [id]), ['\\', 1.5]],
  [['caps', 1.75, 'caps'], ...[...`asdfghjkl;'`].map((id): Spec => [id]), ['enter', 2.25, 'enter']],
  [['lshift', 2.25, 'shift'], ...[...'zxcvbnm,./'].map((id): Spec => [id]), ['rshift', 2.75, 'shift']],
  [
    ['lctrl', 1.5, ''],
    ['lalt', 1.25, ''],
    ['lcmd', 1.5, ''],
    [' ', 6.5, ''],
    ['rcmd', 1.5, ''],
    ['ralt', 1.25, ''],
    ['rctrl', 1.5, ''],
  ],
];

const UNIT = 46;
export const PLATE = { x: 20, y: 190, w: 706, h: 246 };

export const KEYS: KeyCap[] = ROWS.flatMap((row, r) => {
  let used = 0;
  return row.map(([id, width = 1, label]) => {
    const x = 30 + UNIT * used + 2;
    const y = 200 + UNIT * r + 2;
    const w = UNIT * width - 4;
    used += width;
    const isChar = label === undefined || id === ' ';
    return { id, row: r, x, y, w, h: 42, cx: x + w / 2, cy: y + 21, label: label ?? id, isChar };
  });
});

export const KEY_BY_ID: Record<string, KeyCap> = Object.fromEntries(KEYS.map((key) => [key.id, key]));

/** Keys that type one character, not counting the space bar: 47 on a US keyboard. */
export const CHARACTER_KEYS = KEYS.filter((key) => key.isChar && key.id !== ' ').map((key) => key.id);

const GROUPS: [FingerId, string[]][] = [
  ['L5', ['`', '1', 'q', 'a', 'z', 'tab', 'caps', 'lshift']],
  ['L4', ['2', 'w', 's', 'x']],
  ['L3', ['3', 'e', 'd', 'c']],
  ['L2', ['4', '5', 'r', 't', 'f', 'g', 'v', 'b']],
  ['R2', ['6', '7', 'y', 'u', 'h', 'j', 'n', 'm']],
  ['R3', ['8', 'i', 'k', ',']],
  ['R4', ['9', 'o', 'l', '.']],
  ['R5', ['0', '-', '=', 'p', '[', ']', '\\', ';', "'", '/', 'enter', 'rshift', 'backspace']],
  ['RT', [' ']],
];

/** Which finger presses each key. */
export const FINGER_OF: Record<string, FingerId> = Object.fromEntries(
  GROUPS.flatMap(([finger, keys]) => keys.map((key) => [key, finger])),
);

const BASE_OF_SHIFTED: Record<string, string> = {
  ...Object.fromEntries([...'~!@#$%^&*()_+'].map((mark, index) => [mark, '`1234567890-='[index]!])),
  '{': '[',
  '}': ']',
  '|': '\\',
  ':': ';',
  '"': "'",
  '<': ',',
  '>': '.',
  '?': '/',
};

export interface Press {
  /** The key to press. */
  key: string;
  finger: FingerId;
  /** The other hand's pinky, when the mark needs Shift. */
  shift?: { key: 'lshift' | 'rshift'; finger: 'L5' | 'R5' };
}

/** How a person types a character, or null when no key of this keyboard makes it. */
export function pressFor(character: string): Press | null {
  const shifted = BASE_OF_SHIFTED[character] ?? (/^\p{Lu}$/u.test(character) ? character.toLowerCase() : null);
  const key = shifted ?? character;
  if (!(CHARACTER_KEYS.includes(key) || key === ' ') || [...character].length !== 1) return null;
  const finger = FINGER_OF[key]!;
  if (shifted === null) return { key, finger };
  // Shift is pressed by the pinky of the hand that is not typing the mark.
  const left = handOf(finger) === 'left';
  return { key, finger, shift: left ? { key: 'rshift', finger: 'R5' } : { key: 'lshift', finger: 'L5' } };
}

/** The keys a round's characters are typed with: each character's key and, for a shifted one, its Shift key. */
export function keysFor(characters: string): Set<string> {
  const keys = new Set<string>([' ']);
  for (const character of characters) {
    const press = pressFor(character);
    if (!press) continue;
    keys.add(press.key);
    if (press.shift) keys.add(press.shift.key);
  }
  return keys;
}

/** The key a pressed character lights on the drawing, or null for one it has no key for. */
export const keyOf = (character: string): string | null => pressFor(character)?.key ?? null;

/** The sentence under the keyboard; screen readers hear the same words. */
export function fingerLine(character: string | null): string {
  if (character === null) return 'Rest your hands on the home row.';
  const press = pressFor(character);
  if (!press) return `Type ${character}.`;
  const mark = character === ' ' ? 'the space bar' : character;
  const withFinger = `${mark} with your ${spoken(press.finger)}`;
  return press.shift
    ? `Hold Shift with your ${spoken(press.shift.finger)}, then press ${withFinger}.`
    : `Press ${withFinger}.`;
}

/** "your left pointer finger", for the new-keys list and the Sky Spotter prompt; a shifted key adds the Shift hand. */
export function fingerFor(character: string): string {
  const press = pressFor(character);
  if (!press) return 'a finger';
  const finger = `your ${spoken(press.finger)}`;
  return press.shift ? `${finger}, holding Shift with your ${spoken(press.shift.finger)}` : finger;
}

/**
 * Hand shapes. Each finger runs from its knuckle (BASE) to the tip, which rests on the home row
 * and glides to the key it presses. The right hand mirrors the left around x = 340.5.
 */
const LEFT_BASE: Record<'L5' | 'L4' | 'L3' | 'L2', [number, number]> = {
  L5: [168, 398],
  L4: [202, 408],
  L3: [236, 412],
  L2: [268, 408],
};
const MIRROR = 681;

export const BASE: Record<FingerId, [number, number]> = {
  ...LEFT_BASE,
  R2: [MIRROR - 268, 408],
  R3: [MIRROR - 236, 412],
  R4: [MIRROR - 202, 408],
  R5: [MIRROR - 168, 398],
  LT: [280, 452],
  RT: [401, 452],
};

/** Stroke width of each finger. */
export const WIDTH: Record<FingerId, number> = {
  L5: 22,
  L4: 25,
  L3: 26,
  L2: 26,
  R2: 26,
  R3: 26,
  R4: 25,
  R5: 22,
  LT: 28,
  RT: 28,
};

const THUMB_HOME: Record<'LT' | 'RT', [number, number]> = { LT: [326, 404], RT: [355, 404] };

/** A fingertip lands this far below a key's centre, so its dot leaves the letter readable. */
const TIP_DROP = 16;

/** Where a finger's tip rests. */
export function homeOf(finger: FingerId): [number, number] {
  if (finger === 'LT' || finger === 'RT') return [...THUMB_HOME[finger]];
  const key = KEY_BY_ID[HOME_KEY[finger]!]!;
  return [key.cx, key.cy + TIP_DROP];
}

/** Where a finger's tip goes to press a key. */
export function reachOf(finger: FingerId, key: string): [number, number] {
  const cap = KEY_BY_ID[key]!;
  return finger === 'RT' ? [THUMB_HOME.RT[0], THUMB_HOME.RT[1] + 4] : [cap.cx, cap.cy + TIP_DROP];
}

const LEFT_PALM: [number, number][] = [
  [160, 402],
  [270, 410],
  [290, 440],
  [284, 488],
  [266, 540],
  [184, 540],
  [160, 488],
  [150, 440],
];
export const PALM = { left: LEFT_PALM, right: LEFT_PALM.map(([x, y]): [number, number] => [MIRROR - x, y]) };

export const FINGERS_OF_HAND: Record<'left' | 'right', FingerId[]> = {
  left: ['L5', 'L4', 'L3', 'L2', 'LT'],
  right: ['R2', 'R3', 'R4', 'R5', 'RT'],
};
