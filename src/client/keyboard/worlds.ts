import type { WorldId } from '../../shared/definitions';
import type { FingerKind } from './layout';

export type { WorldId };

export type Palette = Record<FingerKind, string>;

/** The same colours in every game unless the settings ask for a world's own; chosen to stay apart for colour-blind eyes. */
export const SHARED_FINGERS: Palette = {
  pinky: '#CC79A7',
  ring: '#56B4E9',
  middle: '#009E73',
  pointer: '#E69F00',
  thumb: '#A0A4AC',
};

/** What a key's surface adds to its plain rectangle. */
export type Material = 'sketch' | 'ridge' | 'grass' | 'stitch' | 'bubble' | 'grain' | 'clay' | 'round';

export interface World {
  id: WorldId;
  label: string;
  /** Behind the whole keyboard. */
  floor: string;
  /** The tray the keys sit in: fill, edge, corner radius. */
  plate: [fill: string, edge: string, radius: number];
  /** A key: fill, edge, corner radius. */
  key: [fill: string, edge: string, radius: number];
  /** Replaces the key fill row by row. */
  rowFill?: string[];
  /** The key's underside. */
  shade: string;
  /** Letters on a key. */
  text: string;
  /** Names on keys that type nothing. */
  mod: string;
  /** The key to press next: fill, then letter. */
  target: [fill: string, letter: string];
  /** The hands' outline and cuffs. */
  glove: string;
  fingers: Palette;
  materials: Material[];
  /** The key to press rises. */
  raised?: boolean;
  /** The key to press gives off light. */
  glow?: boolean;
}

/** A key pressed wrongly. No world's key to press is red, so the two never look alike. White letters keep 4.5:1 on it. */
export const WRONG = { fill: '#c62828', letter: '#ffffff' };

