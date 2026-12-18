/**
 * The sounds that belong to one world: its signature sounds and its win and not-this-time tunes. Each is a pure
 * function to samples, like the shared sounds, so that the browser and the loudness tests hear the same thing.
 */
import type { WorldId } from '../../shared/definitions';

/** The eight worlds that have a theme; the plain world of the Speed Trial has none. */
export type ThemedWorld = Exclude<WorldId, 'plain'>;
import { filterBuf, flute, glide, hz, len, mallet, midi, mtof, noiseHit, pluck, reed, sine, type MalletKind } from './synth';

/** What each world adds to the shared sounds, by the moment it marks. */
export const SIGNATURES = {
  sprites: ['chirp', 'plop', 'puff', 'rustle'],
  mine: ['thunk', 'crumble'],
  balloons: ['pop', 'float', 'plup'],
  detective: ['tumbler', 'clack', 'chime', 'spinback'],
  swing: ['clink', 'whoosh'],
  shack: ['bubble', 'bell'],
  toys: ['step', 'windup'],
  jump: ['boing', 'lowheart'],
} as const satisfies Record<ThemedWorld, readonly string[]>;

export const TUNES = ['win1', 'win2', 'win3', 'notyet'] as const;

export type WorldSoundId = {
  [W in ThemedWorld]: `${W}:${(typeof SIGNATURES)[W][number] | (typeof TUNES)[number]}`;
}[ThemedWorld];

export const worldSoundIds = (world: ThemedWorld): WorldSoundId[] =>
  [...SIGNATURES[world], ...TUNES].map((name) => `${world}:${name}` as WorldSoundId);

export const isWorldSound = (id: string): id is WorldSoundId => id.includes(':');

/**
 * Highest sample of each sound in dBFS. A sound that stands in for the right-key tick stays as soft as the tick, and
 * one that stands in for the slip bump as soft as the bump; the rest match the shared chimes and tunes.
 */
const TICK_DB = -24;
const SLIP_DB = -18;
const MOMENT_DB = -12;
const PER_KEY = new Set(['sprites:chirp', 'sprites:plop', 'sprites:puff', 'detective:tumbler', 'toys:step']);
const PER_SLIP = new Set(['sprites:rustle', 'mine:crumble', 'detective:spinback', 'jump:lowheart']);

export function worldPeakDb(id: WorldSoundId): number {
  return PER_KEY.has(id) ? TICK_DB : PER_SLIP.has(id) ? SLIP_DB : MOMENT_DB;
}

type Part = [buf: Float32Array, at: number, gain?: number];

function cat(...parts: Part[]): Float32Array {
  const end = Math.max(...parts.map(([buf, at]) => len(at) + buf.length));
  const out = new Float32Array(end);
  for (const [buf, at, gain = 1] of parts) {
    const o = len(at);
    for (let i = 0; i < buf.length; i++) out[o + i]! += buf[i]! * gain;
  }
  return out;
}

const wood = (f: number, dur = 0.03) => mallet('wood', f, dur);

/** A band of noise that swells and fades: wind, grass, a swinging rope. */
const swish = (dur: number, f: number, q = 0.5) => noiseHit(dur, { type: 'bp', f, q, swell: true });

/** Wooden ticks at the given gaps in seconds, each a little higher than the last when `rise` is above 1. */
function ratchet(gaps: number[], from: number, rise: number): Part[] {
  const parts: Part[] = [];
  let at = 0;
  let f = from;
  for (const gap of gaps) {
    parts.push([wood(f, 0.012), at, 0.7]);
    at += gap;
    f *= rise;
  }
  return parts;
}

