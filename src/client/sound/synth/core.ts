/**
 * A small synthesizer: sine waves, filtered noise and a plucked-string model, with no samples and no library. Every
 * function returns samples, so the browser and the Node tests hear the same thing.
 */
export const SR = 44100;
export const TAU = Math.PI * 2;

/** mulberry32, the same generator the games use for their rounds. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

// Voices draw their noise and phases from this one stream. A sound that starts with reseed() renders to the
// same samples every time, whatever was rendered before it.
let rand = seeded(7);
export const reseed = (seed: number): void => {
  rand = seeded(seed);
};
export const random = (): number => rand();
export const noise = (): number => rand() * 2 - 1;

export const mtof = (m: number): number => 440 * 2 ** ((m - 69) / 12);
const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) throw new Error(`bad note ${name}`);
  return 12 * (Number(m[3]) + 1) + NOTE[m[1]!]! + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}
export const hz = (name: string): number => mtof(midi(name));

/** Samples in `seconds`, at least one. */
export const len = (seconds: number): number => Math.max(1, Math.round(seconds * SR));

export type FilterType = 'lp' | 'hp' | 'bp';

export function biquad(type: FilterType, f: number, q = 0.707): (x: number) => number {
  const w = (TAU * f) / SR;
  const cw = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  let b0: number, b1: number, b2: number;
  if (type === 'lp') {
    b0 = (1 - cw) / 2;
    b1 = 1 - cw;
    b2 = b0;
  } else if (type === 'hp') {
    b0 = (1 + cw) / 2;
    b1 = -(1 + cw);
    b2 = b0;
  } else {
    b0 = al;
    b1 = 0;
    b2 = -al;
  }
  const a0 = 1 + al;
  const a1 = (-2 * cw) / a0;
  const a2 = (1 - al) / a0;
  b0 /= a0;
  b1 /= a0;
  b2 /= a0;
  let x1 = 0,
    x2 = 0,
    y1 = 0,
    y2 = 0;
  return (x) => {
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}

export function filterBuf(buf: Float32Array, type: FilterType, f: number, q?: number): Float32Array {
  const filter = biquad(type, f, q);
  for (let i = 0; i < buf.length; i++) buf[i] = filter(buf[i]!);
  return buf;
}

/** Ramps a sound in over `seconds` so that it never starts with a click. */
export function rampIn(buf: Float32Array, seconds: number): Float32Array {
  const n = len(seconds);
  for (let i = 0; i < n && i < buf.length; i++) buf[i]! *= i / n;
  return buf;
}

/** Ramps the last `seconds` of a sound down to silence. */
export function rampOut(buf: Float32Array, seconds: number): Float32Array {
  const n = len(seconds);
  for (let i = 0; i < n && i < buf.length; i++) buf[buf.length - 1 - i]! *= i / n;
  return buf;
}