export const WORLDS: Record<WorldId, World> = {
  plain: {
    id: 'plain',
    label: 'Plain',
    floor: '#f7f8fc',
    plate: ['#e7e9f4', '#d4d8e8', 14],
    key: ['#ffffff', '#b8bdd3', 8],
    shade: '#cfd3e3',
    text: '#1c2033',
    mod: '#5b6178',
    target: ['#3f4fd8', '#ffffff'],
    glove: '#1c2033',
    fingers: SHARED_FINGERS,
    materials: [],
  },
  sprites: {
    id: 'sprites',
    label: 'Sprite spotter',
    floor: '#efe4cb',
    plate: ['#7a4b2a', '#4f2f17', 16],
    key: ['#fffaf0', '#4a4a55', 7],
    shade: '#d9cdb5',
    text: '#33333d',
    mod: '#5b5b66',
    target: ['#ffe066', '#33333d'],
    glove: '#4a4a55',
    fingers: { pinky: '#e78ac3', ring: '#66c2ff', middle: '#7ccf6a', pointer: '#ffb347', thumb: '#9a9a9a' },
    materials: ['sketch'],
  },
  swing: {
    id: 'swing',
    label: 'Rooftop swing',
    floor: '#231d40',
    plate: ['#4a2f36', '#7a4a42', 6],
    key: ['#2f3b5c', '#141a2e', 5],
    shade: '#141a2e',
    text: '#ffe2a8',
    mod: '#c9b48c',
    target: ['#ffd166', '#2a2350'],
    glove: '#ffe2a8',
    fingers: { pinky: '#ff7eb6', ring: '#7ad7ff', middle: '#8be38b', pointer: '#ffc857', thumb: '#9c97b8' },
    materials: ['ridge'],
  },
  jump: {
    id: 'jump',
    label: 'Jump run',
    floor: '#c6ebff',
    plate: ['#7cc8f2', '#4a9bd0', 18],
    key: ['#8a5a34', '#5a3418', 12],
    shade: '#5a3418',
    text: '#fff7e6',
    mod: '#fff7e6',
    target: ['#fff1b8', '#5a3418'],
    glove: '#3d2410',
    fingers: { pinky: '#ff6f91', ring: '#3fa9f5', middle: '#3ccf6e', pointer: '#ffb020', thumb: '#a08a6a' },
    materials: ['grass'],
    raised: true,
  },
  mine: {
    id: 'mine',
    label: 'Block mine',
    floor: '#21160f',
    plate: ['#3a2a20', '#6a4a36', 14],
    key: ['#9a4f2a', '#4e2410', 11],
    rowFill: ['#7d4a2e', '#9a4f2a', '#8a5a2a', '#94512f', '#6e4a3a'],
    shade: '#3e1c0c',
    text: '#fff3e0',
    mod: '#fff3e0',
    target: ['#ffd35a', '#3a1e0c'],
    glove: '#ffe7b0',
    fingers: { pinky: '#e88fb5', ring: '#6fc3e8', middle: '#8ccf6a', pointer: '#ffc04d', thumb: '#a89a8a' },
    materials: ['clay'],
    glow: true,
  },
  balloons: {
    id: 'balloons',
    label: 'Backyard balloons',
    floor: '#8cc46c',
    plate: ['#6aa84f', '#4b8a36', 14],
    key: ['#f6e7c8', '#a5743f', 6],
    shade: '#c9a777',
    text: '#4a2e12',
    mod: '#6b4a26',
    target: ['#ffcf33', '#4a2e12'],
    glove: '#3b2a14',
    fingers: { pinky: '#f28ab2', ring: '#5bbcf0', middle: '#62c26a', pointer: '#f7a83e', thumb: '#a39a8a' },
    materials: ['grain'],
  },
  shack: {
    id: 'shack',
    label: 'Snack shack',
    floor: '#e7d3a1',
    plate: ['#8b5a3c', '#5e3a22', 12],
    key: ['#e6f7f4', '#2a7f86', 13],
    shade: '#9fd3cf',
    text: '#0f4450',
    mod: '#2f6670',
    target: ['#ffd23f', '#0f4450'],
    glove: '#0f4450',
    fingers: { pinky: '#ff8fb8', ring: '#4fc3f7', middle: '#5ed39a', pointer: '#ffb84d', thumb: '#9ab0b3' },
    materials: ['bubble'],
  },
  toys: {
    id: 'toys',
    label: 'Toy dash',
    floor: '#b08658',
    plate: ['#6b4a33', '#3e2a1c', 10],
    key: ['#f1d9c9', '#8a5a4a', 9],
    shade: '#c9a79a',
    text: '#4a2a24',
    mod: '#6b463e',
    target: ['#ffd166', '#4a2a24'],
    glove: '#2a1a14',
    fingers: { pinky: '#e48ab0', ring: '#6ab8e6', middle: '#7cc47a', pointer: '#f2a94a', thumb: '#a99a90' },
    materials: ['stitch'],
  },
  detective: {
    id: 'detective',
    label: 'City detective',
    floor: '#0f1b2c',
    plate: ['#1f3b33', '#c9a24a', 14],
    key: ['#f3ead7', '#2a2a2a', 21],
    shade: '#6e6656',
    text: '#1d1d1d',
    mod: '#e8dcc0',
    target: ['#e0b84f', '#1d1d1d'],
    glove: '#e8dcc0',
    fingers: { pinky: '#e58fb6', ring: '#6cc0ea', middle: '#79cf8a', pointer: '#f0b54a', thumb: '#a5a29a' },
    materials: ['round'],
  },
};

/** Fill under a modifier's name on a round-keyed keyboard. */
export const TYPEWRITER_MODIFIER = '#2c2a26';

/**
 * What the staged art settings chose: gloves for hands, a strip of finger colour on a key, keys
 * outside the round dimmed, lower-case letters, hands at 60% and each world's own finger colours.
 */
export interface KeyboardSettings {
  fingerColours: 'same' | 'theme';
  keyColour: 'strip' | 'whole' | 'none';
  otherKeys: 'dim' | 'show';
  letterCase: 'lower' | 'caps';
  handOpacityPct: number;
}

export const SETTINGS: KeyboardSettings = {
  fingerColours: 'theme',
  keyColour: 'strip',
  otherKeys: 'dim',
  letterCase: 'lower',
  handOpacityPct: 60,
};

export const paletteOf = (world: World, settings: KeyboardSettings = SETTINGS): Palette =>
  settings.fingerColours === 'theme' ? world.fingers : SHARED_FINGERS;