const SIGNATURE_MAKERS: Record<string, () => Float32Array> = {
  // Weather sprites: a bird's two quick notes, a raindrop and a puff of cloud; the grass shushes on a slip.
  'sprites:chirp': () => cat([glide(1900, 2900, 0.07, { h2: 0.2 }), 0], [glide(2300, 3300, 0.06, { h2: 0.2 }), 0.09, 0.8]),
  'sprites:plop': () => filterBuf(cat([glide(950, 320, 0.09), 0], [glide(600, 240, 0.08), 0.07, 0.5]), 'lp', 2500),
  'sprites:puff': () => noiseHit(0.2, { type: 'lp', f: 1100, q: 0.6, attack: 0.02, decay: 0.07 }),
  'sprites:rustle': () => cat([swish(0.22, 3600), 0], [swish(0.2, 4200), 0.09, 0.7]),
  // Clay blocks: a dull knock, and a short crumble of small lumps.
  'mine:thunk': () => cat([mallet('marimba', 150, 0.05, 0.15), 0], [sine(75, 0.12, { decay: 0.05 }), 0, 0.6]),
  'mine:crumble': () =>
    cat(
      [noiseHit(0.12, { type: 'lp', f: 700, q: 0.7, decay: 0.04 }), 0],
      [noiseHit(0.1, { type: 'lp', f: 900, q: 0.7, decay: 0.03 }), 0.07, 0.8],
      [noiseHit(0.1, { type: 'lp', f: 600, q: 0.7, decay: 0.03 }), 0.15, 0.6],
      [mallet('marimba', 110, 0.04, 0.12), 0.1, 0.5],
    ),
  // Balloons: a pop, a lift as the balloon floats up, and a soft plup where one lands.
  'balloons:pop': () => cat([noiseHit(0.06, { type: 'bp', f: 1800, q: 0.8, decay: 0.012 }), 0], [glide(900, 300, 0.05), 0, 0.4]),
  'balloons:float': () => filterBuf(glide(520, 1250, 0.45, { curve: 'lin', wobble: 0.01, wobbleRate: 6, attack: 0.05 }), 'lp', 2500),
  'balloons:plup': () => filterBuf(glide(700, 260, 0.11, { h2: 0.15 }), 'lp', 1800),
  // Locks: the pins falling, the shackle's click-clack, a bell for each lock, and the dial spinning back.
  'detective:tumbler': () => wood(2600, 0.01),
  'detective:clack': () => cat([wood(1100, 0.03), 0], [wood(780, 0.04), 0.075]),
  'detective:chime': () => cat([mallet('bell', hz('E6'), 0.2, 0.5), 0], [mallet('bell', hz('A6'), 0.3, 0.7), 0.1, 0.8]),
  'detective:spinback': () =>
    filterBuf(cat(...ratchet([0.07, 0.06, 0.05, 0.04, 0.033, 0.027, 0.022, 0.018], 1700, 0.9), [glide(900, 350, 0.22, { curve: 'lin' }), 0, 0.15]), 'lp', 3500),
  // Hooks: the metal on the pick, and a rope swing's rush.
  'swing:clink': () => cat([mallet('glock', hz('A6'), 0.05, 0.3), 0], [wood(3200, 0.01), 0, 0.5]),
  'swing:whoosh': () => cat([swish(0.45, 500, 0.6), 0], [swish(0.4, 1600, 0.6), 0.07, 0.8], [swish(0.3, 3200, 0.6), 0.15, 0.5]),
  // Reef kitchen: a bubble for each order, a service bell when it is served.
  'shack:bubble': () => cat([glide(380, 900, 0.09, { attack: 0.003 }), 0], [glide(500, 1100, 0.07, { attack: 0.003 }), 0.06, 0.7]),
  'shack:bell': () => cat([mallet('bell', hz('G6'), 0.15, 0.5), 0], [mallet('bell', hz('C7'), 0.25, 0.6), 0.02, 0.5]),
  // Toys: a wooden foot on the shelf, and a key winding up.
  'toys:step': () => wood(680, 0.02),
  'toys:windup': () => cat(...ratchet([0.07, 0.065, 0.06, 0.055, 0.05, 0.045, 0.04, 0.035, 0.03], 900, 1.07), [glide(500, 1600, 0.4, { curve: 'lin' }), 0, 0.1]),
  // Islands: a spring on each hop, and a low note for each heart lost.
  'jump:boing': () => glide(150, 480, 0.4, { wobble: 0.12, wobbleRate: 18, h2: 0.3 }),
  'jump:lowheart': () => mallet('marimba', hz('A2'), 0.2, 0.3),
};

type Scale = number[];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
const MINOR = [0, 2, 3, 5, 7, 8, 10];
const scaleOf = (tonic: string, steps: number[]): Scale => {
  const root = midi(tonic);
  return Array.from({ length: 21 }, (_, i) => root + 12 * Math.floor(i / 7) + steps[i % 7]!);
};

interface Voice {
  scale: Scale;
  /** A note of the world's own instruments. */
  note(freq: number, dur: number): Float32Array;
}

const struck = (kind: MalletKind) => (f: number, d: number) => mallet(kind, f, d, 0.6);

const VOICES: Record<ThemedWorld, Voice> = {
  sprites: { scale: scaleOf('G4', MAJOR), note: struck('kalimba') },
  mine: { scale: scaleOf('D4', DORIAN), note: struck('marimba') },
  balloons: { scale: scaleOf('A4', MAJOR), note: struck('glock') },
  detective: { scale: scaleOf('D4', MINOR), note: struck('vibes') },
  swing: { scale: scaleOf('F4', MAJOR), note: (f, d) => reed(f, d, { bright: 9 }) },
  shack: { scale: scaleOf('Eb4', MAJOR), note: struck('vibes') },
  toys: { scale: scaleOf('G4', MAJOR), note: struck('musicbox') },
  jump: { scale: scaleOf('C4', MAJOR), note: (f, d) => flute(f, d, { breath: 0.03, depth: 0.004, attack: 0.02 }) },
};

/** Scale steps (0 is the tonic) of each result tune, and how long each note waits for the next. */
const STEPS: Record<(typeof TUNES)[number], { steps: number[]; gap: number }> = {
  win1: { steps: [0, 2, 4], gap: 0.12 },
  win2: { steps: [0, 2, 4, 7, 9], gap: 0.11 },
  win3: { steps: [0, 2, 4, 7, 9, 11, 14], gap: 0.1 },
  // Down and a little unresolved, like a question: the same shape in every world.
  notyet: { steps: [9, 7, 8], gap: 0.24 },
};

function tune(world: ThemedWorld, name: (typeof TUNES)[number]): Float32Array {
  const { scale, note } = VOICES[world];
  const { steps, gap } = STEPS[name];
  const parts: Part[] = steps.map((step, i) => {
    const last = i === steps.length - 1;
    return [note(mtof(scale[step]!), last ? 0.5 : gap), i * gap, last ? 0.8 : 0.65];
  });
  if (name === 'win3') {
    // The last note is held over the chord below it.
    const at = (steps.length - 1) * gap;
    for (const step of [0, 4])
      parts.push([pluck(mtof(scale[step]! - 12), 0.8, { bright: 0.4 }), at, 0.35], [sine(mtof(scale[step]! - 12), 0.6, { decay: 0.4 }), at, 0.1]);
  }
  return cat(...parts);
}

/** The samples of one world sound before they are set to their peak. */
export function makeWorldSound(id: WorldSoundId): Float32Array {
  const [world, name] = id.split(':') as [ThemedWorld, string];
  const tuneName = TUNES.find((t) => t === name);
  if (tuneName) return tune(world, tuneName);
  const make = SIGNATURE_MAKERS[id];
  if (!make) throw new Error(`no sound ${id}`);
  return make();
}
